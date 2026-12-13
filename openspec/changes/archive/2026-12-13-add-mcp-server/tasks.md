## 1. Tokens

- [x] 1.1 Migration `V22__assistant_access` (access tokens, OAuth clients, authorizations, grants); `AccessTokens` repository with create, list, revoke, revoke all, find by token
- [x] 1.2 `/api/account/tokens` (GET, POST, DELETE `{id}`); limit 20; revoke all on "sign out everywhere"
- [x] 1.3 Backend tests: hashing, expiry, revoke, disabled account, limit

## 2. OAuth

- [x] 2.0a Metadata endpoints (protected resource, authorization server) and the `401` header
- [x] 2.0b Client registration and Client ID Metadata Documents with the SSRF guard; redirect address rules
- [x] 2.0c Authorize endpoint, pending requests, consent API (`/api/oauth/requests/{id}`), codes
- [x] 2.0d Token endpoint (code + PKCE, refresh rotation with reuse detection), revocation, grants list and disconnect
- [x] 2.0e Backend tests for the whole flow and its refusals

## 2b. Endpoint

- [x] 2.1 Dependencies `mcp-core` and `mcp-json-jackson3`; `McpConfiguration` registers the stateless servlet transport at `/mcp`
- [x] 2.2 Own `SecurityFilterChain` for `/mcp`: bearer token filter, no session, no CSRF, 401 with `WWW-Authenticate`, Origin check, body limit, 404 while switched off
- [x] 2.3 Rate limiter per token (calls, changed elements)
- [x] 2.4 Instance setting `mcp_enabled`, admin endpoint and log entry

## 3. Tools

- [x] 3.1 `BoardRooms.apply` for changes without a connection, sharing code with `put` and `delete`
- [x] 3.2 Element summaries and `list_boards`, `read_board`, `search_elements`
- [x] 3.3 `create_elements` (note, text, shape, arrow; free-space placement), `update_elements`, `delete_elements`
- [x] 3.4 `group_elements`, `ungroup_elements`, `arrange_elements`
- [x] 3.5 Role, scope and lock checks; all-or-nothing; tool descriptions with coordinates and colours
- [x] 3.6 Backend tests with the SDK's client against the running server: each tool, rights, locks, live message to a connected board socket, history step

## 4. Web app

- [x] 4.1 Settings section "Assistants": address with copy, guide, warning, connected apps, token list, create dialog with one-time display, revoke
- [x] 4.1b Consent page `/connect/:id`
- [x] 4.2 Admin switch "Assistants (MCP)"
- [x] 4.3 Browsers accept `elements` messages with `by: "assistant"`
- [x] 4.4 Unit and e2e tests for the section and the switch

## 5. Finish

- [x] 5.0 nginx and Vite forward `/mcp`, `/oauth/`, `/.well-known/oauth-*`
- [x] 5.1 Docs: connecting claude.ai, Claude Code, Cursor and the MCP Inspector
- [x] 5.2 Check with a real MCP client (official TypeScript SDK: OAuth discovery, registration, consent, tools) against a running server
- [x] 5.3 File follow-up issues (#196 history marks, #197 server-side locks, #198 resources and prompts)
- [x] 5.4 Check the migration number against open pull requests
