## 1. Storing the history

- [ ] 1.1 Add Flyway migration `V13__board_history.sql` with `board_history_steps` and `board_history_frames` (keys `(board_id, seq)`, `ON DELETE CASCADE` to `boards`); verify with `DatabaseMigrationTests`.
- [ ] 1.2 Add `BoardHistory.record(boardId, accountId, stored)`: writes the start frame before a board's first step, one step per non-empty change, and a frame after every 200th step (constant, lowerable in tests); verify with a new `BoardHistoryTests` (integration) covering first step, frame cadence and empty changes.
- [ ] 1.3 Call `record` inside `BoardElements.put` and `BoardElements.delete` (same transaction); verify in `WhiteboardTests` that put, delete, restore and a to-do change each add one step, a viewer's refused change adds none, and reactions add none.
- [ ] 1.4 Handle a `seq` conflict on insert with one retry; verify with a test that writes two steps for one board concurrently.
- [ ] 1.5 Check that `BoardCopies` and templates leave the copy without history and that its first change starts with a frame of the copied elements; verify in `BoardTests`/`TemplateTests`.

## 2. Reading the history

- [ ] 2.1 Add `GET /api/boards/{id}/history` (range, times, people) and `GET /api/boards/{id}/history/steps?from&to` (nearest frame plus at most 1 000 steps) to `BoardController` or a new `HistoryController`; members only, "not found" for anybody else; verify in a new `HistoryTests` incl. viewer allowed, non-member and trashed board refused, paging limits.
- [ ] 2.2 Document both endpoints where the other board endpoints are documented (`docs/`), if such a list exists; verify by reading the page.

## 3. Cleanup

- [ ] 3.1 Add the hourly fold of steps older than 90 days into a new start frame; verify with `MovableClock` in `BoardHistoryTests` that the state at a kept step is unchanged and older rows are gone.
- [ ] 3.2 Make `BoardImages.purge` keep images that a kept step or frame shows; verify in `ImageTests` that a deleted image element's image survives the purge while its step is kept and goes after the fold.

## 4. Time machine view

- [ ] 4.1 Add a history client in `frontend/src/whiteboard/` that loads range and pages and rebuilds the state at any `seq` (frame + steps, cached pages); verify with unit tests (`history.test.ts`) for jumping forward, backward and across pages.
- [ ] 4.2 Add the route `/b/:boardId/history` with a read-only canvas (no toolbar, no selection, pan and zoom kept) and the bottom bar: slider, Play/Pause, Step back/forward, speed 1×/4×/16×, person and time, outline of the step's elements; verify with component tests and an e2e spec `history.spec.ts` against the mocked backend.
- [ ] 4.3 Add "History" to the board island's menu for every role; verify in `BoardScreen.test.tsx` for editor and viewer.
- [ ] 4.4 Make the bar usable with the keyboard (space play/pause, arrows step) and on phones; verify in the e2e spec and a `*.touch.spec.ts` case.

## 5. Restore

- [ ] 5.1 Add "Restore this state" for owners and editors with a confirmation; the store applies the difference to the live board as one undoable gesture (`put` with `restore`, `delete`); verify with a store unit test and an e2e case: restore, others see it, Undo brings the previous board back, viewer sees no button.

## 6. Check

- [ ] 6.1 Run `./mvnw verify`, `npm run lint`, `npm test`, the e2e suite and `scripts/check-openspec-issues.sh`; all green.
- [ ] 6.2 Try it in the real app with two browsers: work on a board, open the time machine, play, jump, restore.

## Workflow follow-up

- Archive the change and open the pull request with `Closes #8`.
