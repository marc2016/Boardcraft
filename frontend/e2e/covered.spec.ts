import { centreOf, clickAt, element, openBoard } from './board'
import { note, parking, timer } from './boardServer'
import { expect, test } from './fixtures'

/**
 * Buttons and texts that elements show above the board hide under what is put
 * on top of them (#405): they neither show through nor can be pressed through.
 */

const BOARD = 'b-sprint'

test('a note on a timer and on a parking lot hides their buttons until it goes', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    timer('t', { x: -400, y: 0, label: 'Break' }),
    parking('p', { x: 0, y: 0 }),
    { ...note('over-t', { x: -380, y: 20 }), z: 2 },
    { ...note('over-p', { x: 60, y: 10 }), z: 2 },
    // A note beside them hides nothing.
    { ...note('beside', { x: 400, y: 0 }), z: 3 },
  )
  await openBoard(page, BOARD)
  await expect(element(page, 'beside')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start Break' })).toHaveCount(0)
  await expect(page.locator('[data-parking-of="p"]')).toHaveCount(0)

  for (const id of ['over-t', 'over-p']) {
    await clickAt(page, await centreOf(element(page, id)))
    await page.keyboard.press('Delete')
  }
  await expect(page.getByRole('button', { name: 'Start Break' })).toBeVisible()
  await expect(
    page.locator('[data-parking-of="p"] [data-slot="parking-empty"]'),
  ).toBeVisible()
})

test('a timer on top of a note keeps its buttons', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    { ...note('under', { x: 20, y: 20 }), z: 1 },
    { ...timer('t', { label: 'Break' }), z: 2 },
  )
  await openBoard(page, BOARD)
  await expect(page.getByRole('button', { name: 'Start Break' })).toBeVisible()
})
