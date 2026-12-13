import { boxOf, centreOf, element, openBoard } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'
import { swipe, tap } from './touch'

/** Tables by finger (#188). */

test('a finger sorts a note into a cell and adds a row with a plus big enough for it', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    'b-sprint',
    {
      id: 't',
      type: 'table',
      z: 1,
      version: 1,
      data: {
        x: -168,
        y: -240,
        w: 336,
        h: 224,
        columns: [{ id: 'c1', name: 'Now' }],
        rows: [],
        color: 'blue',
      },
    },
    note('a', { x: -72, y: 80, w: 144, h: 144, z: 2 }),
  )
  await openBoard(page)
  const before = await boxOf(element(page, 't'))

  // Let go over the left half of the cell, below the header.
  await swipe(page, await centreOf(element(page, 'a')), {
    x: before.x + before.width * 0.3,
    y: before.y + before.height * 0.7,
  })
  await expect
    .poll(
      () =>
        boardServer.elements('b-sprint').find((e) => e.id === 'a')?.data?.cell,
    )
    .toMatchObject({ table: 't', column: 'c1' })

  // The tap right after a moving finger lets go can be swallowed by a fling: wait it out.
  await page.waitForTimeout(600)
  const table = await boxOf(element(page, 't'))
  // Right of the note, in the cell: the bar of the selected note covers the header.
  await tap(page, {
    x: table.x + table.width * 0.88,
    y: table.y + table.height * 0.8,
  })
  await expect(page.locator('[data-table-control]').first()).toBeAttached()
  const plus = page.locator('[data-table-control="add-row"]')
  await expect(plus).toBeVisible()
  const box = await boxOf(plus)
  expect(box.width).toBeGreaterThanOrEqual(28)
  await tap(page, await centreOf(plus))
  await expect
    .poll(
      () =>
        (
          boardServer.elements('b-sprint').find((e) => e.id === 't')?.data
            ?.rows as unknown[]
        )?.length,
    )
    .toBe(1)
})
