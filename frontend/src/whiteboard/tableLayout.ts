/**
 * The layout of tables: where their columns, rows and cells lie, and where the
 * sticky notes sorted into them go. Everything here is pure: it reads a table
 * and its notes and returns what follows from them, the same in every browser.
 * What changes the board is in `tables.ts`.
 */

import type { Box, Point } from './geometry'
import {
  DEFAULT_NOTE_SIZE,
  type BoardElement,
  type NoteElement,
  type TableElement,
} from './model'

/** The room between notes, and between notes and the edges of their cell. */
export const TABLE_GAP = 16
/** The strip at the top with the names of the columns. */
export const TABLE_HEADER = 48
/** The strip at the left with the names of the rows, when the table has rows. */
export const ROW_NAME_WIDTH = 128
/** A column holds two notes of the default size side by side. */
export const COLUMN_WIDTH = 2 * DEFAULT_NOTE_SIZE + 3 * TABLE_GAP
/** A cell is never lower than one note of the default size. */
export const MIN_ROW_HEIGHT = DEFAULT_NOTE_SIZE + 2 * TABLE_GAP
/** The most columns and rows a table can have, as the server allows them. */
export const MAX_COLUMNS = 20
export const MAX_ROWS = 50
/** The longest name of a column or a row, as the server allows it. */
export const TABLE_NAME_MAX = 80
/** The size of the names of columns and rows. */
export const TABLE_NAME_SIZE = 16

/** A cell: its column, and its row when the table has rows. */
export interface CellKey {
  column: string
  row?: string
}

export interface CellLayout extends CellKey {
  box: Box
  /** The notes of the cell in their order, at the places the layout gives them. */
  notes: { id: string; x: number; y: number; w: number; h: number }[]
}

export interface TableLayout {
  w: number
  h: number
  /** Where each column starts, left to right. */
  columns: { id: string; x: number }[]
  /** Where each row starts and how high it is; one row without an id when the table has none. */
  rows: { id?: string; y: number; h: number }[]
  cells: CellLayout[]
}

export function cellKeyOf(cell: CellKey): string {
  return cell.row === undefined ? cell.column : `${cell.column}/${cell.row}`
}

export function hasRows(table: TableElement): boolean {
  return table.data.rows.length > 0
}

/** Where the columns start: after the names of the rows, if any. */
export function columnsLeft(table: TableElement): number {
  return table.data.x + (hasRows(table) ? ROW_NAME_WIDTH : 0)
}

/**
 * Whether the note lies in a cell of this table that exists: its column is
 * one of the table's, and its row is one of the table's when the table has
 * rows, or missing when it has none.
 */
export function isInTable(note: NoteElement, table: TableElement): boolean {
  const cell = note.data.cell
  if (cell === undefined || cell.table !== table.id) {
    return false
  }
  if (!table.data.columns.some((column) => column.id === cell.column)) {
    return false
  }
  return hasRows(table)
    ? cell.row !== undefined &&
        table.data.rows.some((row) => row.id === cell.row)
    : cell.row === undefined
}

/** The notes sorted into the table, among `elements`. */
export function notesOf(
  table: TableElement,
  elements: Iterable<BoardElement>,
): NoteElement[] {
  const notes: NoteElement[] = []
  for (const element of elements) {
    if (element.type === 'note' && isInTable(element, table)) {
      notes.push(element)
    }
  }
  return notes
}

function byOrder(a: NoteElement, b: NoteElement): number {
  const difference = a.data.cell!.order - b.data.cell!.order
  return difference !== 0 ? difference : a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/** Lays the notes of one cell out in reading order, as wide as a column; returns their places and the height they need. */
function flow(notes: readonly NoteElement[]): {
  places: { x: number; y: number }[]
  height: number
} {
  const places: { x: number; y: number }[] = []
  let x = TABLE_GAP
  let y = TABLE_GAP
  let lineHeight = 0
  for (const note of notes) {
    const { w, h } = note.data
    if (lineHeight > 0 && x + w > COLUMN_WIDTH - TABLE_GAP) {
      x = TABLE_GAP
      y += lineHeight + TABLE_GAP
      lineHeight = 0
    }
    places.push({ x, y })
    x += w + TABLE_GAP
    lineHeight = Math.max(lineHeight, h)
  }
  return {
    places,
    height: lineHeight > 0 ? y + lineHeight + TABLE_GAP : 0,
  }
}

/**
 * Where everything of the table lies, with `notes` the notes sorted into it
 * (others are left out): each cell flows its notes in reading order, each row
 * is as high as its highest cell and at least one note, and the table is as
 * wide as its columns and as high as its header and rows.
 */
export function tableLayout(
  table: TableElement,
  notes: readonly NoteElement[],
): TableLayout {
  const { x, y, columns } = table.data
  const rows: { id?: string }[] = hasRows(table) ? table.data.rows : [{}]
  const left = columnsLeft(table)
  const byCell = new Map<string, NoteElement[]>()
  for (const note of notes) {
    if (!isInTable(note, table)) {
      continue
    }
    const key = cellKeyOf(note.data.cell!)
    byCell.set(key, [...(byCell.get(key) ?? []), note])
  }
  const flows = new Map<string, ReturnType<typeof flow>>()
  const sorted = new Map<string, NoteElement[]>()
  for (const [key, cellNotes] of byCell) {
    const inOrder = [...cellNotes].sort(byOrder)
    sorted.set(key, inOrder)
    flows.set(key, flow(inOrder))
  }
  const placedColumns = columns.map((column, index) => ({
    id: column.id,
    x: left + index * COLUMN_WIDTH,
  }))
  const placedRows: TableLayout['rows'] = []
  const cells: CellLayout[] = []
  let top = y + TABLE_HEADER
  for (const row of rows) {
    const keys = columns.map((column) =>
      cellKeyOf({ column: column.id, row: row.id }),
    )
    const height = Math.max(
      MIN_ROW_HEIGHT,
      ...keys.map((key) => flows.get(key)?.height ?? 0),
    )
    placedRows.push({ id: row.id, y: top, h: height })
    placedColumns.forEach((column, index) => {
      const key = keys[index]
      const cellNotes = sorted.get(key) ?? []
      const places = flows.get(key)?.places ?? []
      cells.push({
        column: column.id,
        row: row.id,
        box: { x: column.x, y: top, w: COLUMN_WIDTH, h: height },
        notes: cellNotes.map((note, at) => ({
          id: note.id,
          x: column.x + places[at].x,
          y: top + places[at].y,
          w: note.data.w,
          h: note.data.h,
        })),
      })
    })
    top += height
  }
  return {
    w: left - x + columns.length * COLUMN_WIDTH,
    h: top - y,
    columns: placedColumns,
    rows: placedRows,
    cells,
  }
}

/** The cell under a point, or none: the header and the names of rows are in no cell. */
export function cellAt(
  layout: TableLayout,
  point: Point,
): CellLayout | undefined {
  return layout.cells.find(
    ({ box }) =>
      point.x >= box.x &&
      point.x < box.x + box.w &&
      point.y >= box.y &&
      point.y < box.y + box.h,
  )
}

/**
 * The place among the notes of a cell that a drop at the point takes: before
 * the first note that the point lies before in reading order, else at the end.
 * `skip` are notes that are not counted, such as the dropped ones.
 */
export function slotAt(
  cell: CellLayout,
  point: Point,
  skip: ReadonlySet<string> = new Set(),
): number {
  const notes = cell.notes.filter((note) => !skip.has(note.id))
  const index = notes.findIndex(
    (note) =>
      point.y < note.y ||
      (point.y < note.y + note.h && point.x < note.x + note.w / 2),
  )
  return index === -1 ? notes.length : index
}

/**
 * What has to be written for the table to match its layout: the table with
 * its size, and every note at its place; only those that differ.
 */
export function tableWrites(
  table: TableElement,
  notes: readonly NoteElement[],
): BoardElement[] {
  const layout = tableLayout(table, notes)
  const writes: BoardElement[] = []
  if (table.data.w !== layout.w || table.data.h !== layout.h) {
    writes.push({
      ...table,
      data: { ...table.data, w: layout.w, h: layout.h },
    })
  }
  const byId = new Map(notes.map((note) => [note.id, note]))
  for (const cell of layout.cells) {
    for (const place of cell.notes) {
      const note = byId.get(place.id)!
      if (note.data.x !== place.x || note.data.y !== place.y) {
        writes.push({
          ...note,
          data: { ...note.data, x: place.x, y: place.y },
        })
      }
    }
  }
  return writes
}

/** The tables that a change of these elements, before and after, may have to be laid out again for. */
export function tablesTouched(
  changes: Iterable<{
    before: BoardElement | null
    after: BoardElement | null
  }>,
): Set<string> {
  const tables = new Set<string>()
  for (const { before, after } of changes) {
    for (const element of [before, after]) {
      if (element?.type === 'table') {
        tables.add(element.id)
      } else if (element?.type === 'note' && element.data.cell !== undefined) {
        tables.add(element.data.cell.table)
      }
    }
  }
  return tables
}

/**
 * A copy of a note keeps its cell only if its table was copied too, then in
 * the copy of the table; otherwise it is a free note.
 */
export function copiedCell(
  copy: NoteElement,
  ids: ReadonlyMap<string, string>,
): NoteElement {
  const cell = copy.data.cell
  if (cell === undefined) {
    return copy
  }
  const table = ids.get(cell.table)
  const data = { ...copy.data }
  if (table === undefined) {
    delete data.cell
  } else {
    data.cell = { ...cell, table }
  }
  return { ...copy, data }
}

/** How wide the chip with the number of notes of a column is, at the right of its name. */
export function countChipWidth(count: number): number {
  return 12 + String(count).length * 8
}

/** How many notes each column of the layout holds, by column id. */
export function columnCounts(layout: TableLayout): Map<string, number> {
  const counts = new Map<string, number>()
  for (const cell of layout.cells) {
    counts.set(cell.column, (counts.get(cell.column) ?? 0) + cell.notes.length)
  }
  return counts
}

/** A column or a row of a table, as the name field and the controls name it. */
export interface PartRef {
  kind: 'column' | 'row'
  id: string
}

/** Where the name of a column or a row is written, and typed. */
export function partBox(
  table: TableElement,
  layout: TableLayout,
  part: PartRef,
): Box | undefined {
  if (part.kind === 'column') {
    const index = layout.columns.findIndex((column) => column.id === part.id)
    if (index === -1) {
      return undefined
    }
    return {
      x: layout.columns[index].x + TABLE_GAP,
      y: table.data.y,
      w: COLUMN_WIDTH - 2 * TABLE_GAP,
      h: TABLE_HEADER,
    }
  }
  const row = layout.rows.find((each) => each.id === part.id)
  if (row === undefined) {
    return undefined
  }
  return {
    x: table.data.x + TABLE_GAP,
    y: row.y + TABLE_GAP / 2,
    w: ROW_NAME_WIDTH - 2 * TABLE_GAP,
    h: 40,
  }
}

/** The column whose name strip, or the row whose name strip, lies under a point. */
export function partAt(
  table: TableElement,
  layout: TableLayout,
  point: Point,
): PartRef | undefined {
  const { x, y } = table.data
  if (point.x < x || point.x >= x + layout.w) {
    return undefined
  }
  if (point.y >= y && point.y < y + TABLE_HEADER) {
    const column = layout.columns.find(
      (each) => point.x >= each.x && point.x < each.x + COLUMN_WIDTH,
    )
    return column === undefined ? undefined : { kind: 'column', id: column.id }
  }
  if (hasRows(table) && point.x < x + ROW_NAME_WIDTH) {
    const row = layout.rows.find(
      (each) => point.y >= each.y && point.y < each.y + each.h,
    )
    return row?.id === undefined ? undefined : { kind: 'row', id: row.id }
  }
  return undefined
}

/** A button on a selected table, in pixels of the screen: plus adds a column or a row, minus removes one. */
export interface TableControl {
  kind: 'add-column' | 'add-row' | 'remove-column' | 'remove-row'
  table: string
  /** The column or row a minus removes. */
  part?: string
  at: Point
  radius: number
}

/** How far outside the table a plus lies, in pixels of the screen. */
const PLUS_OFFSET = 18

/**
 * The buttons of a selected table: a plus after the last column, a plus left
 * of the last row, and a minus on the name of each column (unless it is the only
 * one) and of each row. `touch` makes them big enough for a finger.
 */
export function tableControls(
  table: TableElement,
  layout: TableLayout,
  toScreen: (point: Point) => Point,
  options: { touch: boolean; canAddColumn: boolean; canAddRow: boolean },
): TableControl[] {
  const radius = options.touch ? 14 : 10
  const { x, y } = table.data
  const controls: TableControl[] = []
  const right = toScreen({ x: x + layout.w, y: y + TABLE_HEADER / 2 })
  if (options.canAddColumn) {
    controls.push({
      kind: 'add-column',
      table: table.id,
      at: { x: right.x + PLUS_OFFSET, y: right.y },
      radius,
    })
  }
  // Left of the table at its bottom: the bar at the selection lies above or below its middle.
  const bottom = toScreen({ x, y: y + layout.h })
  if (options.canAddRow) {
    controls.push({
      kind: 'add-row',
      table: table.id,
      at: { x: bottom.x - PLUS_OFFSET, y: bottom.y - radius - 6 },
      radius,
    })
  }
  const inset = radius + 6
  if (layout.columns.length > 1) {
    const counts = columnCounts(layout)
    for (const column of layout.columns) {
      // Left of the chip with the number of notes.
      const chip = countChipWidth(counts.get(column.id) ?? 0)
      const at = toScreen({
        x: column.x + COLUMN_WIDTH - TABLE_GAP - chip - TABLE_GAP / 2,
        y: y + TABLE_HEADER / 2,
      })
      controls.push({
        kind: 'remove-column',
        table: table.id,
        part: column.id,
        at: { x: at.x - radius, y: at.y },
        radius,
      })
    }
  }
  for (const row of layout.rows) {
    if (row.id === undefined) {
      continue
    }
    const at = toScreen({ x: x + ROW_NAME_WIDTH, y: row.y })
    controls.push({
      kind: 'remove-row',
      table: table.id,
      part: row.id,
      at: { x: at.x - inset, y: at.y + inset },
      radius,
    })
  }
  return controls
}

/** The button within `reach` of a point of the screen, the nearest if several are. */
export function tableControlAt(
  controls: readonly TableControl[],
  screen: Point,
  reach: number,
): TableControl | undefined {
  let nearest: TableControl | undefined
  let nearestDistance = Infinity
  for (const control of controls) {
    const distance = Math.hypot(
      screen.x - control.at.x,
      screen.y - control.at.y,
    )
    if (
      distance <= Math.max(reach, control.radius) &&
      distance < nearestDistance
    ) {
      nearest = control
      nearestDistance = distance
    }
  }
  return nearest
}
