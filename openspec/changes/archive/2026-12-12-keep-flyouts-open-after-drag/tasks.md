# Tasks

## 1. Keeping the tool after a drag

- [x] 1.1 Give `placeNote`, `placeShape`, `placeIcon`, `placeEmoji` (and `placeGlyph`) in `actions.ts` an optional argument that keeps the tool and does not select the new element (clearing the selection instead); verify with unit tests in `store.test.ts` that the default still selects and switches to select, and the option does neither.
- [x] 1.2 Pass the option from the drop handlers in `Toolbar.tsx` (sticky note, shape), `emojiSource.tsx` and `iconSource.tsx`; leave the canvas click unchanged; verify with `npm run test` and `npm run lint` in `frontend/`.

## 2. Tests of the behaviour

- [x] 2.1 e2e in `board-screen.spec.ts`: drag three colours out of the sticky-note flyout one after another; three notes are placed, the flyout stays visible, "Sticky note" stays chosen, and pressing the tool again, another tool or Escape closes it.
- [x] 2.2 e2e in `board-screen.spec.ts`: a shape dragged out leaves the shape flyout open; a click on the board still places one shape and switches back to select.
- [x] 2.3 e2e in `emoji.spec.ts` and `icons.spec.ts`: after dragging an emoji / an icon onto the board the picker stays open with its search text and tab unchanged; adjust the existing tests that expect it to close.
- [x] 2.4 Keep a finger drag from starting a fling in `useDragOut`, so the first tap after it counts. Touch e2e in `board.touch.spec.ts`: two notes dragged out with a finger, flyout stays open, tapping the tool closes it; run on the phone and tablet projects.

## 3. Wrap-up

- [x] 3.1 Run the frontend unit tests, lint, type check and the e2e suite for the touched spec files; all pass.

## Workflow follow-up

- Archive the change and open the pull request with `Closes #107`.
