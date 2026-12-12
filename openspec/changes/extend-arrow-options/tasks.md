## 1. Model and geometry

- [ ] 1.1 Add `HeadKind`, `LineDash`, the form `curved`, the optional fields `startKind`, `endKind`, `dash`, the helpers `startKindOf`, `endKindOf`, `dashOf`, names for the bar, and `LINE_WIDTHS` (thin 2, medium 3, thick 6) in `model.ts` (#54)
- [ ] 1.2 Add the curved route to `linePath` in `geometry.ts`: cubic Bézier sampled into 32 points, directions from docked sides or the larger distance for free ends; unit tests for docked, loose and free ends and for the tangent at the end
- [ ] 1.3 Add `headShape(kind, from, tip, width)` with the shape to draw and how far the stroke stops short; unit tests per kind

## 2. Drawing

- [ ] 2.1 Draw the head kinds, dashes and dots in `ElementView.tsx`; heads always solid
- [ ] 2.2 Check that `BoardPicture` (overview picture and export) shows them, with a test

## 3. Choosing

- [ ] 3.1 Turn `lineRoute.ts` into `lineStyle.ts` (record under `boardcraft.board.line`, checked fields, fallback to the old route key) with tests; `store.lineStyle` replaces `store.lineRoute`
- [ ] 3.2 Make `newLine()` take the line style, for the arrow tool, arrows from a docking point and connected copies
- [ ] 3.3 Replace `toggleArrowhead` with `setHead(store, end, kind | 'none')`, add `setDash` and `setLineWidth`, extend `setRoute`; each one step and stored for the next line
- [ ] 3.4 Replace "Arrowhead" and the two form buttons in `SelectionBar.tsx` with the "Start" and "End" menus and the "Line" popover (style, width, form), with drawn previews and mixed-selection state
- [ ] 3.5 Update `BoardScreen.test.tsx` and the e2e tests that use "Arrowhead", "Straight" and "Elbow"; add tests for both heads, a kind, dashed, thick, curved, undo, and remembered choices

## 4. Server

- [ ] 4.1 Keep and check `startKind`, `endKind`, `dash` and the form `curved` in `ElementCheck.line`, with defaults for missing fields
- [ ] 4.2 Tests in `ElementCheckTests` (unknown kind, unknown style, defaults) and `WhiteboardTests` (styled curved line survives closing)

## 5. Wrap-up

- [ ] 5.1 Run frontend unit and e2e tests, backend tests and `openspec validate extend-arrow-options --strict`
- [ ] 5.2 Look at a board with every kind, style, width and form, and at its export, in the running app
