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

/** Stacks of sticky notes (#41). */

const BOARD = 'b-sprint'

function stored(boardServer: BoardServer, id: string) {
  return boardServer.elements(BOARD).find((element) => element.id === id)
}

const empty = (page: Page) => ({
  x: middle(page).x - 300,
  y: middle(page).y - 200,
})

test('a note dropped on a note makes a stack that moves as one, shows its count and spreads out', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, note('a', { x: 0, y: 0 }), note('b', { x: 260, y: 0 }))
  await openBoard(page)

  // Drop b on a.
  const a = await centreOf(element(page, 'a'))
  const b = await centreOf(element(page, 'b'))
  await drag(page, b, a)
  await expect.poll(() => stored(boardServer, 'b')?.data?.stacked).toBe(true)
  expect(stored(boardServer, 'b')?.data?.x).toBe(0)
  expect(stored(boardServer, 'a')?.data?.group).toBe(
    stored(boardServer, 'b')?.data?.group,
  )
  await expect(page.locator('[data-slot="stack-count"]')).toHaveText('2')

  // The stack moves as one.
  await clickAt(page, empty(page))
  await drag(page, a, { x: a.x, y: a.y + 120 })
  await expect.poll(() => stored(boardServer, 'a')?.data?.y).toBe(120)
  expect(stored(boardServer, 'b')?.data?.y).toBe(120)

  // Spread out from the selection bar.
  await selectionBar(page).getByRole('button', { name: 'Spread out' }).click()
  await expect
    .poll(() => stored(boardServer, 'b')?.data?.stacked)
    .toBeUndefined()
  expect(stored(boardServer, 'a')?.data?.x).not.toBe(
    stored(boardServer, 'b')?.data?.x,
  )
  await expect(page.locator('[data-slot="stack-count"]')).toHaveCount(0)

  // Undo piles them up again.
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect.poll(() => stored(boardServer, 'b')?.data?.stacked).toBe(true)
})

test('notes are stacked from the selection bar and the top one is pulled off', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    note('a', { x: 0, y: 0 }),
    note('b', { x: 260, y: 0 }),
    note('c', { x: 520, y: 0 }),
  )
  await openBoard(page)
  await canvas(page).focus()
  await page.keyboard.press('ControlOrMeta+a')
  await selectionBar(page).getByRole('button', { name: 'Stack' }).click()
  await expect.poll(() => stored(boardServer, 'c')?.data?.x).toBe(0)
  await expect(page.locator('[data-slot="stack-count"]')).toHaveText('3')

  // A second click picks the top note alone, which is dragged off the stack.
  const top = await centreOf(element(page, 'c'))
  await clickAt(page, top)
  await drag(page, top, { x: top.x + 300, y: top.y })
  await expect
    .poll(() => stored(boardServer, 'c')?.data?.stacked)
    .toBeUndefined()
  expect(stored(boardServer, 'a')?.data?.stacked).toBe(true)
  await expect(page.locator('[data-slot="stack-count"]')).toHaveText('2')
})
