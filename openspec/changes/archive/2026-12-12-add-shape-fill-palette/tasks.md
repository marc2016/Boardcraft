# Tasks

## 1. Server: colours and opacity of a shape

- [x] 1.1 `ElementCheck`: add `SHAPE_COLOURS` (white, grey, ink, red, orange, yellow, brown, lime, green, teal, cyan, blue, purple, magenta, pink) and check a shape's `color` against it. Lines, strokes and text keep `INK_COLOURS`. Check `fillOpacity` on a shape: store 20 when it is missing or null, accept a number equal to 20, 40, 60, 80 or 100 and store it as an integer, and refuse anything else. Verify with new cases in `ElementCheckTests`: a magenta shape is kept, a magenta line and a magenta text are refused, a missing opacity is stored as 20, 60 is kept as `60`, and 50, 0, 120, `"60"` and `true` are refused.
- [x] 1.2 Round trip through the live connection. Verify with a case in `WhiteboardTests` in which a magenta shape at 40 % is put and comes back from `init` with `color`, `fill` and `fillOpacity` unchanged after reconnecting. `./mvnw verify` passes.

## 2. Web app: palette, model and text colour

- [x] 2.1 A small contrast module next to the model: relative luminance, WCAG contrast ratio, a colour blended over white at an opacity, and the OKLab distance. Verify with unit tests against known values (black on white is 21:1, `#111827` on white about 17.7:1, white blended at 0 % stays white).
- [x] 2.2 `model.ts`: `ShapeColor`, `SHAPE_COLORS` with `stroke` and `fill` in the order of the palette and with the starting values from the design, `COLOR_NAMES` with the eight new names, `ShapeData.color: ShapeColor`, `ShapeData.fillOpacity?: FillOpacity` (`20 | 40 | 60 | 80 | 100`), `FILL_OPACITIES`, `fillOpacityOf(shape)` (20 when missing), and `colorsFor('shape')` returning the 15 names. Remove `tint` from `INK_COLORS`. Verify with a new `model.test.ts`: every background at every step gives the chosen text colour a contrast of at least 4.5:1, any two backgrounds at 100 % lie at least 0.08 apart in OKLab, the seven old names keep their `INK_COLORS` stroke, and `fillOpacityOf` gives 20 for a shape without the field. `npx tsc -b` passes.
- [x] 2.3 `shapeTextColor(shape)`: dark without fill, otherwise dark or white, whichever has the higher contrast with the background blended over white at its opacity. Verify with unit tests: black at 100 % gives white, black at 20 % gives dark, yellow at 100 % gives dark, and black without fill gives dark.
- [x] 2.4 `actions.ts`: a new shape is made with `fill: false, fillOpacity: 100`. Add `fillSelection(store, color)`, which sets `color` and `fill: true` on the selected shapes, `unfillSelection(store)`, and `setSelectionOpacity(store, percent)`, which needs an open step. Remove `toggleFill`. Update the shape helpers in `src/test/elements.ts` and `e2e/boardServer.ts` with `fillOpacity: 100`. Verify with `store.test.ts`: `fillSelection` on three shapes is one step and leaves selected non-shapes alone, "No fill" keeps `fillOpacity`, a colour after "No fill" gives back the same opacity, and the connected copy of a magenta shape at 40 % is magenta at 40 %.

## 3. Web app: drawing

- [x] 3.1 `ElementView` draws a filled shape with the `SHAPE_COLORS` background and `fillOpacity`, the outline with the `SHAPE_COLORS` stroke at full opacity, and the text in `shapeTextColor`. `TextEditor` uses `shapeTextColor` for a shape that is being edited. Verify with `BoardScreen.test.tsx`: a shape at 40 % has a fill with `fill-opacity` 0.4, a shape stored without `fillOpacity` is drawn at 0.2 with its old outline, the text of a black shape at 100 % and its editor are white, and an unfilled shape has `fill="none"`.

## 4. Web app: the palette in the bar at the selection

- [x] 4.1 Add `components/ui/popover.tsx`, `radio-group.tsx` and `slider.tsx`, wrapping the `radix-ui` primitives in the style of `switch.tsx` and `dropdown-menu.tsx`, with the same surface classes as the dropdown menu. Verify that `npm run lint` and `npx tsc -b` pass and that a small render test for the slider shows `role="slider"` with `aria-valuetext`.
- [x] 4.2 `ShapePalette`: a 4 × 4 radio group (No fill, White, Grey, Black / Red, Orange, Yellow, Brown / Lime, Green, Teal, Cyan / Blue, Purple, Magenta, Pink), with each field drawn with its background and outline and named. Fields are 32 px, and 44 px with a coarse pointer. Below it the "Opacity" slider (20–100, step 20, value shown in percent), disabled when no selected shape is filled and standing at the highest opacity of the selection. The slider opens a step on the first change and commits it on `onValueCommit`, when the popover closes and when the component unmounts. Verify with `BoardScreen.test.tsx`: the palette marks the colour of the selection, choosing "Orange" fills the shape and leaves the palette open, "No fill" marks itself and disables the slider, two shapes at 40 % and 80 % show 80 % and both go to 60 %, two arrow-key presses on the slider are two steps for "Undo", a drag from 100 % to 20 % is one step, and arrow keys on the slider or between fields do not move the selection.
- [x] 4.3 `SelectionBar`: when only shapes are selected, "Colour" opens the popover with `ShapePalette`; otherwise the dropdown stays as it is. Remove the "Filled" button. Escape closes the popover and gives the focus back to "Colour". Verify with `BoardScreen.test.tsx`: a shape and an arrow together get the seven colours in the dropdown, and "Red" there keeps the shape's fill and opacity; a single shape gets no "Filled" button; and the palette can be opened, used and closed with the keyboard alone. Update the existing tests that used "Filled" or `fill: true` without an opacity.

## 5. Tests in a real browser and documentation

- [x] 5.1 End-to-end tests in `frontend/e2e/board-screen.spec.ts`: select a rectangle over a sticky note, choose "Magenta" and set 40 % with the slider, check in pixels that the note shows through and that the text is readable, reload and find magenta at 40 %; then export the board as an image without errors. On the phone project, open the palette and check that it lies inside the window. Verify that `npx playwright test` passes.
- [x] 5.2 `e2e/contrast.spec.ts`: the dark shape under the islands is set to `fillOpacity: 100`, and a new case opens the palette over the board and checks that it is readable. Verify that `npx playwright test e2e/contrast.spec.ts` passes.
- [x] 5.3 Two browser contexts: a colour and an opacity that one person sets appear for the other. Verify with a case in `frontend/e2e/collaboration.spec.ts`.
- [x] 5.4 `README.md` and `website/index.html` mention shapes in 15 colours with backgrounds that can be seen through where they list what is on the canvas. Verify by reading both files.

## Workflow follow-up

- Archive the change once the owner has reviewed it, so that the delta specs move into `whiteboard-canvas` and `board-screen`.
