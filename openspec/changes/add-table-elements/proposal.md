# Proposal

Issue: #188

## Why

Workshops sort sticky notes all the time: into the columns of a retro or a Kanban board, or into the cells of a priority matrix. Today people draw lines or shapes and push the notes into place by hand; the notes do not stay in order, nothing keeps the columns apart, and moving the whole arrangement means selecting every note. A table element that holds the notes in its cells makes sorting one drop, and the arrangement moves and grows as one.

## What Changes

- **New element "Table".** A new tool in the toolbar (key `G`) places a table. A new table has two columns and no rows: a Kanban-like board, where each column is one cell.
- **Column and row names.** Every column has a name at its top, every row a name at its left; both are edited in place (double click, or Enter on the selected table and Tab through the names). New columns are named "Column 1", "Column 2" and so on, new rows "Row 1" and so on.
- **Plus and minus.** A plus button after the last column adds a column, a plus button left of the table at its bottom adds a row (the first one turns the table into a grid). A minus button on each column and row name removes that column or row. A table keeps at least one column; removing the last row makes it a columns-only table again.
- **Sorting notes in.** Dropping one or more sticky notes on a cell sorts them into that cell. The table lays the notes of a cell out in reading order, as many side by side as the column is wide. Dropping between notes puts them at that place. Dragging a note out of the table takes it out again; dragging it to another cell moves it there.
- **Growing downwards.** When a cell holds more notes than fit, its row grows downwards (without rows: its column), and the table with it, so that every note stays visible. It shrinks back when notes leave, down to the height of one note.
- **One piece.** Moving the table moves its notes; copying, duplicating and deleting it includes its notes; undo treats each of these as one step. A locked table keeps its notes in place.
- **Removing a column or row with notes.** Its notes are not deleted: they stay on the board where they are, outside the table.
- **Only sticky notes.** Other elements, and stacks of notes, are not sorted in; dropped on a table they lie on it as on the board.
- **Checked and stored by the server.** The server checks tables and the cell a note names, like every other element.

## Capabilities

### New Capabilities

- `table-elements`: tables on a board: placing one, columns and rows with names, adding and removing them, sorting sticky notes into cells, how cells lay out and grow, how a table and its notes move, copy and delete together, and how the server checks them.

### Modified Capabilities

- `board-screen`: the toolbar offers the tool "Table" with the key `G`.

## Impact

- Frontend `frontend/src/whiteboard/`: new element type `table` in `model.ts`; a field `cell` on note data; a new module for the table layout and its actions; drawing and editing in `ElementView.tsx` and `Canvas.tsx`; the drop after a move (next to `settleStacks`); copy, delete and lock paths; toolbar entry in `toolbarLayout.ts`.
- Backend: `ElementCheck` learns the type `table` and keeps `cell` on notes; no database migration, since elements keep their data as JSON.
- Tests: unit tests for the layout and the actions, `ElementCheckTests`, and an end-to-end test of placing a table and sorting notes in.
