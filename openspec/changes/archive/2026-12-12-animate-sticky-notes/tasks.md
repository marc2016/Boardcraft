# Tasks

## 1. Where a change came from

- [x] 1.1 Add `onChange` to `BoardStore` reporting `{ before, after, cause }` for gestures, undo and redo, remote changes and deletions, and `load` for `reset`; verify with new cases in `store.test.ts` for each cause
- [x] 1.2 Make sure the existing listeners and `revision` behave as before; verify `store.test.ts` and `sync.test.ts` pass unchanged

## 2. Motion layer

- [x] 2.1 Create `whiteboard/motion.ts` with tracks for `enter`, `exit` and `glide`, one `requestAnimationFrame` loop and an injectable clock; verify with `motion.test.ts` that a glide eases from start to target in 220 ms and ends exactly at the stored geometry
- [x] 2.2 Continue a glide from the displayed geometry when a new target arrives, and skip glides for strokes or lines whose number of points changed; verify with unit tests for a stream of 50 ms moves (no backwards step) and for a changed stroke
- [x] 2.3 Skip tracks for `gesture` and `load`, for elements outside the view, for changes touching more than 150 elements, and under reduced motion; verify each with a unit test
- [x] 2.4 Keep removed notes as ghosts with an exit variant (default `shrink`), dropped on animation end, by a timeout, or on `reset`; verify with unit tests, and document the variant hook in a comment for #44

## 3. Drawing

- [x] 3.1 Draw displayed elements in `Canvas.tsx` and build a displayed scene for `linePath`, while hit testing, selection, sync and `picture.ts` keep reading the store; verify in an end-to-end test that an arrow attached to a gliding note follows it on every frame (the export reads the store and is unchanged)
- [x] 3.2 Wrap notes in `ElementView` in a group with `data-motion` for enter and exit, add the `note-enter` and `note-exit` keyframes to `index.css`, and give ghosts `pointer-events: none`; verify by placing and deleting a note in the running app
- [x] 3.3 Add `data-lifted` for notes in a running move gesture with the stronger shadow, tilt and the spring settle; verify in an end-to-end test that the attribute and the tilt are present only while dragging
- [x] 3.4 Add the `fill` and `stroke` transitions for colour changes; verify by changing a note's colour in the running app
- [x] 3.5 Turn all board motion off under `prefers-reduced-motion: reduce` in `index.css`; verify with an end-to-end test using `emulateMedia({ reducedMotion: 'reduce' })` that a placed note has no running animation and a dragged note has no tilt

## 4. End-to-end checks

- [x] 4.1 Extend `e2e/motion.spec.ts`: a placed note animates in, a deleted note animates out and is not hit while leaving, a dragged note is lifted and flat after release; verify `npm run test:e2e -- motion` passes
- [x] 4.2 Add a two-person case in `e2e/collaboration.spec.ts` where one moves a note and the other sees intermediate positions before it settles at the target; review existing collaboration tests for position checks right after remote changes and verify the whole suite passes
- [x] 4.3 Run `npm run lint`, `npm run typecheck` and `npm test` in `frontend/` and verify they pass

## Workflow follow-up

- Open a pull request that says `Closes #40`; archive the change after review.
- Tell #44 that the exit variant hook is available.
