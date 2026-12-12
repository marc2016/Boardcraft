# Tasks

## 1. Paper and fold

- [x] 1.1 Add `foldSize(w, h)` (12 % of the shorter side, between 8 and 24) and `notePaper(x, y, w, h, fold)` (rounded rectangle with the bottom-right corner cut on the diagonal); verify with unit tests for the size bounds and that the path's bounds are the note's full rectangle
- [x] 1.2 Add `NOTE_BACK_COLORS` to `model.ts` (each note colour mixed with about 12 % of `#111827`); verify with a unit test that each back differs visibly from its front (contrast ≥ 1.2) and that `TEXT_COLOR` on each back keeps 4.5:1
- [x] 1.3 Draw `.note-shadow` and `.note-paper` as paths with the cut corner in `Box`, and add the `.note-fold` group (`.note-fold-shadow`, `.note-fold-back`) after the paper and before the text; verify in the running app on all six colours and on a very small, a very wide and a very tall note
- [x] 1.4 Clip `NoteInk` to the `notePaper` outline; verify with an end-to-end or component test that ink in the cut-away corner is hidden and ink over the flap shows

## 2. Lift of the corner

- [x] 2.1 In `index.css`, under `[data-type='note'][data-lifted]`, turn the flap up around its fold line (squeeze across the diagonal) and move and blur its shadow, with the note's lift timings (150 ms ease-out, settle 360 ms `--ease-spring`); verify by dragging a note in the running app
- [x] 2.2 Reset the flap and its shadow under `prefers-reduced-motion: reduce`; verify with an end-to-end test using `emulateMedia({ reducedMotion: 'reduce' })` that a dragged note's flap has no transform

## 3. Tests and checks

- [x] 3.1 Switch tests that read `x`, `y` or `height` of `.note-paper` (`e2e/motion.spec.ts`, `e2e/collaboration.spec.ts`, `e2e/board-screen.spec.ts`, unit tests) to bounding boxes; verify those specs pass
- [x] 3.2 Extend `e2e/motion.spec.ts`: a note shows the fold; while dragged the flap is transformed and its shadow blurred; after release both are flat; verify `npm run test:e2e -- motion` passes
- [x] 3.3 Add a one-finger drag case to a `*.touch.spec.ts` that checks the flap lifts during the drag and lies flat after; verify the touch projects pass
- [x] 3.4 Check that an exported picture shows the fold flat (extend `BoardPicture.test.tsx` to find the fold paths with the back colour and no lift); verify it passes
- [x] 3.5 Run `npm run lint`, `npm run typecheck`, `npm test` and the end-to-end suite in `frontend/` and verify they pass

## Workflow follow-up

- Open a pull request that says `Closes #112`; archive the change after review.
