# Tasks

## 1. Model and server

- [x] 1.1 Add the optional `note?: string` to `PenData` in `frontend/src/whiteboard/model.ts`, with a comment that it names the note the stroke belongs to and that strokes from before have none; verify `npm run typecheck` (or `tsc -b`) in `frontend` passes
- [x] 1.2 Keep `note` in `ElementCheck.pen`: missing or null gives a free stroke, an id is stored as a string, anything else is refused with `invalid_element`; verify new cases in the backend whiteboard tests (stroke with a note survives reopening, invalid note refused while other elements stay, stroke without a note stored free) pass with `./mvnw test`
- [x] 1.3 Add a backend test that duplicating a board and making a board from a template keep a stroke's `note` pointing at the copied note; verify it passes with `./mvnw test`

## 2. Rules for ink on notes

- [x] 2.1 Create `frontend/src/whiteboard/ink.ts` with `noteOf`, `inkOf`, `owningNote` (more than half of the points inside, start point on the note or its ink when given, topmost note wins) and `withInk`; verify `ink.test.ts` covers writing inside a note, running off it, starting beside it, a shape over the note, two overlapping notes, a missing note and strokes from before
- [x] 2.2 Add `setCarrying(store, next)`, which moves a note's ink by the shift of the note's middle, unscaled (for moving and for resizing as part of several elements), and `withoutCarried` for strokes moved along with their note; verify `ink.test.ts` tests for both modes and that a single-note resize leaves strokes untouched
- [x] 2.3 Add `drawOrder(elements, scene)`: free elements in `inOrder` order, each stroke of an existing note right after the note in its own `z` order; verify `ink.test.ts` tests for a note brought to the front over its ink, a shape in front of the note and a stroke whose note is gone

## 3. Drawing a stroke onto a note

- [x] 3.1 In the pen gesture in `Canvas.tsx`, set `note` from `owningNote` with the start point before `commit`; verify `BoardScreen.test.tsx` tests that writing on a note sends one stroke with the note, and a stroke beside or mostly off the note is free
- [x] 3.2 Make highlighter strokes follow the same rule; verify a `BoardScreen.test.tsx` test with the highlighter on a note

## 4. Moving, resizing, duplicating, deleting

- [x] 4.1 Use `setCarrying` (and `withoutCarried`) in the move gesture in `Canvas.tsx` and in `nudgeSelection`, `alignSelection` and `distributeSelection` in `actions.ts`; verify tests per mover in `actions.test.ts` and `BoardScreen.test.tsx` that the ink keeps its place on the note, is moved once when strokes are selected as well, and that one undo puts note and ink back together
- [x] 4.2 In the resize gesture, leave the ink untouched when the note is resized alone, and carry it by the note's middle, unscaled, when the note is one of several resized elements; verify `BoardScreen.test.tsx` tests for dragging the right and the left edge of a note and for resizing a note together with a shape
- [x] 4.3 Widen `duplicateSelection` with `withInk` and map the copied strokes' `note` to the copy's id; verify an `actions.test.ts` test that the copy's ink belongs to the copy and moving the copy leaves the original's ink in place
- [x] 4.4 Widen `deleteSelection` with `withInk`; verify an `actions.test.ts` test that deleting a note deletes its ink in one step, and that one undo brings both back with the reference intact
- [x] 4.5 After a move, nudge, align or distribute that moved strokes without their note, set or remove each stroke's `note` by `owningNote`; verify `BoardScreen.test.tsx` tests for dragging a stroke off its note and a free stroke onto a note

## 5. Drawing order and clipping

- [x] 5.1 Use `drawOrder` in `Canvas.tsx` and `BoardPicture.tsx` and draw each note's ink in a group clipped to the note's rounded rectangle, with the displayed (gliding) note in the canvas and leaving strokes unclipped; verify `BoardScreen.test.tsx` checks the ink is drawn right after its note inside a clip group, and `BoardPicture.test.tsx` checks the same for the picture
- [x] 5.2 Let the lift of a dragged note apply to its ink as well; verify a `BoardScreen.test.tsx` test that the ink group carries the lifted state during a drag
- [x] 5.3 Add an e2e scenario in `frontend/e2e/board-screen.spec.ts`: write on a note, narrow the note so the ink is cut off, widen it again, then drag the note and check the ink moved; verify it passes with `npm run test:e2e` on `chromium`

## 6. Hit testing and selection

- [ ] 6.1 Wrap `elementAt` in the canvas so that a note's ink is hit only inside the note and resolves to the note, unless the note is selected alone; then a click without a drag selects the stroke and a drag still moves the note; verify `BoardScreen.test.tsx` tests for grabbing a note by its ink, selecting one stroke with a second click, and a click on hidden ink selecting nothing
- [ ] 6.2 Leave a note's ink out of the marquee selection and out of keyboard focus, and describe a note with ink as a note "with drawing" in `reading.ts`; verify tests in `reading.test.ts` and `BoardScreen.test.tsx`

## 7. Live and integration checks

- [ ] 7.1 Add a `sync.test.ts` or e2e `collaboration.spec.ts` check that another person sees a note's ink move, be duplicated and be deleted with the note, and that a stroke whose note was deleted meanwhile shows as a free stroke; verify it passes
- [ ] 7.2 Mention in the README, next to the pen, that writing on a sticky note stays on the note; verify the sentence is there
- [ ] 7.3 Run `scripts/check-openspec-issues.sh`, the frontend unit tests, lint and type check, and the backend tests; verify all pass

## Workflow follow-up

- Suggest a new issue for scaling a sticky note together with its ink, which this change leaves out.
- Archive the change and open the pull request with `Closes #88`.
