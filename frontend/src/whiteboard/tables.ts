/**
 * Tables: columns and, if any, rows, whose cells hold sticky notes. A note
 * names its cell (`NoteData.cell`); the table holds its columns and rows. The
 * layout (`tableLayout.ts`) puts the notes in their cells and sizes the table;
 * the store runs it at the end of every step that touches a table or its notes.
 * Here: placing tables, sorting notes in and out, and changing columns and rows.
 */

import { currentMessages } from '@/i18n'

import { cornerAt, type PlaceSnap } from './actions'
import { frameOf, type Point } from './geometry'
import { groupOf } from './groups'
import {
  isLocked,
  newId,
  TABLE_COLOR,
  type BoardElement,
  type NoteCell,
  type NoteElement,
  type TableElement,
  type TablePart,
} from './model'
import type { BoardStore } from './store'
import {
  cellAt,
  hasRows,
  isInTable,
  MAX_COLUMNS,
  MAX_ROWS,
  notesOf,
  slotAt,
  TABLE_NAME_MAX,
  tableLayout,
  type CellKey,
  type CellLayout,
} from './tableLayout'

export function columnName(index: number): string {
  return currentMessages().board.table.column(index + 1)
}

export function rowName(index: number): string {
  return currentMessages().board.table.row(index + 1)
}

/** A new table: two columns and no rows, its top left at the corner. */
export function newTable(corner: Point, z: number): TableElement {
  const table: TableElement = {
    id: newId(),
    type: 'table',
    z,
    version: 0,
    data: {
      x: corner.x,
      y: corner.y,
      w: 0,
      h: 0,
      columns: [
        { id: newId(), name: columnName(0) },
        { id: newId(), name: columnName(1) },
      ],
      rows: [],
      color: TABLE_COLOR,
    },
  }
  const layout = tableLayout(table, [])
  return { ...table, data: { ...table.data, w: layout.w, h: layout.h } }
}

/** Puts a new table on the board, its top left at the point, and selects it. */
export function placeTable(store: BoardStore, at: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const table = newTable(cornerAt(at, snap), store.top())
  store.run(() => store.set(table))
  store.select([table.id])
  store.setTool('select')
}

/** "Table with 2 columns: To do, Done", for screen readers. */
export function tableName(table: TableElement): string {
  const { columns, rows } = table.data
  const texts = currentMessages().board.table
  const names = (parts: TablePart[]) =>
    parts.map((part) => part.name || texts.unnamed).join(', ')
  return texts.name(columns.length, names(columns), rows.length, names(rows))
}

function withCell(note: NoteElement, cell: NoteCell | undefined): NoteElement {
  const data = { ...note.data }
  if (cell === undefined) {
    delete data.cell
  } else {
    data.cell = cell
    // A note is in a table or on a timeline, never both.
    delete data.dated
  }
  return { ...note, data }
}

/** Whether a note can be sorted into a cell: a single, unlocked note, in no group or stack. */
export function sortable(element: BoardElement): element is NoteElement {
  return (
    element.type === 'note' &&
    !isLocked(element) &&
    groupOf(element) === undefined &&
    element.data.stacked !== true
  )
}

/** The highest unlocked table under a point, apart from `skip`, with the cell there, if any. */
export function tableAt(
  store: BoardStore,
  point: Point,
  skip: ReadonlySet<string> = new Set(),
): { table: TableElement; cell: CellLayout | undefined } | undefined {
  const all = store.all()
  for (let index = all.length - 1; index >= 0; index--) {
    const element = all[index]
    if (element.type !== 'table' || skip.has(element.id)) {
      continue
    }
    const box = frameOf(element, store.scene)
    if (
      point.x < box.x ||
      point.x >= box.x + box.w ||
      point.y < box.y ||
      point.y >= box.y + box.h
    ) {
      continue
    }
    if (isLocked(element)) {
      return undefined
    }
    const layout = tableLayout(element, notesOf(element, store.everything()))
    return { table: element, cell: cellAt(layout, point) }
  }
  return undefined
}

/**
 * Where notes dragged to `point` would go: the table and cell under it, and the
 * place among the cell's notes. None when no note of `moved` can be sorted in.
 */
export function dropTarget(
  store: BoardStore,
  moved: readonly BoardElement[],
  point: Point,
):
  | {
      table: TableElement
      cell: CellLayout
      slot: number
      notes: NoteElement[]
    }
  | undefined {
  const notes = moved.filter(sortable)
  if (notes.length === 0) {
    return undefined
  }
  // A table that moves itself is no target, nor one whose notes are all that moves with it.
  const skip = new Set(moved.map((element) => element.id))
  const found = tableAt(store, point, skip)
  if (found?.cell === undefined) {
    return undefined
  }
  const ids = new Set(notes.map((note) => note.id))
  return {
    table: found.table,
    cell: found.cell,
    slot: slotAt(found.cell, point, ids),
    notes,
  }
}

/**
 * Sorts `notes` into the cell at the slot, in their board order, and numbers
 * the notes of the cell anew. Notes below the table are brought above it.
 * Inside a step.
 */
function sortInto(
  store: BoardStore,
  table: TableElement,
  key: CellKey,
  slot: number,
  notes: readonly NoteElement[],
) {
  const ids = new Set(notes.map((note) => note.id))
  const layout = tableLayout(table, notesOf(table, store.everything()))
  const cell = layout.cells.find(
    (each) => each.column === key.column && each.row === key.row,
  )
  const staying = (cell?.notes ?? [])
    .filter((note) => !ids.has(note.id))
    .map((note) => note.id)
  const dropped = [...notes].sort((a, b) => a.z - b.z).map((note) => note.id)
  const order = [...staying.slice(0, slot), ...dropped, ...staying.slice(slot)]
  let top = store.top()
  order.forEach((id, index) => {
    const note = store.get(id)
    if (note?.type !== 'note') {
      return
    }
    const next: NoteCell = {
      table: table.id,
      column: key.column,
      ...(key.row === undefined ? {} : { row: key.row }),
      order: index,
    }
    const current = note.data.cell
    const same =
      current !== undefined &&
      current.table === next.table &&
      current.column === next.column &&
      current.row === next.row &&
      current.order === next.order
    let written = same ? note : withCell(note, next)
    if (written.z <= table.z) {
      written = { ...written, z: top++ }
    }
    if (written !== note) {
      store.set(written)
    }
  })
}

/**
 * After a move, inside its step: notes let go over a cell of a table are
 * sorted into it, at the place nearest to where they were let go; notes of a
 * table let go elsewhere leave it, unless their table is locked. `point` is
 * where the pointer was let go, on the board.
 * @return the ids of the notes that were sorted in
 */
export function settleTables(
  store: BoardStore,
  movedIds: readonly string[],
  point: Point,
): Set<string> {
  const moved = movedIds.flatMap((id) => store.get(id) ?? [])
  const target = dropTarget(store, moved, point)
  if (target !== undefined) {
    sortInto(store, target.table, target.cell, target.slot, target.notes)
    store.announce(
      currentMessages().board.table.sorted(
        target.notes.length,
        partNames(target.table, target.cell),
      ),
    )
  }
  const sorted = new Set(target?.notes.map((note) => note.id) ?? [])
  const movedSet = new Set(movedIds)
  for (const element of moved) {
    if (
      element.type !== 'note' ||
      sorted.has(element.id) ||
      element.data.cell === undefined
    ) {
      continue
    }
    const table = store.get(element.data.cell.table)
    if (table?.type !== 'table' || !isInTable(element, table)) {
      // Its table or its cell is gone: it is a free note.
      store.set(withCell(element, undefined), { layout: true })
      continue
    }
    if (movedSet.has(table.id) || isLocked(table)) {
      // Moved with its table, or held by a locked table: the layout puts it back.
      continue
    }
    const box = frameOf(table, store.scene)
    const overOwn =
      point.x >= box.x &&
      point.x < box.x + box.w &&
      point.y >= box.y &&
      point.y < box.y + box.h
    if (!overOwn) {
      store.set(withCell(element, undefined))
    }
  }
  return sorted
}

/** "To do" or "To do, Row 1": the names of a cell's column and row. */
function partNames(table: TableElement, cell: CellKey): string {
  const column = table.data.columns.find((each) => each.id === cell.column)
  const row = table.data.rows.find((each) => each.id === cell.row)
  return [
    column?.name || currentMessages().board.table.aColumn,
    ...(row ? [row.name || currentMessages().board.table.aRow] : []),
  ].join(', ')
}

// ---- Columns and rows ------------------------------------------------------------------

export function canAddColumn(table: TableElement): boolean {
  return table.data.columns.length < MAX_COLUMNS
}

export function canAddRow(table: TableElement): boolean {
  return table.data.rows.length < MAX_ROWS
}

export function canRemoveColumn(table: TableElement): boolean {
  return table.data.columns.length > 1
}

function editable(store: BoardStore, id: string): TableElement | undefined {
  const table = store.get(id)
  return store.canEdit && table?.type === 'table' && !isLocked(table)
    ? table
    : undefined
}

/** Adds a column at the right. One step. */
export function addColumn(store: BoardStore, id: string) {
  const table = editable(store, id)
  if (table === undefined || !canAddColumn(table)) {
    return
  }
  const columns = [
    ...table.data.columns,
    { id: newId(), name: columnName(table.data.columns.length) },
  ]
  store.run(() => store.set({ ...table, data: { ...table.data, columns } }))
  store.announce(
    currentMessages().board.table.added(columns[columns.length - 1].name),
  )
}

/**
 * Adds a row at the bottom. The first row turns a columns-only table into a
 * grid: the notes of each column go into that column's cell of the new row.
 * One step.
 */
export function addRow(store: BoardStore, id: string) {
  const table = editable(store, id)
  if (table === undefined || !canAddRow(table)) {
    return
  }
  const row = { id: newId(), name: rowName(table.data.rows.length) }
  store.run(() => {
    if (!hasRows(table)) {
      for (const note of notesOf(table, store.everything())) {
        store.set(withCell(note, { ...note.data.cell!, row: row.id }), {
          layout: true,
        })
      }
    }
    store.set({
      ...table,
      data: { ...table.data, rows: [...table.data.rows, row] },
    })
  })
  store.announce(currentMessages().board.table.added(row.name))
}

/**
 * Removes a column: its notes stay on the board where they are, no longer in
 * the table. The last column is kept. One step.
 */
export function removeColumn(store: BoardStore, id: string, column: string) {
  const table = editable(store, id)
  if (table === undefined || !canRemoveColumn(table)) {
    return
  }
  const part = table.data.columns.find((each) => each.id === column)
  if (part === undefined) {
    return
  }
  store.run(() => {
    for (const note of notesOf(table, store.everything())) {
      if (note.data.cell!.column === column) {
        store.set(withCell(note, undefined), { layout: true })
      }
    }
    store.set({
      ...table,
      data: {
        ...table.data,
        columns: table.data.columns.filter((each) => each !== part),
      },
    })
  })
  store.announce(
    currentMessages().board.table.removed(
      part.name || currentMessages().board.table.theColumn,
    ),
  )
}

/**
 * Removes a row: its notes stay on the board where they are, no longer in the
 * table. Removing the last row makes the table columns-only again, with the
 * notes of that row kept in their columns. One step.
 */
export function removeRow(store: BoardStore, id: string, row: string) {
  const table = editable(store, id)
  if (table === undefined) {
    return
  }
  const part = table.data.rows.find((each) => each.id === row)
  if (part === undefined) {
    return
  }
  const last = table.data.rows.length === 1
  store.run(() => {
    for (const note of notesOf(table, store.everything())) {
      if (note.data.cell!.row !== row) {
        continue
      }
      if (last) {
        const cell = { ...note.data.cell! }
        delete cell.row
        store.set(withCell(note, cell), { layout: true })
      } else {
        store.set(withCell(note, undefined), { layout: true })
      }
    }
    store.set({
      ...table,
      data: {
        ...table.data,
        rows: table.data.rows.filter((each) => each !== part),
      },
    })
  })
  store.announce(
    currentMessages().board.table.removed(
      part.name || currentMessages().board.table.theRow,
    ),
  )
}

/** Renames a column or a row: one line, at most the longest name. One step. */
export function renamePart(
  store: BoardStore,
  id: string,
  kind: 'column' | 'row',
  part: string,
  name: string,
) {
  const table = editable(store, id)
  if (table === undefined) {
    return
  }
  const clean = name.replace(/\s+/g, ' ').trim().slice(0, TABLE_NAME_MAX)
  const key = kind === 'column' ? 'columns' : 'rows'
  const parts = table.data[key]
  if (!parts.some((each) => each.id === part && each.name !== clean)) {
    return
  }
  store.run(() =>
    store.set({
      ...table,
      data: {
        ...table.data,
        [key]: parts.map((each) =>
          each.id === part ? { ...each, name: clean } : each,
        ),
      },
    }),
  )
}

/** Types the name of the column or row being edited: one line, at most the longest name. Inside the editing step. */
export function typePartName(store: BoardStore, name: string) {
  const table = store.editing !== null ? store.get(store.editing) : undefined
  const part = store.editingPart
  if (table?.type !== 'table' || part === null) {
    return
  }
  const key = part.kind === 'column' ? 'columns' : 'rows'
  const clean = name.replace(/[\r\n]+/g, ' ').slice(0, TABLE_NAME_MAX)
  store.set({
    ...table,
    data: {
      ...table.data,
      [key]: table.data[key].map((each) =>
        each.id === part.id ? { ...each, name: clean } : each,
      ),
    },
  })
}

/** The name after this one, or before it with `back`: columns left to right, then rows top to bottom. */
export function nextPart(
  table: TableElement,
  part: { kind: 'column' | 'row'; id: string },
  back = false,
): { kind: 'column' | 'row'; id: string } | undefined {
  const all = [
    ...table.data.columns.map((each) => ({
      kind: 'column' as const,
      id: each.id,
    })),
    ...table.data.rows.map((each) => ({ kind: 'row' as const, id: each.id })),
  ]
  const index = all.findIndex(
    (each) => each.kind === part.kind && each.id === part.id,
  )
  return index === -1 ? undefined : all[index + (back ? -1 : 1)]
}
