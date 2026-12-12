# Proposal

Issue: #47

## Why

Elements on a board land wherever the pointer lets go of them. Lining up a row of sticky notes or the boxes of a flow chart takes a steady hand and a lot of zooming, and it is never quite exact. The board already shows a grid that nothing uses. People also expect elements to catch on the edges of their neighbours and to be lined up or spaced evenly with one command.

## What Changes

- **Snapping to the grid.** While the board shows the grid, an element that is moved, resized, drawn or placed snaps to the fine lines of the grid, every 24 board units.
- **Snapping to other elements.** While an element is moved, resized or drawn, its edges and its centre catch on the extended edges and centres of the other elements nearby. A subtle guide line shows what it is lined up with, and goes away when the pointer lets go.
- **A snapping button at the top.** The board island at the top left gets a magnet button for editors. It opens two switches: "Snap to grid" and "Snap to elements". Each person decides for themselves, the device remembers the choice, and both are on at first. Holding Alt (⌥) while dragging leaves both out for that drag.
- **A context menu for the selection.** A right click on an element, a long press on a touch screen, or the context-menu key opens a menu with duplicate, bring to front, send to back and delete. When several elements are selected, it can also align them left, to their horizontal centres, right, top, to their vertical centres or bottom. From three elements on, it can distribute them evenly along the x axis or the y axis.

### Assumptions (settled by the author, not confirmed by the owner)

- **Snapping to elements wins over the grid.** Within 8 pixels of the screen, an edge or centre of another element is preferred on that axis. Otherwise the element sits on the grid.
- **No grid, no grid snapping.** On a board with the plain background, "Snap to grid" has no effect and says so. Snapping to elements still works.
- **The grid snaps the top left corner** of what is moved or placed, and the dragged edge of what is resized. The fine grid of 24 units is used at every zoom, including where only the strong lines are drawn.
- **Only elements in the window count** as neighbours to snap to. Lines and arrows are not neighbours, but notes, shapes, text and pen strokes are.
- **Not snapped**: pen strokes while they are drawn, the ends of lines and arrows, connected copies, moving with the arrow keys, and the result of aligning or distributing.
- **The context menu belongs to the selection.** A right click on an element that is not selected selects it alone first. A right click on the empty board clears the selection and opens no menu. Viewers get no menu.
- **Aligning uses the box around the selection.** Align left moves every element to the leftmost edge of the selection, and the others work the same way. Distributing keeps the first and the last element in place and makes the gaps between neighbours equal. A line attached to an element at either end takes no part, because it follows what it is attached to.
- **Guide lines are only shown to the person who is dragging.** The others see the element arrive where it snapped.

### Not part of this change

- Guides that show equal spacing while dragging, and snapping to the size of other elements.
- A grid size that can be chosen, and snapping to the strong lines.
- Keys for aligning and distributing, and offering them in the bar at the selection.
- A context menu on the empty board, with paste or select all.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: elements snap to the grid and to the edges and centres of other elements, with guide lines, and can be left unsnapped with Alt; several selected elements can be aligned and distributed.
- `board-screen`: the board island offers the snapping button with its two switches, remembered on the device, and a context menu for the selection opens with a right click, a long press or the keyboard.

## Impact

- **Web app**: a new pure module for snapping (targets, the nearest match per axis, the grid, guide lines) with its own unit tests; `Canvas.tsx` (snapping while moving, resizing and drawing shapes, Alt, the guide lines, right click and long press opening the menu); `actions.ts` (placing notes, shapes and text on the grid, aligning and distributing as one step each); `store.ts` (the two switches and the guide lines being shown); a small module that remembers the switches on the device, like `lineRoute.ts`; `BoardIsland.tsx` (the magnet button and its menu); a new `SelectionMenu.tsx` for the context menu; `keys.ts` (the context-menu key and Shift+F10).
- **Server**: none. Snapping and aligning only change where elements are, which the server already stores.
- **Tests**: unit tests for snapping, aligning and distributing; component tests for the canvas, the board island and the context menu; end-to-end tests for dragging with guide lines and for aligning with the context menu.
- **Compatibility**: elements already on boards stay where they are until they are moved.
