# Design: place the toolbar freely

## Today

`toolbarEdge.ts` keeps one of four edges (`boardcraft.board.toolbar-edge`). `Toolbar.tsx`
places the bar with fixed classes per edge (`PLACE`), turns it upright at a side, and
opens flyouts away from the edge. Dragging the handle moves the bar by a transform and,
on release, docks it at the edge nearest to the pointer. `BoardScreen.tsx` uses the edge
to lay out the other islands (undo and zoom at the top or bottom, the timer row).

## Decisions

### The place is the edge plus a spot

The edge stays: it decides the orientation and is what the rest of the screen already
reads. A second, optional value is added, the **spot**: the centre of the bar as
fractions of the window (`{ x, y }` in 0..1), and whether the bar is **docked** at its
edge. It is stored in `boardcraft.board.toolbar-spot`; without it the bar lies at the
middle of its edge, exactly as today, so the old setting needs no migration.

- No spot: `PLACE[edge]` as today.
- Docked: the margin from the edge as today (`bottom-3`, `top-[4.25rem]`, `left-3`,
  `right-3`); along the edge the spot's fraction, in pixels.
- Floating: both coordinates from the spot, in pixels.

Fractions rather than pixels keep the bar at the same relative place when the window
is resized or a tablet is turned. When placed, the bar is measured and its box is kept
inside the window (12 px margin) on every render and resize, so it never leaves it.

### Letting go

On release, the bar's box where it was dropped is looked at:

1. If its long side is within 48 px of an edge along it, it docks at that edge (the
   nearest if several). It turns and docks at an edge across it when the pointer is
   let go within 96 px of that edge, or the bar is pushed against it. Its centre along the edge becomes the spot; if that is
   within 48 px of the middle of the edge, the spot is dropped and the bar lies at the
   middle, as today.
2. Otherwise it floats, keeps its edge and therefore its orientation, and the spot is
   its centre.
3. A floating bar is then pushed clear of any other island (`[data-island]`) it
   overlaps, along the shorter way out, and kept inside the window.

A manual switch for the orientation, as suggested in the issue, is left out: a bar
upright at a side stays upright when dragged into the window, which gives the same
choice without another button. It can be added later if missed.

Pushing clear happens on release only. The islands move when the bar changes
(undo and zoom go to the top when the bar takes the bottom), so doing it on every
render could make them chase each other.

### Flyouts face the room

`Flyout` and `GlyphPicker` take a `side` instead of the edge: the side of the bar that
faces the middle of the window. For a flat bar that is above it in the lower half and
below it in the upper half; for an upright bar right of it in the left half and left of
it in the right half. Docked bars get today's side.

### Keyboard

Arrow keys on the handle dock the bar at the middle of that edge, as today. Shift with
an arrow moves it by 64 px in that direction, letting go there by the same rules. Home
and a double-click bring it back to the start (bottom, middle, no spot).

### Other islands

`BoardScreen` keeps reading only the edge. A floating bar keeps its edge, so the layout
of the other islands stays as it was for that edge; the bar itself keeps clear of them.
Phones and cramped windows ignore the stored place and keep the bar at the bottom.

## Risks

- A floating bar can cover part of the board the person wants to see: they placed it
  there themselves, and it can be dragged away or reset with a double-click.
- Elements that measure the toolbar (the bin) already measure every island, so they
  follow the new place without change.
