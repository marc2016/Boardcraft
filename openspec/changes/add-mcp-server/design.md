# Design: an MCP server for AI assistants

## Context

Boards are edited over the board WebSocket: `BoardRooms` checks each change with `ElementCheck`, stores it with `BoardElements` (which also records the board history) and sends it to everybody in the room. Access is decided by `BoardAccess` from board membership and `Role`. The API under `/api` uses a session cookie with CSRF protection. Locks (`locked: true` in element data) are honoured by the web app; the server keeps the flag but does not enforce it. A board holds at most 5,000 elements.

## Goals / Non-Goals

Goals: an assistant can read and edit boards with exactly the person's rights; edits are live and recorded like the person's own; one endpoint that works from Claude Code, Cursor, VS Code and the MCP Inspector today, and from claude.ai once #144 adds OAuth.

Non-goals: OAuth (#144), the in-app assistant (#143), resources and prompts, editing special elements (images, videos, timers, pads, inboxes, to-do lists, pen strokes), board administration.

## Decisions

### 1. Official MCP Java SDK, stateless, plain servlet

`io.modelcontextprotocol.sdk:mcp-core` 2.2.x with `mcp-json-jackson3` (the app uses Jackson 3). The endpoint is `HttpServletStatelessServerTransport` registered as a servlet at `/mcp` with a `McpStatelessSyncServer`. Stateless means no MCP session lives on the server: any instance can answer any request (#19), and there is nothing to clean up.

Alternatives: Spring AI's MCP server starter adds a large dependency tree and its own auto-configuration for one endpoint; an own JSON-RPC implementation would have to follow every revision of the protocol. The SDK keeps us on the current protocol version with little code.

### 2. Personal access tokens first, OAuth in #144

The MCP authorization spec asks for OAuth 2.1, which is what claude.ai, Claude Desktop and mobile need for custom connectors. Building an authorization server (metadata, client registration, PKCE, consent, refresh rotation) is a change of its own and is security work that deserves its own review (#144). Clients that let a person set a header (Claude Code, Cursor, VS Code, MCP Inspector, scripts) work with a bearer token now. So:

- A token is 32 random bytes, Base64url, with the prefix `bct_` so secret scanners can recognise it. The table `access_tokens` holds its SHA-256 hash, the account, a name (≤ 60 characters), the scope (`read` or `write`), created, expires (30, 90 or 365 days, or never; default 90), last used (written at most once a minute) and revoked. At most 20 live tokens per account.
- The token is shown once after creating it. The list shows name, scope, created, expires and last used; "Revoke" ends it at once.
- Tokens are accepted only on `/mcp`, in a separate `SecurityFilterChain` that takes no session cookie and no CSRF token, so a token can never call the rest of the API and a browser session can never call `/mcp` (no CSRF through the cookie).
- A token stops working when its account is disabled or deleted, and "Sign out everywhere" (own or by an administrator) revokes all tokens of the account as well. Changing the password does not.
- #144 adds OAuth access tokens with the same scopes; the tool layer only sees "account + scope", so it does not change.

### 3. Requests and errors at the HTTP level

- No, unknown, expired or revoked token: `401` with `WWW-Authenticate: Bearer realm="boardcraft"` (#144 adds `resource_metadata`).
- MCP switched off by the administrator: `404`, as if the endpoint did not exist.
- `Origin` header present and not the app's own address: `403` (protection against DNS rebinding, as the transport spec asks).
- Request body over 1 MB: `413`.
- Rate limit per token: 120 calls per minute, 2,000 changed elements per minute, kept per instance in memory; over it the tool answers with an error result saying when to retry. With several instances the limit is per instance, which is acceptable for this purpose.

### 4. Tools

Every tool that takes a board loads it through `BoardAccess.require(board, account, role)`: a board the person is not a member of is "not found", whatever the reason. Write tools need scope `write` and role editor; they are annotated `destructiveHint` where they delete. Results are JSON text plus `structuredContent`.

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

- A leaked token gives an attacker the person's boards for its lifetime. Mitigations: shown once, prefix for secret scanning, expiry by default, read-only option, revocation, last-use date, scope limited to `/mcp`.
- Prompt injection: text on a board can try to instruct the assistant. The server cannot prevent this; read-only tokens and the person's own role bound the damage. Documented in the settings section.
- `reactor-core` comes in as a dependency of the SDK; we use only its synchronous server.
- Large boards: `read_board` caps at 1,000 elements and offers an area filter, so a response stays within what a model can use.

## Migration Plan

`V20__access_tokens` creates the table; next free number at the time of writing (V19 is board history). Before merging, check open pull requests (#188, #15, #175) and renumber if one of them has taken V20. Rolling back: switch MCP off; the table can stay.

## Open Questions

None blocking. Follow-ups to file as issues: "via assistant" marks in the history, server-side lock enforcement for the WebSocket, MCP resources and prompts.
