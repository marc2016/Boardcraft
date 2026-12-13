# Place the toolbar freely

Issue: #266

## Why

The toolbar of a board can only be dragged to one of the four edges of the window,
where it snaps to the middle of that edge. Marc wants to put it anywhere: further to one
side along an edge, in a corner, or next to the part of the board he works on.

## What Changes

- The toolbar is dragged by its handle and stays where it is let go, anywhere inside the
  window, also away from the edges.
- Let go close to an edge, it docks flush to that edge, at the point along the edge where
  it was let go; close to the middle of an edge it snaps to the middle, today's place.
- Docking at the left or right edge turns it upright, at the top or bottom flat, as
  today. Let go away from every edge, it keeps the orientation it had, so a bar taken off
  a side edge stays upright.
- It does not come to lie on the other islands (board, people, undo and zoom, minimap,
  timer): let go on one, it is pushed just clear of it.
- Flyouts (notes, shapes, pen, emoji and icons) open on the side of the bar that faces
  the middle of the window.
- The place is remembered on the device, relative to the size of the window, so it stays
  inside after the window is resized or turned. The old setting (the edge) keeps working.
- A double-click on the handle, or Home on it, brings the bar back to the middle of the
  bottom edge. Shift with an arrow key moves it a little in that direction; an arrow key
  alone docks it at that edge, as today.
- Phones and other cramped windows keep the bar fixed at the bottom, as today.
- New texts (the handle's hint) in all eight languages.

## Capabilities

### New Capabilities

### Modified Capabilities

- `board-screen`: the toolbar can be placed anywhere, not only at the middle of an edge.

## Impact

- Frontend only: `toolbarEdge.ts` (stored place), `Toolbar.tsx`, `Flyout.tsx`,
  `GlyphPicker.tsx`, `BoardScreen.tsx`, `i18n/*.ts`, tests.
- No backend or database change.
