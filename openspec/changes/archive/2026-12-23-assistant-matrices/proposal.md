# Proposal

Issue: #398

## Why

2×2 matrices (#387) sort sticky notes by where they lie. The assistant reads them, with the notes per quadrant, but cannot place one: `create_elements` has no `matrix` kind, and "make an effort/value matrix of these ideas" ends with shapes that imitate one, or with nothing.

## What Changes

- `create_elements` takes `type: matrix` with `xAxis`, `yAxis`, up to four `quadrants` titles (top-left, top-right, bottom-left, bottom-right), `color`, `quadrantColors` and `hideCounts`. A new matrix has the size of a new matrix in the app for the server's note size.
- `update_elements` changes the same fields of a matrix; quadrants that are not given keep their title and colour.
- A new tool `sort_into_matrix {matrix, notes: [{id | text, color, quadrant}]}` puts existing and new sticky notes into quadrants. A note already in its quadrant stays where it lies; the others go into the free places of their quadrant, in rows below its title, in the given order. Where they do not fit, the matrix grows by a column or a row of notes at a time, and what lies in it keeps its place relative to the quadrants, as when a person resizes it. A locked matrix does not grow; the call then fails and says so.
- The assistant's instructions name matrices; the panel shows "Sorted 3 sticky notes into the matrix" in all eight languages.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `board-assistant`: building 2×2 matrices and sorting notes into them.
- `mcp-server`: the matrix kind and `sort_into_matrix`.

## Impact

- Backend: new `MatrixTools` (spec of a new matrix, sorting, growing as `matrix.ts` keeps contents in place), entries in `ElementSpecs` and `BoardToolCatalog`, a line in the assistant's instructions. The board checks the matrix like any other (`ElementCheck.matrix`).
- Frontend: one step text in eight languages.
- No migration.
