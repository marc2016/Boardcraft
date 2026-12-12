# Design

## Decisions

- **Plain SVG, not a picture of the board.** Each element is drawn as its bounding box (`boundsOf`), which is cheap for thousands of elements and readable at that size. Notes get their note colour, other elements `currentColor` at low opacity. The frame of the view is the window (`innerWidth × innerHeight`) turned into board units with `store.toBoard`.
- **Extent:** `union(all bounds, view)` grown by 5 %, fitted into the 192 × 128 panel keeping its aspect (`minimapScale` in `minimap.ts`, unit tested). An empty board shows only the view.
- **Moving the view:** `pointerdown` captures the pointer; the point under it is turned back into board units and the view is set so that its middle lies there (`centreViewAt`). The zoom is not changed.
- **Accessibility:** the panel is a `group` named "Minimap" with a short description; the SVG is hidden from screen readers, because the board's own list of content and "Show everything" serve them better. The toggle is a pressed button.
- **Place:** above the island "History and zoom" when it lies at the bottom, below it when it lies at the top.
- **Setting on the device,** like snapping (`readSnapping`-style read/store), default off.

## Risks

- Very large boards redraw many rectangles on every pan; React keys keep that to attribute changes. If it gets slow, the element layer can be memoised on the elements' version.
