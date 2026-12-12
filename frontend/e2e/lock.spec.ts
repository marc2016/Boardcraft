import type { Page } from '@playwright/test'

import {
  centreOf,
  clickAt,
  drag,
  element,
  history,
  openBoard,
  selectionBar,
} from './board'
import { note, shape, type BoardServer } from './boardServer'
import { expect, test } from './fixtures'

/** Locking elements against accidental changes (#28). */

const BOARD = 'b-sprint'
const badge = (page: Page, id: string) => page.locator(`[data-lock-of="${id}"]`)

function stored(boardServer: BoardServer, id: string) {
  return boardServer.elements(BOARD).find((element) => element.id === id)
}

test('a locked background stays put while the notes on it are framed, deleted and unlocked again', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    shape('bg', { x: 0, y: 0, w: 640, h: 400 }),
    { ...note('n1', { x: 60, y: 60 }), z: 2 },
    { ...note('n2', { x: 300, y: 60 }), z: 3 },
  )
  await openBoard(page)

  // Lock the background from the bar at the selection.
  const corner = await element(page, 'bg').boundingBox()
  const onBackground = {
    x: corner!.x + corner!.width - 30,
    y: corner!.y + corner!.height - 30,
  }
  await clickAt(page, onBackground)
  await selectionBar(page).getByRole('button', { name: 'Lock' }).click()
  await expect.poll(() => stored(boardServer, 'bg')?.data?.locked).toBe(true)
  await expect(badge(page, 'bg')).toBeVisible()

  // A drag that starts on it frames the notes and leaves it where it is.
  const bgBefore = await element(page, 'bg').boundingBox()
  await drag(page, { x: corner!.x + 20, y: corner!.y + 20 }, onBackground)
  await page.keyboard.press('Delete')
  await expect
    .poll(() => boardServer.elements(BOARD).map((e) => e.id))
    .toEqual(['bg'])
  expect(await element(page, 'bg').boundingBox()).toEqual(bgBefore)

  // Delete on the locked background alone does nothing.
  await clickAt(page, onBackground)
  await page.keyboard.press('Delete')
  await expect(element(page, 'bg')).toBeVisible()

  // The badge unlocks it, and undo locks it again.
  await badge(page, 'bg').click()
  await expect
    .poll(() => stored(boardServer, 'bg')?.data?.locked)
    .toBeUndefined()
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect.poll(() => stored(boardServer, 'bg')?.data?.locked).toBe(true)
})

test('a locked note cannot be dragged away', async ({ page, boardServer }) => {
  boardServer.has(BOARD, note('n1', { locked: true }))
  await openBoard(page)
  const from = await centreOf(element(page, 'n1'))

  await drag(page, from, { x: from.x + 200, y: from.y + 100 })

  expect(await centreOf(element(page, 'n1'))).toEqual(from)
  expect(stored(boardServer, 'n1')?.data).toMatchObject({ x: 0, y: 0 })
})
