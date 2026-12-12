# Tasks

## 1. Server

- [ ] 1.1 Keep `locked: true` for every type in `ElementCheck.check` after the type's own check, and drop any other value; `ElementCheckTests` for a locked element of each type, for `false`, a string and a number, and that an unlocked element carries no field.
- [ ] 1.2 WebSocket test in `BoardRoomsTests` (or the existing socket tests) that a locked element is stored, passed on and sent in `init`, and that a later `put` without the flag unlocks it.

## 2. Browser model and store

- [ ] 2.1 Add `locked?: true` to every data type in `model.ts` with `isLocked(element)` and `withLock(element, on)`; `model.test.ts`.
- [ ] 2.2 Guard `BoardStore.set` and `remove`: refuse changes to a locked element other than setting or clearing the flag, with the option `{ layout: true }` for the mind-map layout and for detaching lines; `store.test.ts` for each case.
- [ ] 2.3 Let undo and redo skip elements locked now unless the change is the lock itself, and drop steps that are skipped as a whole; `store.test.ts` with two people.
- [ ] 2.4 Pass `{ layout: true }` from `relayoutMap` and `removeWithLines`; `mindmapActions.test.ts` for a locked topic that follows its map but keeps its text.

## 3. Actions and keys

- [ ] 3.1 Add `lockSelection(store, on)` and `unlocked(selection)` to `actions.ts`; leave locked elements out of delete, nudge, align, distribute, order, colour, fill, opacity, line options, text size and typing; `actions.test.ts` for a locked-only and a mixed selection of each action, with no empty step recorded.
- [ ] 3.2 Drop the flag in `duplicateSelection`, `connectedCopy` and `connectedBlank`; tests.
- [ ] 3.3 Leave locked elements out of `selectAll`; add Ctrl/⌘ Shift L to `keys.ts` (nothing for viewers); tests.

## 4. On the board screen

- [ ] 4.1 In `Canvas.tsx`: a click selects a locked element, a drag starting on it starts the selection frame, the frame leaves locked elements out, no resize handles, no editing on double-click or Enter, the pen does not attach ink to a locked note, and the bin refuses locked elements; `BoardScreen.test.tsx`.
- [ ] 4.2 Lock badge in `ElementView.tsx` (button "Unlock" for editors, icon "Locked" for viewers, on selection and hover), "locked" in the spoken name, and no badge in `picture.ts` and the preview; component and picture tests.
- [ ] 4.3 "Lock"/"Unlock" in `SelectionBar.tsx` and `SelectionMenu.tsx` with the shortcut, and only the actions that still apply for a locked-only selection; tests.
- [ ] 4.4 End-to-end test in `frontend/e2e/`: lock an image, drag a frame across notes on it, try to delete it, unlock it with the badge, and undo; also a touch project run for the badge size (at least 44 px target).

## 5. Wrap up

- [ ] 5.1 Run the frontend unit tests, the e2e tests, `./mvnw verify` and `scripts/check-openspec-issues.sh`; update the help or shortcut list if the board screen has one.
