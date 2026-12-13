import { describe, expect, it } from 'vitest'

import { note, table } from '@/test/elements'

import type { NoteCell, NoteElement } from './model'
import {
  cellAt,
  COLUMN_WIDTH,
  copiedCell,
  MIN_ROW_HEIGHT,
  partAt,
  ROW_NAME_WIDTH,
  slotAt,
  TABLE_GAP,
  TABLE_HEADER,
  tableLayout,
  tableWrites,
} from './tableLayout'

const SIZE = 144

function inCell(
  id: string,
  cell: Omit<NoteCell, 'table'>,
  size: { w?: number; h?: number } = {},
): NoteElement {
  return note(id, {
    w: size.w ?? SIZE,
    h: size.h ?? SIZE,
    cell: { table: 't', ...cell },
  })
}

describe('the layout of a table', () => {
  it('has two columns of two notes and one row of one note when it is new', () => {
    const layout = tableLayout(table('t'), [])

    expect(layout.w).toBe(2 * COLUMN_WIDTH)
    expect(layout.h).toBe(TABLE_HEADER + MIN_ROW_HEIGHT)
    expect(COLUMN_WIDTH).toBe(2 * SIZE + 3 * TABLE_GAP)
    expect(layout.cells.map((cell) => cell.column)).toEqual(['c1', 'c2'])
  })

  it('flows five notes of a column of two in three lines, in their order', () => {
    const notes = [4, 2, 0, 3, 1].map((order) =>
      inCell(`n${order}`, { column: 'c1', order }),
    )

    const layout = tableLayout(table('t'), notes)
    const places = layout.cells[0].notes

    expect(places.map((place) => place.id)).toEqual([
      'n0',
      'n1',
      'n2',
      'n3',
      'n4',
    ])
    const line = SIZE + TABLE_GAP
    expect(places.map((place) => [place.x, place.y])).toEqual([
      [TABLE_GAP, TABLE_HEADER + TABLE_GAP],
      [TABLE_GAP + line, TABLE_HEADER + TABLE_GAP],
      [TABLE_GAP, TABLE_HEADER + TABLE_GAP + line],
      [TABLE_GAP + line, TABLE_HEADER + TABLE_GAP + line],
      [TABLE_GAP, TABLE_HEADER + TABLE_GAP + 2 * line],
    ])
    // A columns-only table grows downwards with its fullest column.
    expect(layout.h).toBe(TABLE_HEADER + TABLE_GAP + 3 * line)
  })

  it('makes every cell of a row as high as the highest, and later rows start below it', () => {
    const notes = [0, 1, 2].map((order) =>
      inCell(`n${order}`, { column: 'c2', row: 'r1', order }),
    )

    const layout = tableLayout(table('t', ['c1', 'c2'], ['r1', 'r2']), notes)
    const high = TABLE_GAP + 2 * (SIZE + TABLE_GAP)

    expect(layout.rows).toEqual([
      { id: 'r1', y: TABLE_HEADER, h: high },
      { id: 'r2', y: TABLE_HEADER + high, h: MIN_ROW_HEIGHT },
    ])
    expect(layout.cells.map((cell) => cell.box.h)).toEqual([
      high,
      high,
      MIN_ROW_HEIGHT,
      MIN_ROW_HEIGHT,
    ])
    expect(layout.w).toBe(ROW_NAME_WIDTH + 2 * COLUMN_WIDTH)
    expect(layout.cells[0].box.x).toBe(ROW_NAME_WIDTH)
  })

  it('shrinks back to one note when the notes are gone', () => {
    expect(tableLayout(table('t', ['c1'], ['r1']), []).rows[0].h).toBe(
      MIN_ROW_HEIGHT,
    )
  })

  it('gives a note wider than the column a line of its own and widens nothing', () => {
    const notes = [
      inCell('a', { column: 'c1', order: 0 }, { w: 100 }),
      inCell('wide', { column: 'c1', order: 1 }, { w: 500 }),
    ]

    const layout = tableLayout(table('t'), notes)

    expect(layout.w).toBe(2 * COLUMN_WIDTH)
    expect(layout.cells[0].notes[1]).toMatchObject({
      x: TABLE_GAP,
      y: TABLE_HEADER + TABLE_GAP + SIZE + TABLE_GAP,
    })
  })

  it('leaves out notes of a column or row that is not there', () => {
    const notes = [
      inCell('gone', { column: 'nope', order: 0 }),
      inCell('rowless', { column: 'c1', row: 'r1', order: 0 }),
    ]

    const layout = tableLayout(table('t'), notes)

    expect(layout.cells.flatMap((cell) => cell.notes)).toEqual([])
  })
})

describe('finding cells, slots and names', () => {
  const notes = [0, 1, 2].map((order) =>
    inCell(`n${order}`, { column: 'c1', order }),
  )
  const layout = tableLayout(table('t'), notes)

  it('finds the cell under a point, and none in the header', () => {
    expect(cellAt(layout, { x: COLUMN_WIDTH + 5, y: 100 })?.column).toBe('c2')
    expect(cellAt(layout, { x: 5, y: 10 })).toBeUndefined()
  })

  it('puts a drop before the note it lies before in reading order', () => {
    const cell = layout.cells[0]
    const first = cell.notes[0]
    expect(slotAt(cell, { x: first.x + 10, y: first.y + 10 })).toBe(0)
    expect(slotAt(cell, { x: first.x + SIZE - 10, y: first.y + 10 })).toBe(1)
    expect(slotAt(cell, { x: 10, y: 10_000 })).toBe(3)
    // The dropped notes themselves are not counted.
    expect(slotAt(cell, { x: 10, y: 10_000 }, new Set(['n0', 'n1']))).toBe(1)
  })

  it('finds the name of a column in the header and of a row at the left', () => {
    const rowed = table('t', ['c1', 'c2'], ['r1'])
    const rowedLayout = tableLayout(rowed, [])
    expect(
      partAt(rowed, rowedLayout, {
        x: ROW_NAME_WIDTH + COLUMN_WIDTH + 5,
        y: 10,
      }),
    ).toEqual({
      kind: 'column',
      id: 'c2',
    })
    expect(partAt(rowed, rowedLayout, { x: 10, y: TABLE_HEADER + 10 })).toEqual(
      {
        kind: 'row',
        id: 'r1',
      },
    )
    expect(
      partAt(rowed, rowedLayout, {
        x: ROW_NAME_WIDTH + 10,
        y: TABLE_HEADER + 10,
      }),
    ).toBeUndefined()
  })
})

describe('writing the layout', () => {
  it('writes the size of the table and notes that are not at their place, and nothing a second time', () => {
    const notes = [inCell('a', { column: 'c2', order: 0 })]
    const writes = tableWrites(table('t'), notes)

    expect(writes.map((element) => element.id).sort()).toEqual(['a', 't'])
    const laid = writes.find((element) => element.id === 't')!
    const moved = writes.find((element) => element.id === 'a') as NoteElement
    expect(tableWrites(laid as ReturnType<typeof table>, [moved])).toEqual([])
  })
})

describe('copies of notes', () => {
  it('keep the cell in the copy of the table, and lose it without the table', () => {
    const original = inCell('a', { column: 'c1', order: 2 })

    expect(copiedCell(original, new Map([['t', 't2']])).data.cell).toEqual({
      table: 't2',
      column: 'c1',
      order: 2,
    })
    expect(copiedCell(original, new Map()).data.cell).toBeUndefined()
  })
})
