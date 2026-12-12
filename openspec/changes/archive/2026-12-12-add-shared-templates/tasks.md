# Tasks

## 1. Database and copying

- [x] 1.1 Add migration `V7__templates.sql` (column `boards.kind`, tables `templates` and `template_ratings`); `DatabaseMigrationTests` passes.
- [x] 1.2 Add `BoardCopies` that copies background, live elements and preview into another board and leaves reactions, members, invite links and tombstones behind; covered by an integration test.
- [x] 1.3 Make sure board purge and every board query ignore boards of kind `template`; integration test that a snapshot never shows up in overview, trash or socket.

## 2. Duplicating a board

- [x] 2.1 Add `POST /api/boards/{id}/duplicate` (owner and editors, name "Copy of …" shortened to 100, filed in the caller's folder of the original); `BoardTests` cover editor, viewer refused, folder, long name and independence of the copy.

## 3. Templates backend

- [x] 3.1 Add the `Templates` service and `TemplateController` for publish, list, change details, update snapshot, remove (author or administrator) and preview; integration tests for each access rule in the specs.
- [x] 3.2 Add starting a board from a template (`POST /api/templates/{id}/boards`), with 404 for a removed template; integration test.
- [x] 3.3 Add ratings (`PUT`/`DELETE /api/templates/{id}/rating`), average, count and own rating in the list, author refused, 1–5 whole stars only; integration tests.
- [x] 3.4 Keep templates when the author's account or the source board is deleted (author shown as none, update refused); integration test.
- [x] 3.5 Add `templateId` to the owner's board answer in the overview; test.

## 4. Web app

- [x] 4.1 Add the template API functions and types to `lib/api.ts` and the fake board server used by tests.
- [x] 4.2 Add the sidebar entry "Templates" and the route `/templates`; shell unit test for the current entry.
- [x] 4.3 Build `TemplatesPage` with tiles, empty state, order "Best rated"/"Newest" and search; unit tests for order, search and empty state.
- [x] 4.4 Build `StarRating` (keyboard, announced value, remove rating, read-only for the author); unit test.
- [x] 4.5 Build the larger-picture dialog and the "Use template" dialog that creates the board and opens it; unit test.
- [x] 4.6 Add "Duplicate", "Publish as template" and "Update template" to the board menu with their dialogs, and the author's and administrator's "Edit details"/"Remove" on template tiles; unit tests for the menu per role.
- [x] 4.7 Add the link "Start from a template" to the "New board" dialog; unit test.

## 5. Verification

- [x] 5.1 End-to-end test: one user publishes a board as a template, a second user rates it, starts a board from it and sees the content; `npm run test:e2e` passes.
- [x] 5.2 Backend and frontend test suites, lint and `scripts/check-openspec-issues.sh` pass.

## Workflow follow-up

- If #6 (images) is merged first: add copying of image rows and files to `BoardCopies` with a test before merging; otherwise #6 adds it.
- Archive the change and open the pull request with `Closes #61`.
