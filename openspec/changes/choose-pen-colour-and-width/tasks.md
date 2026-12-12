# Tasks

## 1. Stroke data and server check

- [x] 1.1 Add the optional `highlight` flag to `PenData` and the width presets (fine 2, medium 3, bold 6, highlighter 16) to `model.ts`; verify `npm run typecheck` (or the project's tsc run) passes
- [x] 1.2 Accept the optional `highlight` boolean in `ElementCheck.pen` (missing → false, non-boolean → refused, true passed on) and cover the three cases in `ElementCheckTests.java`; verify the backend tests pass
- [x] 1.3 Draw highlighter strokes see-through in `ElementView.tsx`, and verify with a test that a stroke with `highlight: true` renders with reduced stroke opacity and one without it does not

## 2. Remembered pen choice

- [x] 2.1 Add `penStyle.ts` (read and store colour and width under `boardcraft.board.pen`, falling back to black and medium) with a test like `lineRoute.test.ts` for stored, missing and broken values
- [x] 2.2 Add `penStyle` and `setPenStyle` to the store, loaded from and written to `penStyle.ts`; verify in `penStyle.test.ts` that the setter updates the store and the storage
- [x] 2.3 Make a new stroke in `Canvas.tsx` take the store's colour, width and highlighter flag; verify in `BoardScreen.test.tsx` that a stroke drawn after choosing red and bold has that colour and width, and one drawn without a choice is black with width 3

## 3. Pen flyout

- [x] 3.1 Make `onDrop` and `ghost` optional in `Choice`, so a choice without them only chooses; verify the existing note and shape flyout tests still pass
- [x] 3.2 Show the pen flyout with the seven colours and fine, medium, bold and highlighter while the pen tool is chosen, with the choices marked as pressed; verify in `BoardScreen.test.tsx` that it appears with the pen, disappears with another tool, and marks the chosen entries
- [x] 3.3 Check the flyout on all four toolbar edges and on a narrow window in the running app, and that a highlighter stroke over a shape's text keeps the text readable and survives the PNG export; covered by end-to-end tests in `e2e/board-screen.spec.ts`

## Workflow follow-up

- Open the pull request with `Closes #43`.
- Archive the change after review, before merging.
