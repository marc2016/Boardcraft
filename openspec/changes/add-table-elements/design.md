# Design

## Context

Elements are plain objects of one type each, checked by the server's `ElementCheck` and kept as JSON, so new types need no migration. Several features already tie elements to each other or lay them out from data, and this design follows them:

- Pen strokes name the note they were drawn on (`PenData.note`) and move, copy and delete with it (`ink.ts`, `withInk`).
- Stacks of notes are settled after a move by `settleStacks(store, moved, point)`, which looks at what the pointer was let go over.
- Mind maps store the tree in the topics and compute positions from it with a pure layout (`mindmap.ts`); `relayoutMap` writes the result with `store.set(…, { layout: true })`, which also passes the lock guard.
- The note inbox (`inbox.ts`) lays guest notes out in a grid of cells below a header.

## Goals / Non-Goals

**Goals:**
- A table element whose layout of notes follows from stored data alone, so that every browser computes the same and concurrent drops by two people end in the same picture.
- Reuse the move, copy, delete, lock and undo paths that ink on notes and mind maps already go through.

**Non-Goals:**
- Text, shapes, images or other elements inside cells; stacks inside cells.
- Columns of different widths, resizing single columns or rows by dragging, reordering columns or rows by dragging.
- Sorting or filtering the notes of a cell by colour or text.
- Free placement of notes inside a cell.

## Decisions

### 1. Data: the table holds its structure, each note names its cell

`TableData` holds `x`, `y`, `w`, `h`, `columns: { id, name }[]` and `rows: { id, name }[]` (empty for a columns-only table). A note in a table carries `cell: { table, column, row?, order }`; `order` sorts the notes of a cell, lower first, equal orders by id, as topics do.

Alternative: the table lists the note ids of each cell. Rejected: two people dropping notes into the same cell at once would each write the whole table and one drop would be lost. With the link on the note, each drop writes only the notes that moved, as stacks and ink do; the table changes only when its structure does.

The table's `w` is the number of columns times the column width; `h` follows from the layout. Both are written by the layout and stored so that the server, exports and previews have the box without computing it.

### 2. Layout is pure and written with `layout: true`

A new module `tables.ts` holds the sizes (header height, row-name width, gap, column width = two default notes and three gaps) and `tableLayout(table, notes)`, which returns the box of every cell and the position of every note, and the table's height. Per cell: notes flow left to right in lines as wide as the column, each line as high as its highest note; the cell needs the sum of its lines plus gaps. A row is as high as its highest cell, at least one default note plus gaps. In a columns-only table there is one implicit row.

`relayoutTable(store, id)` writes the table's `w`/`h` and the notes' `x`/`y` where they differ, with `layout: true`, inside the current step. It is called after every change that can move notes: a drop, adding or removing a column or row, a note resized or deleted, an undo that brought notes back, a remote change of a note's `cell`. Like mind maps, a remote change is laid out by the receiving browser too; both browsers write the same positions, so the extra writes are idempotent.

The note size comes from each note (`w`/`h`), so notes of the size set per board (#94) or resized by hand fit; a note wider than the column gets a line of its own and widens nothing.

### 3. Dropping notes: next to `settleStacks`

After a move, `settleTables(store, moved, point)` runs in the same step, before `settleStacks` gets the chance to stack notes that were let go over a cell. It finds the cell under the pointer (`cellAt`), skips locked tables, grouped notes and stacked notes, and gives each moved note the cell and an `order` between the neighbours nearest to the drop point (the slot whose layout position is closest, computed with the layout). Moved notes that had a cell and were let go outside any table lose their `cell`. Then the tables they left and entered are laid out again.

While dragging, the cell under the pointer is highlighted and a thin marker shows the slot, both from the same `cellAt`.

Notes in a cell are never stacked by dropping one on another inside a table: the drop goes to the cell. This keeps one meaning for "let go over a table".

### 4. Moving, copying, deleting and locking

- A table's members are its notes plus their ink. `withInk` gets a sibling `withTableNotes(store, ids)` used by the same callers (move, duplicate, copy, delete, bin): a selection that holds a table holds its notes. Copies get new ids for the table and its columns and rows, and the copied notes' `cell` is rewritten to them.
- Selecting a note inside a table selects the note alone; dragging the table by its header or border moves all.
- The table's lock is checked in `settleTables`; its notes keep their own lock flag.

### 5. Columns and rows: ids, names, plus and minus

Columns and rows have short random ids, so that renaming or removing one never changes what another note points to. New names are "Column n"/"Row n", with n one more than the count after adding. Removing a column or row writes the table without it and removes `cell` from its notes, which keep their positions. Adding the first row gives every note the new row's id; removing the last row drops `row` from every note. Each is one `store.run` step.

The plus and minus buttons are HTML overlays at the selected table, like the "+" buttons of mind-map topics (#131), so they work with mouse, trackpad, touch and keyboard, and they are not exported. Names are edited with the existing one-line label field used for parking lots and inboxes.

### 6. Server

`ElementCheck.table(data)`: box as for other elements; `columns` 1–20 and `rows` 0–50 entries, each `{ id, name }` with an id of up to 40 characters of `[A-Za-z0-9_-]` and a one-line name of at most 80 characters; anything else refuses the element. `ElementCheck.note` keeps `cell` when its `table`, `column` and optional `row` are such ids and `order` is a finite number, and drops it otherwise. The server does not check that the table exists: a note whose table is gone is shown as a free note by the client, as a stroke whose note is gone is.

### 7. Toolbar

Tool `table`, name "Table", key `G`, icon `mdiTableLarge`, after "To-do list". A click places a new table with its top left at the click, then the select tool is chosen again.

## Risks / Trade-offs

- [Two people drop into the same slot at the same moment] → Both get orders between the same neighbours; equal orders fall back on the note id, so both browsers show the same order.
- [Layout writes from several browsers after a remote change] → Writes happen only where a position differs, and every browser computes the same, so they converge without loops, as for mind maps.
- [A table with many notes is slow to lay out on every drop] → The layout is linear in its notes; tables are laid out only when they or their notes change.
- [A note dropped on a cell by a client without this change] → Older clients do not exist after a deploy (the app reloads on update, see client-updates); the server keeps `cell`, so nothing is lost.
- [Deleting a table deletes its notes, which might surprise] → It matches ink on notes and is one undo step; removing a single column keeps notes, because that is a change of structure, not a deletion of the content.

## Migration Plan

No database migration. Old boards have no tables and no `cell` fields. Rollback: an older server would refuse elements of type `table`, so roll back only before tables are used, or keep the server.
