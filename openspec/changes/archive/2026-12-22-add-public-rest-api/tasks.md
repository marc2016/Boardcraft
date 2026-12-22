## 1. Tokens for one board

- [x] 1.1 Migration: nullable `board_id` on `access_tokens` (references `boards`, cascade), index
- [x] 1.2 `AccessTokens` and `Bearer` carry the board; creating, listing and revoking board tokens; owners list and revoke all tokens of a board
- [x] 1.3 `BoardTools`: a board token reaches only its board (list, read, search, create board, copy to board)
- [x] 1.4 Endpoints for the sharing dialog: list, create, revoke tokens of a board

## 2. Public API

- [x] 2.1 `SecurityFilterChain` for `/api/v1/**`: bearer only, no session/CSRF, CORS without credentials, `no-store`, switch `api_enabled` (404 when off)
- [x] 2.2 Typed methods in `BoardTools` for reading, searching and changing elements, used by MCP and REST
- [x] 2.3 Controllers in `app.boardcraft.publicapi`: me, boards, board, elements (paging, filters, `changedSince`), batch create/change/delete, other tools under `/tools/{name}`
- [x] 2.4 Problem details with stable codes; limits shared with MCP, 429 with `Retry-After`
- [x] 2.5 Element schemas taken from the tools `create_elements` and `update_elements`; unknown fields refused

## 3. OpenAPI and Swagger

- [x] 3.1 Add `springdoc-openapi-starter-webmvc-ui` 3.x, limited to `app.boardcraft.publicapi`; description at `/api/v1/openapi.json`, UI and assets under `/api/v1/docs`, bearer "Authorize"
- [x] 3.2 Check that the UI loads through the frontend's nginx and that "Try it out" works with a token

## 4. Frontend

- [x] 4.1 Account settings: token list shows "All boards" or the board; section also names the public API and links the docs
- [x] 4.2 Sharing dialog: section "API tokens" (create, copy once, list, revoke; owners see all)
- [x] 4.3 Admin page: switch "Public API"
- [x] 4.4 Every new text in all eight languages; check the dialog in German and on a phone

## 5. Tests and docs

- [x] 5.1 Backend tests: auth, scopes, roles, board tokens, locks, batch all-or-nothing, limits, switch, live broadcast, OpenAPI document contains only `/api/v1`
- [x] 5.2 Component tests for the token section of the board settings and the account settings (mocked backend)
- [x] 5.3 README and website: name the public API next to the MCP server (website texts in all eight languages, `build-website.mjs --update-english`, `--check`)
