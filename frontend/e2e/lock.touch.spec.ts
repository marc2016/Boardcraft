import { boxOf, centreOf, element, openBoard } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'
import { tap } from './touch'

/** The lock of an element by finger (#28). */

test('a tapped locked note shows a lock that a finger can hit and that unlocks it', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    'b-sprint',
    note('n1', { x: 0, y: 0, w: 120, h: 120, locked: true }),
  )
  await openBoard(page)

  await tap(page, await centreOf(element(page, 'n1')))

  const badge = page.locator('[data-lock-of="n1"]')
  await expect(badge).toBeVisible()
  const box = await boxOf(badge)
  expect(box.width).toBeGreaterThanOrEqual(44)
  expect(box.height).toBeGreaterThanOrEqual(44)

  await tap(page, await centreOf(badge))
  await expect
    .poll(() => boardServer.elements('b-sprint')[0]?.data?.locked)
    .toBeUndefined()
})
