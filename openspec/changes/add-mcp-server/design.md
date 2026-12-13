# Design: an MCP server for AI assistants

## Context

Boards are edited over the board WebSocket: `BoardRooms` checks each change with `ElementCheck`, stores it with `BoardElements` (which also records the board history) and sends it to everybody in the room. Access is decided by `BoardAccess` from board membership and `Role`. The API under `/api` uses a session cookie with CSRF protection. Locks (`locked: true` in element data) are honoured by the web app; the server keeps the flag but does not enforce it. A board holds at most 5,000 elements.

## Goals / Non-Goals

Goals: an assistant can read and edit boards with exactly the person's rights; edits are live and recorded like the person's own; one endpoint that works as a custom connector in claude.ai, Claude Desktop and mobile, and from Claude Code, Cursor, VS Code and the MCP Inspector.

Non-goals: the in-app assistant (#143), OpenID Connect for third parties (no ID tokens), resources and prompts, editing special elements (images, videos, timers, pads, inboxes, to-do lists, pen strokes), board administration.

## Decisions

### 1. Official MCP Java SDK, stateless, plain servlet

`io.modelcontextprotocol.sdk:mcp-core` 2.2.x with `mcp-json-jackson3` (the app uses Jackson 3). The endpoint is `HttpServletStatelessServerTransport` registered as a servlet at `/mcp` with a `McpStatelessSyncServer`. Stateless means no MCP session lives on the server: any instance can answer any request (#19), and there is nothing to clean up.

Alternatives: Spring AI's MCP server starter adds a large dependency tree and its own auto-configuration for one endpoint; an own JSON-RPC implementation would have to follow every revision of the protocol. The SDK keeps us on the current protocol version with little code.

### 2. Two kinds of bearer token, one check

The tool layer only sees "account + scopes". Two ways lead there:

**OAuth 2.1 (#144)**, own small implementation in `app.boardcraft.mcp.oauth` rather than Spring Authorization Server: the sign-in, the session and the consent page are already the web app's own, Client ID Metadata Documents are not supported by Spring Authorization Server, and the subset the MCP spec needs (public clients, code + PKCE, refresh) is small.

- **Discovery.** `/mcp` answers a request without a valid token with `401` and `WWW-Authenticate: Bearer resource_metadata="<base>/.well-known/oauth-protected-resource/mcp", scope="boards:read boards:write"`. Protected Resource Metadata is served there and at `/.well-known/oauth-protected-resource`, with `resource` = `<base>/mcp` and the issuer (`<base>`) as only authorization server. Authorization Server Metadata at `/.well-known/oauth-authorization-server` lists the endpoints, `code` only, `authorization_code` and `refresh_token`, `S256` only, `none` as token endpoint auth method, `client_id_metadata_document_supported: true`, `authorization_response_iss_parameter_supported: true`, scopes `boards:read`, `boards:write`, `offline_access`.
- **Clients.** A `client_id` that is an `https` URL with a path is a Client ID Metadata Document: fetched with a 5 s timeout, at most 64 KB, no redirects, only to public addresses (the host is resolved first; loopback, private, link-local and other special addresses are refused, against SSRF), `client_id` in the document must equal the URL; kept for an hour. Otherwise the client must have registered at `/oauth/register` (RFC 7591): `redirect_uris` (1 to 5) and `client_name` (≤ 100); the answer always says `token_endpoint_auth_method: none`. Registrations are limited to 20 per hour per address; a client never used within 30 days is removed.
- **Redirect URIs** are compared exactly, except that the port of a loopback address (`http://localhost`, `127.0.0.1`, `[::1]`) may differ (RFC 8252). Allowed are `https` addresses without fragment and loopback `http` addresses; custom schemes are refused. Hosted Claude uses `https://claude.ai/api/mcp/auth_callback`, Claude Code a loopback address.
- **Authorization.** `GET /oauth/authorize` checks client and redirect URI first; if either is wrong it shows an error and never redirects. Then `response_type=code`, `code_challenge` with `S256`, scopes (default `boards:read boards:write`), `resource` (if given, must be `<base>/mcp`). The request is stored for 10 minutes and the browser goes to the web app's consent page `/connect/<id>`, which asks the person to sign in first like any page. The page shows the client name, whether its identity is checked (metadata document under its own domain) or self-declared (registered), the host it sends the person back to, and the scopes as sentences, with "Allow" and "Deny". Allowing creates a code (5 minutes, once) and returns the redirect with `code`, `state` and `iss`; denying returns `error=access_denied`. The decision is a normal API call with session and CSRF token.
- **Tokens.** `POST /oauth/token` (form-encoded) exchanges a code with `code_verifier`, `client_id`, `redirect_uri` and optional `resource`. A code used twice revokes everything issued from it. The answer has an access token (1 hour), a refresh token and the granted scope. Refreshing rotates the refresh token; presenting a refresh token that was already rotated revokes the whole grant (theft detection) and answers `invalid_grant`. A grant ends 90 days after its last use. `POST /oauth/revoke` (RFC 7009) ends a token. Errors follow RFC 6749. Metadata, registration, token and revocation endpoints send `Access-Control-Allow-Origin: *` (no cookies are involved) so that browser-based clients like the MCP Inspector work.
- **Connected apps.** One grant per authorization: client, scopes, created, last used. The settings list them under "Connected apps" with "Disconnect", which ends the grant, its refresh token and its access tokens at once.

**Personal access tokens** for clients without OAuth: 32 random bytes, Base64url, prefix `bct_` for secret scanners; name ≤ 60 characters; scope "Read only" (`boards:read`) or "Read and edit" (`boards:read boards:write`); expiry 30, 90 or 365 days or none, 90 preselected; shown once; at most 20 live per account.

**Common rules.** OAuth access tokens get the prefix `bca_`, refresh tokens `bcr_`. Only SHA-256 hashes are stored. Last use is written at most once a minute. Bearer tokens are accepted only on `/mcp`, in their own `SecurityFilterChain` without session and CSRF, so a token never reaches the rest of the API and a browser session never reaches `/mcp`. Everything of an account ends when the account is disabled or deleted, and is revoked whenever all its sessions are ended (sign out everywhere, by the person or an administrator, or a password reset); changing the password with the current one does not.

**Scope at the HTTP level.** Before the request reaches the SDK, the filter reads the JSON-RPC body; a `tools/call` of a write tool with a token without `boards:write` is answered `403` with `WWW-Authenticate: Bearer error="insufficient_scope", scope="boards:read boards:write", resource_metadata="…"`, so that clients can ask for more.

### 3. Requests and errors at the HTTP level

- No, unknown, expired or revoked token: `401` with `WWW-Authenticate` as above.
- MCP switched off by the administrator: `404` for `/mcp`, the OAuth endpoints and the metadata, as if they did not exist.
- `Origin` header present and not the app's own address: `403` (protection against DNS rebinding, as the transport spec asks).
- Request body over 1 MB: `413`.
- Rate limit per token: 120 calls per minute, 2,000 changed elements per minute, kept per instance in memory; over it the tool answers with an error result saying when to retry. With several instances the limit is per instance, which is acceptable for this purpose.

### 4. Tools

Every tool that takes a board loads it through `BoardAccess.require(board, account, role)`: a board the person is not a member of is "not found", whatever the reason. Write tools need scope `boards:write` and role editor; they are annotated `destructiveHint` where they delete. Results are JSON text plus `structuredContent`.

| Tool | Needs | What it does |
| --- | --- | --- |
| `list_boards` | read | Boards of the person: id, name, own role, folder path, last edited |
| `read_board` | read | Board name, own role, elements as summaries; optional `area` (x, y, w, h) and `types` filter; at most 1,000 elements, with a note when more were left out |
| `search_elements` | read | Elements whose text or label contains the words, on one board or all of the person's boards; at most 100 hits |
| `create_elements` | write | Up to 200 notes, texts, shapes and arrows; positions optional |
| `update_elements` | write | Changes given fields of up to 200 elements (text, colour, position, size, rotation, shape, line ends, label) |
| `delete_elements` | write | Deletes up to 200 elements |
| `group_elements` / `ungroup_elements` | write | Groups elements or dissolves groups, as the web app does |
| `arrange_elements` | write | Puts elements in a row, column or grid with a gap |

An element summary carries `id`, `type`, `x`, `y`, `w`, `h`, `rotation`, `text` (notes, text, shapes, topics, to-do titles), `color`, `shape`, `label`, `from`/`to` for lines (element id and side, or a point), `locked`, `group`. Pen strokes and images are listed with box only. The tool descriptions explain the coordinate system (board units, y down, a new note is 144 wide) and the allowed colours, so an assistant does not need to guess.

New elements without a position are placed in free space to the right of the existing content, in reading order, so they never cover what is there. Arrows connect to element ids and sides.

Changes are checked by building the full element data as the web app would (taking the stored element and applying the given fields) and passing it through `ElementCheck.check`; anything it refuses becomes a tool error naming the element. A call is all or nothing: if one element is refused, nothing is stored.

### 5. Locks

`update_elements`, `delete_elements`, `arrange_elements` and grouping refuse an element that is locked (or in a locked group) with an error naming it. This is enforced in the MCP layer only, matching how the web app treats locks today; server-side enforcement for the WebSocket stays a separate question.

### 6. Into the room

`BoardRooms` gets a public `apply(boardId, accountId, puts, deletes)` used by the MCP tools. It takes the room as `addGuestNote` does (creating and giving it up again when nobody has the board open), applies the same checks as a browser `put` and `delete` (element limit, videos switch, to-do entries, reactions, timers), stores through `BoardElements` and sends an `elements` message with `by: "assistant"` and the person's account id. Browsers treat a `by` they do not know like any other person's change, so undo stacks of the people on the board are untouched; the change is in the board history as the person's step. `put` and `delete` are split so the browser path and this path share the same code.

### 7. Administration

Instance setting `mcp_enabled` (default on), a switch "Assistants (MCP)" in the administration next to "Board history", logged in the admin log. Off: `/mcp` answers 404 and the settings section says that the administrator has switched it off; tokens are kept.

## Risks / Trade-offs

- A leaked token gives an attacker the person's boards for its lifetime. Mitigations: shown once, prefix for secret scanning, expiry by default, short-lived OAuth access tokens, refresh rotation with reuse detection, read-only option, revocation, last-use date, scope limited to `/mcp`.
- A registered client can call itself anything. The consent page marks such names as self-declared and shows the host it returns to; only metadata documents tie a name to a domain.
- Fetching a client's metadata document makes the server request a URL a stranger chose. Only public addresses, https, no redirects, small and quick.
- Prompt injection: text on a board can try to instruct the assistant. The server cannot prevent this; read-only tokens and the person's own role bound the damage. Documented in the settings section.
- `reactor-core` comes in as a dependency of the SDK; we use only its synchronous server.
- Large boards: `read_board` caps at 1,000 elements and offers an area filter, so a response stays within what a model can use.

## Migration Plan

`V20__assistant_access` creates the tables; next free number at the time of writing (V19 is board history). Before merging, check open pull requests (#188, #15, #175) and renumber if one of them has taken V20. Rolling back: switch MCP off; the table can stay.

## Open Questions

None blocking. Follow-ups to file as issues: "via assistant" marks in the history, server-side lock enforcement for the WebSocket, MCP resources and prompts.
