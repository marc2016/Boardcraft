# Proposal

## Why

Arrows can already be attached to notes, shapes and text, but only loosely. An attached end meets the outline wherever the line towards the other end happens to cross it, so it moves around as the elements move. There is nothing on an element that shows where an arrow can start, and people have to switch to the arrow tool first. For flow charts and diagrams, the main use the canvas was built for, people expect fixed points on each element where arrows dock. They also expect arrows that can bend at right angles between them.

## What Changes

- **Docking points.** Every sticky note, shape and text gets four docking points, one at the middle of each side (top, right, bottom, left). They appear for editors when the pointer is over the element, and while the element is the only one selected. Touch screens show them while the element is selected.
- **Arrows from a docking point with the select tool.** An editor can drag from a docking point to make an arrow without choosing the arrow tool first. The arrow tool shows the docking points too.
- **Docking an end.** While an arrow is drawn, or an end of a selected arrow is dragged, the docking points of the element under the pointer are shown and the nearest one is marked. If the end is let go there, it docks at that point. It stays at the middle of that side when the element is moved or resized.
- **Connected copy.** If an arrow from a docking point is let go on the empty board, a new element of the same kind appears at its end. It has the same type, shape, colour, fill and size, but no text, and the arrow docks at its opposite side. Its text can be typed at once. A click or tap on a docking point does the same at a fixed distance beside the element. While dragging over the empty board, an outline shows where the copy will go.
- **Loose binding stays.** If the end is let go on the element away from a docking point, it is attached as before and meets the outline. An arrow drawn with the arrow tool from elsewhere on an element, or from the empty board, still ends free on the empty board.
- **Elbow arrows.** A line is either straight or elbow. An elbow line runs only horizontally and vertically, leaves a docked end at a right angle to its side and goes around the elements at its ends. The bar at the selection switches between the two. A new arrow takes the form that was chosen last on this device.
- **Stored with the element.** The line keeps the side it is docked to and its form. The server checks both and passes them on, like every other field of an element. Lines stored before this change are drawn as before: straight and loosely attached.

### Assumptions (settled by the author, not confirmed by the owner)

- **The markers lie just outside the element**, about 20 px of the screen beyond the middle of each side, and the arrow docks at the middle of the outline. The resize handles of a selected element sit on the outline at the same places, so the two cannot share one spot. The bar at the selection moves a little further away, so that it does not cover the top marker.
- **Elbow lines go around the two elements they connect, but not around anything else on the board.** Their bends are worked out automatically and cannot be moved by hand.
- **An elbow line with a loosely attached end** leaves that element from the middle of the side that faces the other end.
- **The copy from a click lies 80 board units beside the element**, centred on that side. If the place is taken, it moves on below (for left and right) or to the right (for top and bottom) until it is free. A copy from a drag lies exactly where the pointer is let go.
- **A text copy that is left empty** disappears together with its arrow and leaves nothing behind, like any empty text. Notes and shapes keep their empty text, as today.
- **The form for new arrows is remembered per device**, like the place of the toolbar. It starts as straight.

### Not part of this change

- Curved arrows, labels on arrows, bends that can be dragged by hand, routing around other elements.
- Docking points on freehand strokes and on lines.
- Moving other elements aside to make room for a copy.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: elements get docking points, arrows can be drawn from them with the select tool and dock to them, an arrow from a docking point places a connected copy on the empty board, lines get the elbow form, and the server checks the new fields of a line.
- `board-screen`: the bar at the selection offers the form of a line and keeps clear of the docking points.

## Impact

- **Web app**: `model.ts` (side of an end, form of a line), `geometry.ts` (docking points, where a docked end lies, elbow routes, bounds and hitting along a route), `Canvas.tsx` (showing, hitting and marking docking points, starting arrows from them with the select tool, docking on release, the outline and the placing of a connected copy), `ElementView.tsx` and `BoardPicture.tsx` (drawing a route instead of two points), `SelectionBar.tsx` and `actions.ts` (switching the form, the connected copy), `store.ts` (an empty text copy takes its arrow with it), and a small module that remembers the form on the device.
- **Server**: `ElementCheck` keeps `side` on an attached end and `route` on a line, and refuses unknown values. There is no migration, because elements are stored as JSON.
- **Tests**: unit tests for docking points and routes, component tests for the canvas, end-to-end tests for drawing and docking arrows and for connected copies, and server tests for the check.
- **Compatibility**: stored lines without the new fields keep their look. The web app and the server are delivered together, so no old client has to be served.
