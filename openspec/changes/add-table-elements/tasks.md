# Tasks

## 1. Model and server

- [ ] 1.1 Add `TableData`, `TableElement`, the type `table` and the optional `cell` on `NoteData` in `frontend/src/whiteboard/model.ts`, with ids and names as in design §1; `npm run typecheck` passes
- [ ] 1.2 `ElementCheck.table` and `cell` on notes as in design §6, with `ElementCheckTests` for a valid table, 21 columns, 51 rows, a long name, a bad id and a note with a malformed `cell`; `./mvnw verify` passes

## 2. Layout

- [ ] 2.1 `tables.ts` with the sizes, `newTable`, `tableLayout`, `cellAt` and the slot nearest a point, as in design §2–3; unit tests for a columns-only table, a grid, five notes in a column of two, a row as high as its highest cell, shrinking back to one note, and a note wider than the column
- [ ] 2.2 `relayoutTable` writing only changed boxes with `layout: true`; unit test that a second run writes nothing

## 3. Drawing and editing

- [ ] 3.1 Draw tables in `ElementView.tsx` (header, row names, cell borders) beneath their notes, and in exported images; checked in an e2e screenshot of a new table
- [ ] 3.2 Tool "Table" with key `G` in `toolbarLayout.ts` and placing in `Canvas.tsx`; e2e: pressing `G` and clicking places a table with "Column 1" and "Column 2", selected
- [ ] 3.3 Edit column and row names in place with the one-line label field; e2e renames "Column 1" to "To do" and sees it after reload
- [ ] 3.4 Plus and minus overlays on the selected table: add column, add row, remove column or row, no minus on the last column, notes of a removed column freed in place; unit tests for each action and its undo

## 4. Sorting notes in

- [ ] 4.1 `settleTables` after a move, before `settleStacks`, as in design §3: sort in, move between cells, take out, skip locked tables, groups and stacks; unit tests for each
- [ ] 4.2 Highlight of the cell and slot while dragging; e2e drags two notes into "Column 2" and one back out
- [ ] 4.3 Lay out again after a note is resized, deleted, restored by undo or changed by somebody else; unit test with a remote change of `cell`

## 5. A table and its notes as one

- [ ] 5.1 `withTableNotes` used by move, duplicate, copy and paste, delete and the bin, with new ids for copied tables, columns and rows; unit tests for move, duplicate and delete with undo
- [ ] 5.2 Locked table: notes are not sorted in or out, the table does not move; unit test and an e2e in `lock.spec.ts`

## 6. Checks

- [ ] 6.1 Two-browser e2e in `collaboration.spec.ts`: a note sorted in by one person shows in the same cell for the other
- [ ] 6.2 Touch e2e: placing a table and sorting a note in with a finger (`*.touch.spec.ts`)
- [ ] 6.3 `npm run lint`, `npm test`, `npm run test:e2e` and `./mvnw verify` pass; `openspec validate add-table-elements --strict` passes

## Workflow follow-up

- Archive the change and open the pull request with `Closes #188`.
