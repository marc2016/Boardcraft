# Design

## One frame for both panels

`useFloatingPanel(kind, ref)` holds the box a person gave a panel, or null while it sits
at its edge. With a box the panel is placed `position: fixed` with inline left, top,
width and height, which win over its edge classes; without one nothing changes. The
first drag starts from where the panel is drawn (`getBoundingClientRect`).
`PanelGrip` (move grip and the "back to the edge" button) and `PanelResizer` (edges,
corners and the corner grip) render nothing below `md`, where the hook returns no style.

## Geometry

Pure functions in `panelBox.ts`: `fitted` keeps a box between the least size
(280 by 320) and the window minus a margin of 12, and inside the window; `resized` drags
the named edges and keeps the opposite ones. Both are unit-tested.

## Keeping it

`localStorage` key `boardcraft.panel.<kind>` holds the fitted box; removed by "back to the
edge". A window resize refits and stores the box, so a reload shows what was seen.

## Accessibility

The grip and the corner grip are buttons with names from the messages; arrow keys move
and resize them. The edges are for pointers only (`aria-hidden`). Pointer capture makes
drags work with mouse, touch and pen; `touch-none` keeps a finger from scrolling.
