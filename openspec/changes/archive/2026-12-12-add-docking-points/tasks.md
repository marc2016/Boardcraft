# Tasks

## 1. Server: the new fields of a line

- [x] 1.1 `ElementCheck`: check `side` on an end (`top`, `right`, `bottom`, `left`; anything else is refused; kept only with `element`) and `route` on a line (`straight`, `elbow`; anything else is refused; `straight` is stored when it is missing). Verify with new cases in `ElementCheckTests`: a docked end is kept, an unknown side is refused, a side on a free end is dropped, an unknown route is refused, and a missing route is stored as `straight`.
- [x] 1.2 Round trip through the live connection. Verify with a case in `WhiteboardTests` in which a docked elbow line is put and comes back from `init` after reconnecting with `side` and `route` unchanged. `./mvnw verify` passes.

## 2. Web app: model and geometry

- [x] 2.1 `model.ts`: `Side`, `LineEnd.side`, `LineData.route` (`straight` when missing). `newLine` takes the route. Duplicating keeps `side`. Verify with `store.test.ts`: duplicating a docked line between copied elements docks the copy at the same sides, and deleting a docked element leaves a free end without `side`.
- [x] 2.2 `geometry.ts`: `dockPoint(element, side)`, the aim of a docked end, and the loose end of an elbow line on the side that faces the other end. Verify with `geometry.test.ts`: the dock points of a rectangle, an ellipse, a diamond and a text (height from its layout), a docked end after moving and resizing, and a loose straight end aiming at a docked one.
- [x] 2.3 The elbow route as a pure function (stubs, candidates, rejection, choice, merging) following the design. Verify with `geometry.test.ts` for fixed layouts: facing sides, sides at right angles, the same side, the other end behind its own element (the route goes around), a free end, and overlapping elements (fallback). Every segment is horizontal or vertical, and no segment crosses the grown bounds of either element except in the overlapping case.
- [x] 2.4 `linePath` as the one source of where a line runs. `lineEnds`, `boundsOf`, `hits`, `resized`, `withEndsWhereDrawn` and `detachedFrom` work through it. Verify with `geometry.test.ts`: the bounds and the hitting of an elbow line cover every segment and not the empty corner between them, and stored lines without the new fields give the same points as before.

## 3. Web app: drawing lines

- [x] 3.1 `ElementView` draws a line from its path string as `<path>`, with insets and arrowheads along the first and the last segment. `Canvas` and `BoardPicture` pass the path. Verify that `npm test` passes and that the existing end-to-end tests that locate an arrow's `<line>` are changed to the `<path>` and pass.
- [x] 3.2 `lineRoute.ts` keeps the form for new lines on the device (`boardcraft.board.line-route`, `straight` without storage). The store holds it. Verify with unit tests like the ones for `toolbarEdge.ts`.
- [x] 3.3 `SelectionBar` gets "Straight" and "Elbow" with `aria-pressed`, the action `setRoute` makes one step and remembers the form, and the gap grows to 36 px while the markers of the selection are shown. Verify with `BoardScreen.test.tsx`: switching two selected lines to elbow, "Undo" restoring both, the next new arrow being elbow, and the buttons having names and being reachable with Tab.

## 4. Web app: docking points on the canvas

- [x] 4.1 Hover state and markers. Editors with the select or the arrow tool and a mouse or a pen get `hovered`, which is kept within the marker zone and cleared when a gesture starts. Markers are shown for `hovered` and for a single selected note, shape or text, and never for viewers, for several selected elements, or while a gesture runs. Verify with `BoardScreen.test.tsx` covering these cases, and that markers and resize handles of a selected shape do not overlap.
- [x] 4.2 Starting arrows from a marker. In `startSelecting`, the markers come after the end and resize handles and before the elements. With the arrow tool they come before the element under the pointer. A press starts the `arrow` gesture with a docked start and remembers that it started at a marker. Verify with `BoardScreen.test.tsx`: an arrow drawn from the right marker onto another element with the select tool starts at the middle of the right side, is selected afterwards, and the select tool stays chosen.
- [x] 4.3 Docking while an end is placed. `endAt` finds markers and side middles within 16 px, docks there and attaches loosely elsewhere on the element. `targetSide` marks the marker. The same holds when the end of a selected line is dragged. Verify with `BoardScreen.test.tsx`: docking on a marker just outside the element, attaching loosely in the middle of the element, staying free on the empty board for an arrow that did not start at a marker, and re-attaching an end onto another element's marker.
- [x] 4.4 Connected copy as an action. `blankCopy` makes the copy. `connectedCopy` places it with the middle of its opposite side at P. After a click it moves on while the place is taken (at most 20 times), and the copy, the line and the editing are one step. `startEditing` takes companions, which `stopEditing` removes together with an empty text. Verify with `store.test.ts`: the copy of a note, a shape and a text has the same data without text, the position is right for each of the four sides, a second copy from the same side lies below or beside the first, one "Undo" removes copy and line, and an empty text copy leaves neither elements nor history behind.
- [x] 4.5 Connected copy on the canvas. Letting go on the empty board after a drag from a marker places the copy at the pointer and keeps the line's id. A click or tap on a marker places it beside the element. `ghost` shows the outline while the end is over the empty board. After the arrow tool, the select tool is chosen again. Verify with `BoardScreen.test.tsx`: drag to the empty board (copy at the pointer, docked, text editable at once), the outline appearing over the empty board and going away over an element, a click on the bottom marker placing a copy below, and a tap on a touch screen doing the same.

## 5. Tests in a real browser and documentation

- [x] 5.1 End-to-end tests in `frontend/e2e/board-screen.spec.ts`: hover a shape and drag from its marker to another shape's marker, move the second shape and check that the arrow still meets the middle of the docked side, switch the arrow to elbow and check that it runs in horizontal and vertical segments, reload and find the same. Drag from a marker to the empty board and type into the copy. Click a marker twice and find two copies that do not overlap. Also check that a docked elbow arrow appears in the exported PNG without errors. Verify that `npx playwright test` passes.
- [x] 5.2 Two browser contexts: an arrow that one person docks and switches to elbow appears docked and elbow for the other. Verify with a case in `frontend/e2e/collaboration.spec.ts`.
- [x] 5.3 The README and the website mention arrows that dock to the sides of elements and can bend at right angles, and the next element added from a docking point with one click, where they list the canvas's features. Verify by reading `README.md` and `website/index.html`.

## Workflow follow-up

- Archive the change once the owner has reviewed it, so that the delta specs move into `whiteboard-canvas` and `board-screen`.
