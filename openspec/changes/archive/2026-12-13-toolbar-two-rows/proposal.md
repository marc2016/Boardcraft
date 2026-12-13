# Toolbar in two rows or two columns

Issue: #209

## Why

The toolbar of a board has grown to seventeen buttons and more are coming (tables).
Lying along an edge, it takes a long stretch of the window. Marc wants to fold it in
half: two rows at the top or bottom edge, two columns at the left or right edge,
switched by a small button.

## What Changes

- A toggle button at the end of the toolbar, "Two rows" at the top or bottom edge and
  "Two columns" at a side, puts the buttons into two rows or columns and back.
- The buttons go in pairs across the bar: the first two side by side (or one above the
  other), then the next two, so the order the person chose still reads from start to end.
- The handle for moving the toolbar and the toggle span both rows or columns.
- The choice is remembered on the device, like the edge the toolbar lies at.
- Where there is little room (phones), the toolbar keeps the toggle as well; in two
  rows it holds twice as many buttons before the rest go into "More tools".
- Viewers keep their short bar in one row, without the toggle.
- New texts in all eight languages.

## Capabilities

### New Capabilities

### Modified Capabilities

- `toolbar-customization`: the toolbar can be folded into two rows or columns.

## Impact

- Frontend only: `Toolbar.tsx`, `toolbarEdge.ts` (stored choice), `i18n/*.ts`, tests.
- No backend or database change.
