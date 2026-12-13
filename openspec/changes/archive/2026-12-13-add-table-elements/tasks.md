# Tasks

## 1. Model and server

- [x] 1.1 Add `TableData`, `TableElement`, the type `table` and the optional `cell` on `NoteData` in `frontend/src/whiteboard/model.ts`, with ids and names as in design §1; `npm run typecheck` passes
- [x] 1.2 `ElementCheck.table` and `cell` on notes as in design §6, with `ElementCheckTests` for a valid table, 21 columns, 51 rows, a long name, a bad id and a note with a malformed `cell`; `./mvnw verify` passes

## 2. Layout

- [x] 2.1 `tableLayout.ts` with the sizes, `tableLayout`, `cellAt`, `slotAt` and `partAt`, as in design §2–3; unit tests for a columns-only table, a grid, five notes in a column of two, a row as high as its highest cell, shrinking back to one note, and a note wider than the column
- [x] 2.2 The store lays out touched tables at the end of every step with `tableWrites` (only changed boxes, `layout: true`); unit test that a second run writes nothing

## 3. Drawing and editing

- [x] 3.1 Draw tables in `ElementView.tsx` (header, row names, cell lines) beneath their notes, also in exported pictures; checked in e2e screenshots of a new table and a grid
- [x] 3.2 Tool "Table" with key `G` in `toolbarLayout.ts` and placing in `Canvas.tsx`; e2e: pressing `G` and clicking places a table with "Column 1" and "Column 2"
- [x] 3.3 Edit column and row names in place (double click or tap, Enter on the selected table, Tab through the names); e2e renames columns and a row
- [x] 3.4 Plus and minus buttons on the selected table: add column, add row, remove column or row, no minus on the last column, notes of a removed column freed in place; unit tests for each action and its undo, e2e for plus and minus

## 4. Sorting notes in

- [x] 4.1 `settleTables` after a move, before `settleStacks`, as in design §3: sort in, move between cells, take out, skip locked tables, groups and stacks; unit tests for each
- [x] 4.2 Highlight of the cell while dragging; e2e drags two notes into the second column and one back out
- [x] 4.3 Lay out again after any step that touches a table or its notes; unit test that the laid-out places are in the step of the drop, so one undo takes back both

## 5. A table and its notes as one

- [x] 5.1 `withInk`, `withoutCarried` and `setCarrying` carry the notes of a table, so move, duplicate, copy and paste, delete and the bin include them; copied notes are rewritten to the copied table; unit tests for move, duplicate and delete with undo
- [x] 5.2 Locked table: notes are not sorted in or out, the table does not move; unit test

## 6. Checks

- [x] 6.1 Two-browser e2e in `collaboration.spec.ts`: a note sorted in by one person shows in the same cell for the other
- [x] 6.2 Touch e2e on phones and tablets: sorting a note in with a finger and adding a row with a plus big enough for it (`tables.touch.spec.ts`)
- [x] 6.3 `npm run lint`, `npm test`, `npm run test:e2e` and `./mvnw verify` pass; `openspec validate add-table-elements --strict` passes

## Workflow follow-up

- Archive the change and open the pull request with `Closes #188`.
