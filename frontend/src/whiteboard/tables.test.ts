import { describe, expect, it } from 'vitest'

import { note, shape, table } from '@/test/elements'

import {
  bringToFront,
  deleteSelection,
  duplicateSelection,
  lockSelection,
} from './actions'
import { setCarrying } from './ink'
import { moved } from './geometry'
import {
  withColor,
  type BoardElement,
  type NoteElement,
  type TableElement,
} from './model'
import { BoardStore } from './store'
import {
  addColumn,
  addRow,
  placeTable,
  removeColumn,
  removeRow,
  renamePart,
  settleTables,
  tableName,
} from './tables'
import {
  COLUMN_WIDTH,
  MIN_ROW_HEIGHT,
  ROW_NAME_WIDTH,
  TABLE_GAP,
  TABLE_HEADER,
} from './tableLayout'

const SIZE = 144

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

const free = (id: string, x = 2000, y = 0) => ({
  ...note(id, { x, y, w: SIZE, h: SIZE }),
  z: 5,
})

function getNote(store: BoardStore, id: string) {
  return store.get(id) as NoteElement
}

function getTable(store: BoardStore, id = 't') {
  return store.get(id) as TableElement
}

/** Drops the notes at the point, as a drag of them does, in one step. */
function drop(
  store: BoardStore,
  ids: string[],
  point: { x: number; y: number },
) {
  store.run(() => {
    for (const id of ids) {
      const element = store.get(id)!
      store.set(
        moved(
          element,
          point.x - 50 - (element as NoteElement).data.x,
          point.y - 50 - (element as NoteElement).data.y,
        ),
      )
    }
    settleTables(store, ids, point)
  })
}

const inFirstColumn = { x: 50, y: TABLE_HEADER + 50 }
const inSecondColumn = { x: COLUMN_WIDTH + 50, y: TABLE_HEADER + 50 }

describe('placing a table', () => {
  it('places two columns and no rows, selected, and chooses select again', () => {
    const store = storeWith()
    store.setTool('table')

    placeTable(store, { x: 100, y: 200 })

    const [placed] = store.all() as TableElement[]
    expect(placed.type).toBe('table')
    expect(placed.data).toMatchObject({
      x: 100,
      y: 200,
      rows: [],
      color: 'blue',
    })
    expect(withColor(placed, 'green').data).toMatchObject({ color: 'green' })
    expect(placed.data.columns.map((column) => column.name)).toEqual([
      'Column 1',
      'Column 2',
    ])
    expect(placed.data.w).toBe(2 * COLUMN_WIDTH)
    expect(store.selection).toEqual([placed.id])
    expect(store.tool).toBe('select')
    expect(tableName(placed)).toBe('Table with 2 columns: Column 1, Column 2')
  })
})

describe('sorting notes in and out', () => {
  it('sorts a dropped note into the cell and lays it out there', () => {
    const store = storeWith(table('t'), free('a'))

    drop(store, ['a'], inSecondColumn)

    expect(getNote(store, 'a').data).toMatchObject({
      cell: { table: 't', column: 'c2', order: 0 },
      x: COLUMN_WIDTH + TABLE_GAP,
      y: TABLE_HEADER + TABLE_GAP,
    })
    // Undo takes it out again, back to where it was.
    store.undo()
    expect(getNote(store, 'a').data.cell).toBeUndefined()
    expect(getNote(store, 'a').data.x).toBe(2000)
  })

  it('puts a note dropped before another one in front of it', () => {
    const store = storeWith(table('t'), free('a'), free('b', 2200))
    drop(store, ['a'], inFirstColumn)

    drop(store, ['b'], { x: TABLE_GAP + 10, y: TABLE_HEADER + TABLE_GAP + 10 })

    expect(getNote(store, 'b').data.cell?.order).toBe(0)
    expect(getNote(store, 'a').data.cell?.order).toBe(1)
    expect(getNote(store, 'a').data.x).toBe(TABLE_GAP + SIZE + TABLE_GAP)
  })

  it('moves a note to another column, and the column it left closes up', () => {
    const store = storeWith(table('t'), free('a'), free('b', 2200))
    drop(store, ['a', 'b'], inFirstColumn)

    drop(store, ['a'], inSecondColumn)

    expect(getNote(store, 'a').data.cell?.column).toBe('c2')
    expect(getNote(store, 'b').data).toMatchObject({
      x: TABLE_GAP,
      y: TABLE_HEADER + TABLE_GAP,
    })
  })

  it('takes a note out when it is let go outside the table', () => {
    const store = storeWith(table('t'), free('a'))
    drop(store, ['a'], inFirstColumn)

    drop(store, ['a'], { x: 3000, y: 3000 })

    expect(getNote(store, 'a').data.cell).toBeUndefined()
    expect(getNote(store, 'a').data.x).toBe(2950)
  })

  it('puts a note let go on its own header back into its cell', () => {
    const store = storeWith(table('t'), free('a'))
    drop(store, ['a'], inFirstColumn)

    drop(store, ['a'], { x: 60, y: 10 })

    expect(getNote(store, 'a').data).toMatchObject({
      cell: { column: 'c1' },
      x: TABLE_GAP,
      y: TABLE_HEADER + TABLE_GAP,
    })
  })

  it('grows the row downwards when a cell is full, and shrinks it back', () => {
    const store = storeWith(
      table('t'),
      free('a'),
      free('b', 2200),
      free('c', 2400),
    )
    drop(store, ['a', 'b'], inFirstColumn)
    expect(getTable(store).data.h).toBe(TABLE_HEADER + MIN_ROW_HEIGHT)

    drop(store, ['c'], inFirstColumn)
    expect(getTable(store).data.h).toBe(
      TABLE_HEADER + TABLE_GAP + 2 * (SIZE + TABLE_GAP),
    )

    drop(store, ['c'], { x: 3000, y: 3000 })
    expect(getTable(store).data.h).toBe(TABLE_HEADER + MIN_ROW_HEIGHT)
  })

  it('does not sort in shapes, grouped or stacked notes, or into a locked table', () => {
    const store = storeWith(
      table('t'),
      shape('s', { x: 2000, y: 0 }),
      { ...free('g'), data: { ...free('g').data, group: 'x' } },
      free('a'),
    )
    drop(store, ['s', 'g'], inFirstColumn)
    expect(getNote(store, 'g').data.cell).toBeUndefined()

    store.select(['t'])
    lockSelection(store, true)
    drop(store, ['a'], inFirstColumn)
    expect(getNote(store, 'a').data.cell).toBeUndefined()
  })

  it('sorts only the notes of a mixed selection', () => {
    const store = storeWith(
      table('t'),
      shape('s', { x: 2000, y: 0 }),
      free('a'),
    )
    drop(store, ['s', 'a'], inFirstColumn)

    expect(getNote(store, 'a').data.cell?.column).toBe('c1')
    expect(store.get('s')!.data).not.toHaveProperty('cell')
  })

  it('brings a note that lay below the table above it', () => {
    const store = storeWith({ ...table('t'), z: 10 }, free('a'))

    drop(store, ['a'], inFirstColumn)

    expect(getNote(store, 'a').z).toBeGreaterThan(10)
  })
})

describe('columns and rows', () => {
  it('adds a column at the right, named after its place', () => {
    const store = storeWith(table('t'))

    addColumn(store, 't')

    const columns = getTable(store).data.columns
    expect(columns.map((column) => column.name)).toEqual([
      'Column c1',
      'Column c2',
      'Column 3',
    ])
    expect(getTable(store).data.w).toBe(3 * COLUMN_WIDTH)
  })

  it('turns a columns-only table into a grid with the first row, keeping the notes in their columns', () => {
    const store = storeWith(table('t'), free('a'), free('b', 2200))
    drop(store, ['a', 'b'], inFirstColumn)

    addRow(store, 't')

    const [row] = getTable(store).data.rows
    expect(row.name).toBe('Row 1')
    expect(getNote(store, 'a').data.cell).toMatchObject({
      column: 'c1',
      row: row.id,
    })
    expect(getNote(store, 'a').data.x).toBe(ROW_NAME_WIDTH + TABLE_GAP)
    expect(getTable(store).data.w).toBe(ROW_NAME_WIDTH + 2 * COLUMN_WIDTH)
  })

  it('frees the notes of a removed column where they are, and undo puts them back', () => {
    const store = storeWith(table('t'), free('a'))
    drop(store, ['a'], inSecondColumn)
    const place = {
      x: getNote(store, 'a').data.x,
      y: getNote(store, 'a').data.y,
    }

    removeColumn(store, 't', 'c2')

    expect(getTable(store).data.columns.map((column) => column.id)).toEqual([
      'c1',
    ])
    expect(getNote(store, 'a').data.cell).toBeUndefined()
    expect(getNote(store, 'a').data).toMatchObject(place)
    expect(getTable(store).data.w).toBe(COLUMN_WIDTH)

    store.undo()
    expect(getTable(store).data.columns).toHaveLength(2)
    expect(getNote(store, 'a').data.cell?.column).toBe('c2')
  })

  it('keeps the last column', () => {
    const store = storeWith(table('t', ['c1']))

    removeColumn(store, 't', 'c1')

    expect(getTable(store).data.columns).toHaveLength(1)
  })

  it('frees the notes of a removed row, and the last row leaves its notes in their columns', () => {
    const store = storeWith(
      table('t', ['c1', 'c2'], ['r1', 'r2']),
      free('a'),
      free('b', 2200),
    )
    drop(store, ['a'], { x: ROW_NAME_WIDTH + 50, y: TABLE_HEADER + 50 })
    drop(store, ['b'], {
      x: ROW_NAME_WIDTH + 50,
      y: TABLE_HEADER + MIN_ROW_HEIGHT + 50,
    })
    expect(getNote(store, 'b').data.cell?.row).toBe('r2')

    removeRow(store, 't', 'r2')
    expect(getNote(store, 'b').data.cell).toBeUndefined()

    removeRow(store, 't', 'r1')
    expect(getTable(store).data.rows).toEqual([])
    expect(getNote(store, 'a').data.cell).toEqual({
      table: 't',
      column: 'c1',
      order: 0,
    })
    expect(getNote(store, 'a').data.x).toBe(TABLE_GAP)
  })

  it('renames a column on one line, at most 80 characters', () => {
    const store = storeWith(table('t'))

    renamePart(store, 't', 'column', 'c1', '  To\ndo  ')
    expect(getTable(store).data.columns[0].name).toBe('To do')

    renamePart(store, 't', 'column', 'c1', 'x'.repeat(100))
    expect(getTable(store).data.columns[0].name).toHaveLength(80)
  })
})

describe('a table and its notes as one', () => {
  function filled() {
    const store = storeWith(table('t'), free('a'), free('b', 2200))
    drop(store, ['a'], inFirstColumn)
    drop(store, ['b'], inSecondColumn)
    return store
  }

  it('moves its notes with it, and they stay in their cells', () => {
    const store = filled()
    const before = getNote(store, 'b').data

    store.run(() => setCarrying(store, moved(getTable(store), 300, 100)))

    expect(getNote(store, 'b').data).toMatchObject({
      x: before.x + 300,
      y: before.y + 100,
      cell: before.cell,
    })
  })

  it('keeps its notes above it when it is brought to the front', () => {
    const store = filled()
    store.select(['t'])

    bringToFront(store)

    const tableZ = getTable(store).z
    expect(getNote(store, 'a').z).toBeGreaterThan(tableZ)
    expect(getNote(store, 'b').z).toBeGreaterThan(tableZ)
  })

  it('duplicates its notes into the copy of the table', () => {
    const store = filled()
    store.select(['t'])

    duplicateSelection(store)

    const copy = store
      .all()
      .find((element) => element.type === 'table' && element.id !== 't')!
    const copied = store
      .all()
      .filter(
        (element): element is NoteElement =>
          element.type === 'note' && element.data.cell?.table === copy.id,
      )
    expect(copied).toHaveLength(2)
    expect(copied.every((element) => element.z > copy.z)).toBe(true)
  })

  it('deletes its notes with it, and undo brings all back', () => {
    const store = filled()
    store.select(['t'])

    deleteSelection(store)
    expect(store.all()).toEqual([])

    store.undo()
    expect(getNote(store, 'a').data.cell?.table).toBe('t')
    expect(store.all()).toHaveLength(3)
  })

  it('duplicating a single note of a table makes a free note', () => {
    const store = filled()
    store.select(['a'])

    duplicateSelection(store)

    const [copy] = store.selected() as NoteElement[]
    expect(copy.data.cell).toBeUndefined()
  })

  it('writes the laid-out places in the step of the drop, so one undo takes back both', () => {
    const store = storeWith(
      table('t'),
      free('a'),
      free('b', 2200),
      free('c', 2400),
    )
    drop(store, ['a', 'b'], inFirstColumn)
    const high = getTable(store).data.h

    drop(store, ['c'], inFirstColumn)
    expect(getTable(store).data.h).toBeGreaterThan(high)

    store.undo()
    expect(getTable(store).data.h).toBe(high)
    expect(getNote(store, 'c').data.cell).toBeUndefined()
  })
})
