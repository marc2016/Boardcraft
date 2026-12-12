## 1. Database and server

- [x] 1.1 Add migration `V<next>__element_parkings.sql` with the table, keys and index from design.md; verify with `DatabaseMigrationTests`.
- [x] 1.2 Add the `parking` type to `ElementCheck` (box, label up to 80 characters, shape colour, minimum size); verify with new cases in `ElementCheckTests`.
- [x] 1.3 Add `ElementParkings` (park/move with upsert, unpark, unpark all, people of lots, of a board, of an account on a board); verify through the server tests in 1.6.
- [x] 1.4 Handle `park` and `unpark-all` in `BoardRooms` under the room lock, with refusals and the `parking` broadcast; add `parkings` to `init` and to the answer of an undone deletion.
- [x] 1.5 Remove a person's parkings on member removal (`BoardMembers`, `AccountRemoval`) and tell the room.
- [x] 1.6 Write `ParkingTests` like `ReactionTests`: park, move to another lot, unpark, idempotent repeats, unpark all by editor, refusal for viewer, not-a-lot, deleted lot, delete and undo, survives closing, member removal, account deletion, copied board starts empty. Run `./mvnw test -Dtest=ParkingTests,ElementCheckTests`.

## 2. Frontend model and sync

- [x] 2.1 Add `ParkingElement` to `model.ts` (type, data, defaults, colours); verify with `model.test.ts`.
- [x] 2.2 Add the `park`, `unpark-all` and `parking` messages and `init.parkings` to `sync.ts`, and the parked people per lot to `store.ts` (not in history; duplicates start empty); verify with store tests.
- [x] 2.3 Work out the count and present/away state from the people on the board; verify with unit tests (same person twice, left, back).

## 3. Frontend drawing and interaction

- [x] 3.1 Add the "Parking lot" tool to `Toolbar.tsx` and placing in `Canvas.tsx`; verify in `BoardScreen.test.tsx`.
- [x] 3.2 Draw the lot in `ElementView.tsx`: box, label (editable like a shape's text), count, cursors with "You", faded away people, "+K" overflow with names, "Park me"/"Unpark me"; verify with board screen tests incl. keyboard.
- [x] 3.3 Add "Unpark all" to `SelectionMenu.tsx` for editors and the owner only; verify with board screen tests.
- [x] 3.4 Show only box and label in `picture.ts`/`BoardPicture.tsx` and the preview; verify with `picture.test.ts`.

## 4. Check and finish

- [x] 4.1 Run the full frontend checks (`npm run lint`, `npm test`, type check) and backend tests; all green.
- [x] 4.2 Try it in the running app with two browsers (park, count, leave, unpark all) and fix what shows up: done as the end-to-end test `e2e/parking.spec.ts` against the built app; it showed that a tenth tool no longer fits the toolbar on a phone, which now scrolls sideways there.
- [x] 4.3 Run `scripts/check-openspec-issues.sh`; passes.

## Workflow follow-up

- Archive the change and open the pull request with `Closes #72`; Marinek merges it.
