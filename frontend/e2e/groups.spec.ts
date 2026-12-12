import type { Page } from '@playwright/test'

import {
  canvas,
  centreOf,
  clickAt,
  drag,
  element,
  history,
  openBoard,
  selectionBar,
  middle,
  withoutSnapping,
} from './board'
import { note, type BoardServer } from './boardServer'
import { expect, test } from './fixtures'

/** Grouping and rotating elements (#7). */

const BOARD = 'b-sprint'

function stored(boardServer: BoardServer, id: string) {
  return boardServer.elements(BOARD).find((element) => element.id === id)
}

/** A place on the empty board above the notes. */
const empty = (page: Page) => ({
  x: middle(page).x - 200,
  y: middle(page).y - 150,
})

const selected = (page: Page) => page.locator('[data-slot="selection-frame"]')

test('a group is picked, moved and copied as one, and opened to change one note', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    note('a', { x: 0, y: 0 }),
    note('b', { x: 220, y: 0 }),
    note('c', { x: 440, y: 0 }),
  )
  await openBoard(page)
  await canvas(page).focus()

  await page.keyboard.press('ControlOrMeta+a')
  await page.keyboard.press('ControlOrMeta+g')
  await expect.poll(() => stored(boardServer, 'a')?.data?.group).toBeTruthy()
  const group = stored(boardServer, 'a')?.data?.group
  expect(stored(boardServer, 'b')?.data?.group).toBe(group)
  expect(stored(boardServer, 'c')?.data?.group).toBe(group)

  // A click on the empty board and then on one note picks the whole group, and a drag moves it.
  await clickAt(page, empty(page))
  const from = await centreOf(element(page, 'b'))
  await drag(page, from, { x: from.x, y: from.y + 100 })
  await expect.poll(() => stored(boardServer, 'a')?.data?.y).toBe(100)
  expect(stored(boardServer, 'c')?.data?.y).toBe(100)

  // A copy is a group of its own.
  await page.keyboard.press('ControlOrMeta+d')
  await expect.poll(() => boardServer.elements(BOARD).length).toBe(6)
  const copies = boardServer
    .elements(BOARD)
    .filter((element) => !['a', 'b', 'c'].includes(element.id))
  expect(new Set(copies.map((copy) => copy.data?.group)).size).toBe(1)
  expect(copies[0].data?.group).not.toBe(group)
  // The copies are selected as their group, and go together.
  await page.keyboard.press('Delete')
  await expect.poll(() => boardServer.elements(BOARD).length).toBe(3)

  // A second click on a note of the selected group picks it alone; Delete takes only it.
  await clickAt(page, empty(page))
  const b = await centreOf(element(page, 'b'))
  await clickAt(page, b)
  // Apart enough not to be a double click, which edits the text.
  await page.waitForTimeout(600)
  await clickAt(page, b)
  await expect(page.locator('[data-slot="open-group"]')).toBeVisible()
  await page.keyboard.press('Delete')
  await expect(element(page, 'b')).toHaveCount(0)
  await expect(element(page, 'a')).toBeVisible()
  await expect(element(page, 'c')).toBeVisible()

  // Ungrouping from the bar.
  await clickAt(page, await centreOf(element(page, 'a')))
  await selectionBar(page).getByRole('button', { name: 'Ungroup' }).click()
  await expect.poll(() => stored(boardServer, 'a')?.data?.group).toBeUndefined()
  expect(stored(boardServer, 'c')?.data?.group).toBeUndefined()
})

test('a note is turned with its handle, straightened from the menu, and turned back by undo', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n', { x: 0, y: 0, text: 'Tilted' }))
  await openBoard(page)

  const centre = await centreOf(element(page, 'n'))
  await clickAt(page, centre)
  const handle = await centreOf(page.locator('[data-handle="rotate"]'))
  // A quarter turn clockwise around the note's centre; near the quarter it snaps.
  const to = {
    x: centre.x - (handle.y - centre.y),
    y: centre.y + (handle.x - centre.x),
  }
  await drag(page, handle, to)
  await expect.poll(() => stored(boardServer, 'n')?.data?.rotation).toBe(90)
  await expect(selected(page)).toHaveCount(1)
  // The note is still hit where it is drawn and keeps its place.
  expect(stored(boardServer, 'n')!.data).toMatchObject({ x: 0, y: 0 })

  await element(page, 'n').click({
    button: 'right',
    position: { x: 80, y: 80 },
  })
  await page.getByRole('menuitem', { name: 'Straighten' }).click()
  await expect
    .poll(() => stored(boardServer, 'n')?.data?.rotation)
    .toBeUndefined()

  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect.poll(() => stored(boardServer, 'n')?.data?.rotation).toBe(90)
})
