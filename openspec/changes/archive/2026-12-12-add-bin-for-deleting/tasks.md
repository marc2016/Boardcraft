## 1. Motion

- [x] 1.1 Extend `exitAs` in `motion.ts` with an optional point to head towards, let a chosen exit apply to every element type, give each variant its duration, and turn a bin exit into `fade` under reduced motion; unit tests in `motion.test.ts` for a shape leaving towards a point, the timing per variant and the fade (#44)
- [x] 1.2 Draw leaving elements of every type in `Canvas.tsx` (`LeavingView`) inside a wrapper with `data-exit` and the distance to the bin as CSS properties; move the leaving branch out of `ElementView.tsx`; the existing note shrink keeps working (`motion.spec.ts` stays green)
- [x] 1.3 Add the keyframes `crumple`, `bin` and `fade` to `index.css`, with `fade` exempt from the reduced-motion rule

## 2. The bin

- [x] 2.1 Add `Bin.tsx`: hidden from screen readers, at least 44 px, bottom right, lifted above the toolbar where it overlaps, sliding in, lid opening and highlight when the pointer is over it, still under reduced motion
- [x] 2.2 Show the bin from `Canvas.tsx` while a move gesture of an editor has started, track whether the pointer is over it in `onPointerMove`, and on pointer up over it choose the exits, delete with `removeWithLines` inside the open step, commit and announce; store test that undo after delete-in-step restores the place before the move

## 3. Tests

- [x] 3.1 e2e in `motion.spec.ts`/`board-screen.spec.ts`: bin only while dragging, opens over it, note and shape deleted with a free arrow end and the announcement, letting go beside it moves, undo restores the place before the drag, redo deletes, viewers see no bin, reduced motion fades
- [x] 3.2 e2e in `board.touch.spec.ts`: drag a note into the bin with a finger on phone and tablet, and the bin covers no island in all four touch projects
- [x] 3.3 Run the frontend unit tests, lint, the e2e tests and `openspec validate add-bin-for-deleting --strict`
- [x] 3.4 Look at the crumple and the shrink into the bin in the built app (Playwright screenshots against the mocked server), with and without reduced motion

## Workflow follow-up

- Archive the change and open the pull request with `Closes #44`.
