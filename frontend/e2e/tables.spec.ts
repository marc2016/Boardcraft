import {
  canvas,
  centreOf,
  clickAt,
  drag,
  element,
  history,
  middle,
  openBoard,
  withoutSnapping,
} from './board'
import { note, type BoardServer } from './boardServer'
import { expect, test } from './fixtures'

/** Tables that sticky notes are sorted into (#188). */

const BOARD = 'b-sprint'

const tables = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).filter((element) => element.type === 'table')

type Part = { id: string; name: string }
type Data = {
  x: number
  y: number
  columns: Part[]
  rows: Part[]
  cell?: { table: string; column: string; order: number }
}

/** The data of a stored element, as far as these tests read it. */
const stored = (boardServer: BoardServer, id: string): Data =>
  (boardServer.elements(BOARD).find((element) => element.id === id)?.data ??
    {}) as unknown as Data

test('places a table, names a column, sorts notes in and out, and adds and removes columns', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    note('a', { x: -400, y: 260, w: 144, h: 144, text: 'First' }),
    note('b', { x: -200, y: 260, w: 144, h: 144, text: 'Second' }),
  )
  await openBoard(page)
  const origin = middle(page)

  // G and a click place a table with two columns, its top left at the click.
  await canvas(page).focus()
  await page.keyboard.press('g')
  await clickAt(page, { x: origin.x - 300, y: origin.y - 250 })
  await expect.poll(() => tables(boardServer).length).toBe(1)
  const table = tables(boardServer)[0]
  const { columns, rows } = stored(boardServer, table.id)
  expect(columns.map((column) => column.name)).toEqual(['Column 1', 'Column 2'])
  expect(rows).toEqual([])
  await page.screenshot({ path: 'test-results/table-new.png' })

  // A double click on the name of the first column opens it for typing.
  const box = (await element(page, table.id).boundingBox())!
  await page.mouse.dblclick(box.x + 60, box.y + 24)
  await expect(page.getByRole('textbox', { name: 'Column name' })).toBeFocused()
  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.type('To do')
  await page.keyboard.press('Enter')
  await expect
    .poll(() => stored(boardServer, table.id).columns[0].name)
    .toBe('To do')

  // Two notes dragged into the second column are sorted into it.
  const second = { x: box.x + box.width * 0.75, y: box.y + box.height * 0.6 }
  await drag(page, await centreOf(element(page, 'a')), second)
  await drag(page, await centreOf(element(page, 'b')), second)
  await expect
    .poll(() => stored(boardServer, 'b').cell)
    .toMatchObject({ table: table.id, column: columns[1].id, order: 1 })
  expect(stored(boardServer, 'a').cell).toMatchObject({ order: 0 })
  await page.screenshot({ path: 'test-results/table-notes.png' })

  // Moving the table moves its notes.
  const before = stored(boardServer, 'a')
  await drag(
    page,
    { x: box.x + 60, y: box.y + 10 },
    { x: box.x + 60, y: box.y - 90 },
  )
  await expect.poll(() => stored(boardServer, 'a').y).toBe(before.y - 100)

  // A note let go outside the table leaves it.
  await drag(page, await centreOf(element(page, 'b')), {
    x: origin.x + 450,
    y: origin.y + 300,
  })
  await expect.poll(() => stored(boardServer, 'b').cell).toBeUndefined()

  // Plus adds a column; minus removes the second one and leaves its note on the board.
  await clickAt(page, await centreOf(element(page, table.id)))
  await page.locator('[data-table-control="add-column"]').click()
  await expect.poll(() => stored(boardServer, table.id).columns.length).toBe(3)
  await page
    .locator(
      `[data-table-control="remove-column"][data-part="${columns[1].id}"]`,
    )
    .click()
  await expect.poll(() => stored(boardServer, table.id).columns.length).toBe(2)
  await expect.poll(() => stored(boardServer, 'a').cell).toBeUndefined()

  // Undo brings the column back with its note.
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect
    .poll(() => stored(boardServer, 'a').cell)
    .toMatchObject({ column: columns[1].id })
})

test('the first row turns the columns into a grid, and Enter and Tab go through the names', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  const column = (id: string, name: string) => ({ id, name })
  boardServer.has(
    BOARD,
    {
      id: 't',
      type: 'table',
      z: 1,
      version: 1,
      data: {
        x: -340,
        y: -200,
        w: 672,
        h: 224,
        columns: [column('c1', 'Now'), column('c2', 'Later')],
        rows: [],
        color: 'blue',
      },
    },
    note('a', {
      x: -324,
      y: -152,
      w: 144,
      h: 144,
      text: 'Sorted',
      cell: { table: 't', column: 'c1', order: 0 },
    }),
  )
  await openBoard(page)

  await clickAt(page, await centreOf(element(page, 't')))
  await page.locator('[data-table-control="add-row"]').click()
  await expect.poll(() => stored(boardServer, 't').rows.length).toBe(1)
  const [row] = stored(boardServer, 't').rows
  expect(row.name).toBe('Row 1')
  await expect
    .poll(() => stored(boardServer, 'a').cell)
    .toMatchObject({ column: 'c1', row: row.id })
  await page.locator('[data-table-control="add-row"]').click()
  await expect.poll(() => stored(boardServer, 't').rows.length).toBe(2)
  await page.screenshot({ path: 'test-results/table-grid.png' })

  // Enter opens the first name; Tab goes on to the next one.
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'Column name' })).toHaveValue(
    'Now',
  )
  await page.keyboard.press('Tab')
  await page.keyboard.type('Soon')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('textbox', { name: 'Row name' })).toBeFocused()
  await page.keyboard.type('Team A')
  await page.keyboard.press('Escape')
  await expect
    .poll(() => stored(boardServer, 't').columns.map((part) => part.name))
    .toEqual(['Now', 'Soon'])
  expect(stored(boardServer, 't').rows[0].name).toBe('Team A')
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Table with' }),
  ).toContainText('Team A')
})
