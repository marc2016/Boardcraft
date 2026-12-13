## 1. Backend: Miro access

- [x] 1.1 Configuration `boardcraft.miro.client-id` / `client-secret`, env in `deploy/compose.yaml` and `.env.example`, README section on registering the Miro app (redirect address, scope `boards:read`)
- [x] 1.2 `InstanceSettings.miroImport` flag (on by default), admin API and `GET /api/miro` (enabled, oauth configured, connected)
- [x] 1.3 OAuth: `/api/miro/connect` with state, `/api/miro/callback` exchanging the code, access token only in the HTTP session
- [x] 1.4 `MiroClient`: board, items, connectors, groups paged; 429 with `Retry-After` and backoff; error reasons; image download without credentials, https and public addresses only, size limit

## 2. Backend: mapping and import

- [x] 2.1 `MiroMapper`: positions (parents, centre → top left), rotation, groups
- [x] 2.2 Notes, shapes, text, cards, frames with colour, size and form mapping; HTML → plain text
- [x] 2.3 Connectors → lines: docking, sides, route, heads, dash, width, caption
- [x] 2.4 Images and YouTube/Vimeo embeds; skip report by Miro type
- [x] 2.5 `BoardFiles.importBoard` shared by file and Miro import
- [x] 2.6 Import jobs: `POST /api/miro/imports`, `GET /api/miro/imports/{id}`, one per person, kept ten minutes, token only in memory, request logging excluded
- [x] 2.7 Tests with recorded Miro answers (a small JDK HTTP server): mapping of each type, paging, 429, 401/404, too large, failure midway creates nothing, token never stored

## 3. Frontend

- [x] 3.1 "Import from Miro" in the overview menu, hidden when switched off
- [x] 3.2 Dialog: link, "Connect Miro" or token with guide, progress, report, open the board; link kept across the OAuth round trip
- [x] 3.3 Switch and OAuth status in the administration
- [x] 3.4 Texts in all eight languages (informal), checked in German
- [x] 3.5 Unit tests for the dialog, e2e with mocked backend

## 4. Finish

- [x] 4.1 Product page and README list the Miro import
- [x] 4.2 `openspec validate --strict`, `scripts/check-openspec-issues.sh`
