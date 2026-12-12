# Tasks

## 1. Server

- [x] 1.1 Check `todo` elements in `ElementCheck.java`: place, width, sticky-note colour, title (≤ 200), `hideDone`, at most 200 entries with unique ids, text (≤ 1,000) and done; drop other fields. Verify with new cases in `ElementCheckTests.java` (valid list, 201 entries, duplicate ids, long text, unknown fields dropped).
- [x] 1.2 In `BoardRooms.put`, keep the stored entries when a live `todo` element is stored again; take the sent entries for new elements and `restore`. Verified in `TodoListTests`: tick via `todo`, then `put` a moved copy with old entries, and the tick stays.
- [x] 1.3 Add the message `todo` with the ops `add`, `text`, `done`, `remove`, `move`: editors only, applied under the room's lock to the stored list, checked, stored with a new version and sent as `elements` with the sender's `seq`; a missing list or entry changes nothing and answers with the current state. Verify with server tests for each op, for two ticks of different entries arriving one after the other, for a viewer being refused, for a retried `add` not duplicating, and for the limits.

## 2. Model and logic in the browser

- [x] 2.1 Add `TodoData`, `TodoEntry` and `TodoElement` to `model.ts`, include `todo` in the element union, in `isBox`/docking, in `colorsFor` (note colours) and wherever types are listed (`geometry.ts` bounds, hits, moving and resizing the width). Verify with `npm run typecheck` and the existing tests.
- [x] 2.2 New module `todo.ts`: `applyTodoOp`, `inverseOf`, progress ("n of m", hidden count) and `todoLayout` (height from title and entries with the text measuring of `text.ts`). Verify with `todo.test.ts`: every op and its inverse give back the list, ops on missing entries change nothing, layout grows with entries and narrower width.
- [x] 2.3 Store: a method that applies a change of an entry locally and records the history step `{ todo: { element, op, inverse } }`; undo and redo send inverse and op; gather typing in one entry into one step. Verify in `store.test.ts`: undo of a tick leaves another person's tick, undo of a removal brings the entry back at its place.
- [x] 2.4 Sync: send `todo` messages through the outbox with the list as pending, so that remote versions wait for the echo, and resend them after a lost connection. Verify in `sync.test.ts` with the fake socket: message shape, echo clears the pending state, resend after reconnect.

## 3. Drawing, ticking and editing

- [x] 3.1 Draw the list in `ElementView.tsx`: card in the note colour, header with title and progress, rows with box and wrapped text, done entries struck through and greyed, hidden entries left out with the hidden count. Verify with a test in `BoardPicture.test.tsx` that the preview shows the header "2 of 5" and struck-through entries.
- [x] 3.2 Ticking in `Canvas.tsx`: a pointer down on a box ticks the entry for editors without changing the selection or starting a drag, mouse and touch alike; nothing for viewers. Verify in `BoardScreen.test.tsx`: click on a box of an unselected list ticks it and sends `todo`, viewer click sends nothing.
- [x] 3.3 Keyboard and screen readers: with a selected list, an overlay of real checkboxes named by the entry text, reachable with Tab and ticked with Space. Verify in `BoardScreen.test.tsx` with `getByRole('checkbox', { name })`.
- [x] 3.4 Tool "To-do list" with key `L` in `Toolbar.tsx` and `keys.ts`: places a yellow list with one empty entry and opens it for writing. Verify in `BoardScreen.test.tsx`.
- [x] 3.5 `TodoEditor.tsx`: title and one textarea per entry; Enter adds or splits, Backspace in an empty entry removes, arrows move between entries, Alt + arrows reorder, Escape and a click outside close; text sent live at most every 300 ms; limits enforced. Verify with board screen tests for each key.
- [x] 3.6 Reorder by dragging the handle of a row with mouse and finger, sending one `move`. Verify with a board screen test using pointer events.
- [x] 3.7 "Hide done" and "Show done" in the selection bar (`SelectionBar.tsx`) for lists, as an ordinary element change. Verify with a board screen test that the list shrinks and the header shows the hidden count.

## 4. Finishing

- [x] 4.1 Run the whole check locally: frontend `npm run lint`, `npm run typecheck`, `npm test`; backend `./mvnw verify`; `scripts/check-openspec-issues.sh`. All pass.
- [x] 4.2 Try it in the built app with two browser windows (Playwright against the mocked server, `e2e/collaboration.spec.ts`): both tick an entry at the same time, one moves the list while the other takes a tick back; the result is noted in the pull request.

## Workflow follow-up

- Archive the change with `openspec-archive-change`, which adds `board-todo-lists` to `openspec/specs/`.
- Open the pull request with `Closes #69`; the user merges it.
