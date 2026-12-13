## 1. Storing the history

- [x] 1.1 Add Flyway migration `V19__board_history.sql` with `board_history_steps` and `board_history_frames` (keys `(board_id, seq)`, `ON DELETE CASCADE` to `boards`) and the columns `boards.history`, `boards.history_gap`; verify with `DatabaseMigrationTests`.
- [x] 1.2 Add `BoardHistory.before`/`record`: writes the start frame before a board's first step, one step per non-empty change, and a frame after every 200th step (constant, lowered in tests); verify with `HistoryTests` (first step, frame cadence, empty changes).
- [x] 1.3 Call it inside `BoardElements.put` and `BoardElements.delete` (same transaction); verify in `HistoryTests` that put and delete add one step each, a viewer's refused change and reactions add none.
- [x] 1.4 Serialize the `seq` of a board with a transaction-scoped advisory lock instead of a retry (see design).
- [x] 1.5 Copies and templates start without history; their first change writes a frame of the copied elements (same code path as any board without history; covered by the "starts with a frame" case in `HistoryTests`).

## 2. Switches

- [x] 2.1 Instance switch (`InstanceSettings.boardHistory`, field `boardHistory` of the admin settings) and board switch (`PUT /api/boards/{id}/history`, owner only); verify in `HistoryTests` (admin/owner may, others refused, off = no steps, history_off / not found).
- [x] 2.2 Set `history_gap` when either switch is turned on again and write one `gap` step before the next change; verify in `HistoryTests`.
- [x] 2.3 Add the switch to the administration page and "Keep history" to the board settings dialog (owner switch, text for others, hidden when the instance is off); verify with `BoardSettingsDialog.test.tsx`.

## 3. Reading the history

- [x] 3.1 Add `GET /api/boards/{id}/history` and `GET /api/boards/{id}/history/steps?from&to` (nearest frame plus at most 1 000 steps) in a new `HistoryController`; members only, "not found" for anybody else; verify in `HistoryTests`.
- [x] 3.2 Document the endpoints: there is no endpoint list in `docs/`; the controller documents them.

## 4. Cleanup

- [x] 4.1 Add the hourly fold of steps older than 90 days into a new start frame; verify with `MovableClock` in `HistoryTests`.
- [x] 4.2 Make `BoardImages.purge` keep images that a kept step or frame shows; verify in `HistoryTests` that the image survives the tombstone purge and goes after the fold.

## 5. Time machine view

- [x] 5.1 Add `timeMachine.ts` (pages, replay, cache); verify with `timeMachine.test.ts`.
- [x] 5.2 Add the time machine as a mode of the board page with a frozen canvas and the bottom bar (slider, Play/Pause, Step back/forward, speed 1×/4×/16×, person and time, marked elements); verify with `e2e/history.spec.ts`.
- [x] 5.3 Add "History" to the board menu for every role while history is on for instance and board; verify in `BoardScreen.test.tsx`.
- [x] 5.4 Show a `gap` step as "While history was off" in the bar.
- [x] 5.5 Keyboard: space plays and pauses, arrows step (e2e); the bar wraps to the window width on phones.

## 6. Restore

- [x] 6.1 "Restore this state" for owners and editors with a confirmation; `store.restoreTo` applies the difference as one undoable step; verify with store unit tests and the e2e case (restore reaches the server, Undo brings the previous board back, viewer sees no button).

## 7. Check

- [x] 7.1 `./mvnw test`, `npm run lint`, `npm run typecheck`, `npx vitest run`, the affected e2e specs and `scripts/check-openspec-issues.sh`; all green.
- [x] 7.2 Try it in the real app: three notes, time machine, step back, restore, reload (one browser; scripted).
