## 1. Tokens

- [ ] 1.1 Migration `V20__access_tokens` (hash, account, name, scope, created, expires, last used, revoked); `AccessTokens` repository with create, list, revoke, revoke all, find by token
- [ ] 1.2 `/api/account/tokens` (GET, POST, DELETE `{id}`); limit 20; revoke all on "sign out everywhere"
- [ ] 1.3 Backend tests: hashing, expiry, revoke, disabled account, limit

## 2. Endpoint

- [ ] 2.1 Dependencies `mcp-core` and `mcp-json-jackson3`; `McpConfiguration` registers the stateless servlet transport at `/mcp`
- [ ] 2.2 Own `SecurityFilterChain` for `/mcp`: bearer token filter, no session, no CSRF, 401 with `WWW-Authenticate`, Origin check, body limit, 404 while switched off
- [ ] 2.3 Rate limiter per token (calls, changed elements)
- [ ] 2.4 Instance setting `mcp_enabled`, admin endpoint and log entry

## 3. Tools

- [ ] 3.1 `BoardRooms.apply` for changes without a connection, sharing code with `put` and `delete`
- [ ] 3.2 Element summaries and `list_boards`, `read_board`, `search_elements`
- [ ] 3.3 `create_elements` (note, text, shape, arrow; free-space placement), `update_elements`, `delete_elements`
- [ ] 3.4 `group_elements`, `ungroup_elements`, `arrange_elements`
- [ ] 3.5 Role, scope and lock checks; all-or-nothing; tool descriptions with coordinates and colours
- [ ] 3.6 Backend tests with the SDK's client against the running server: each tool, rights, locks, live message to a connected board socket, history step

## 4. Web app

- [ ] 4.1 Settings section "Assistants": address with copy, guide, warning, token list, create dialog with one-time display, revoke
- [ ] 4.2 Admin switch "Assistants (MCP)"
- [ ] 4.3 Browsers accept `elements` messages with `by: "assistant"`
- [ ] 4.4 Unit and e2e tests for the section and the switch

## 5. Finish

- [ ] 5.1 Docs: connecting Claude Code, Cursor and the MCP Inspector
- [ ] 5.2 Check with the MCP Inspector against a running server
- [ ] 5.3 File follow-up issues (history marks, server-side locks, resources and prompts)
- [ ] 5.4 Check the migration number against open pull requests
