# Move the board by dragging with the right mouse button

Issue: #306

## Why

Many people move the view of a whiteboard by dragging with the right mouse button, as in
Miro and Figma. In Boardcraft that only works with the middle button, the space bar or
the hand tool; a right press only opens the context menu.

## What Changes

- Dragging with the right mouse button moves the view, with every tool.
- A right click that does not move opens the context menu as before, at the place where
  the button is let go. The browser's own menu does not show.
- While the board is dragged this way the pointer shows a grabbing hand.
- Ctrl-click on a Mac, the context-menu key and Shift+F10 stay as they are.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `whiteboard-canvas`: moving the view also by dragging with the right mouse button.

## Impact

- `frontend/src/whiteboard/Canvas.tsx`: pointer and context-menu handling.
- New e2e test in `frontend/e2e/`.
