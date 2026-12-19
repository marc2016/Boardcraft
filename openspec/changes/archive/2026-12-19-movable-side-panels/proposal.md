# Proposal

Issue: #357

## Why

The assistant panel (#143) and the board chat (#241) slide in at the same fixed place at
the right edge of a board, 20 rem wide and at most 36 rem high. People want to move them
out of the way and make them larger, to read a long answer or to see the board behind.

## What Changes

- Both panels get a grip in their header: dragging it, or the header, moves the panel
  anywhere in the window; arrow keys on the grip move it by 16 (64 with Shift).
- Their edges and corners can be dragged to resize them, between 280 by 320 and the
  window; a grip in the lower right corner also resizes with the arrow keys.
- A button in the header, or a double click on it, puts a moved panel back at its edge.
- Where a panel is and its size are kept per person and kind of panel in the browser, not
  per board, and fitted into the window when it gets smaller.
- On narrow screens (below `md`) the panels cover the screen as before; moving and
  resizing are not offered there.
- New texts in all eight languages.

## Capabilities

### Modified Capabilities

- `board-screen`: side panels can be moved and resized.

## Impact

Frontend: new `panelBox.ts`, `useFloatingPanel.ts`, `PanelControls.tsx`; `ChatPanel.tsx`
and `AssistantPanel.tsx` use them; `floatingPanel` messages in all eight languages. The
comments panel keeps its place. No server change.
