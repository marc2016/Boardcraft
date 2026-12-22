## 1. Tokens for one board

- [ ] 1.1 Migration: nullable `board_id` on `access_tokens` (references `boards`, cascade), index
- [ ] 1.2 `AccessTokens` and `Bearer` carry the board; creating, listing and revoking board tokens; owners list and revoke all tokens of a board
- [ ] 1.3 `BoardTools`: a board token reaches only its board (list, read, search, create board, copy to board)
- [ ] 1.4 Endpoints for the sharing dialog: list, create, revoke tokens of a board

## 2. Public API

- [ ] 2.1 `SecurityFilterChain` for `/api/v1/**`: bearer only, no session/CSRF, CORS without credentials, `no-store`, switch `api_enabled` (404 when off)
- [ ] 2.2 Typed methods in `BoardTools` for reading, searching and changing elements, used by MCP and REST
- [ ] 2.3 Controllers in `app.boardcraft.publicapi`: me, boards, board, elements (paging, filters, `updatedSince`), batch create/change/delete, export
- [ ] 2.4 Problem details with stable codes; limits shared with MCP, 429 with `Retry-After`
- [ ] 2.5 Element schemas per kind with discriminator `kind`; unknown fields refused

## 3. OpenAPI and Swagger

- [ ] 3.1 Add `springdoc-openapi-starter-webmvc-ui` 3.x, limited to `app.boardcraft.publicapi`; description at `/api/v1/openapi.json`, UI and assets under `/api/v1/docs`, bearer "Authorize"
- [ ] 3.2 Check that the UI loads through the frontend's nginx and that "Try it out" works with a token

## 4. Frontend

- [ ] 4.1 Account settings: token list shows "All boards" or the board; section also names the public API and links the docs
- [ ] 4.2 Sharing dialog: section "API tokens" (create, copy once, list, revoke; owners see all)
- [ ] 4.3 Admin page: switch "Public API"
- [ ] 4.4 Every new text in all eight languages; check the dialog in German and on a phone

## 5. Tests and docs

- [ ] 5.1 Backend tests: auth, scopes, roles, board tokens, locks, batch all-or-nothing, limits, switch, live broadcast, OpenAPI document contains only `/api/v1`
- [ ] 5.2 e2e for the sharing dialog's token section (mocked backend)
- [ ] 5.3 README and website: name the public API next to the MCP server (website texts in all eight languages, `build-website.mjs --update-english`, `--check`)
