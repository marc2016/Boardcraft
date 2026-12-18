import type { Page } from '@playwright/test'

import { drag, openBoard, tool, withoutSnapping } from './board'
import { expect, grace, mockBackend, test as base } from './fixtures'

/** Anonymous areas (#322): pointers inside are not shown to the others. */

const BOARD = 'b-sprint'

/** A second browser on the same boards, in which Grace is signed in. */
const test = base.extend<{ other: Page }>({
  other: async ({ browser, baseURL, boardServer }, provide) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
    })
    const other = await context.newPage()
    await mockBackend(other, {
      boardServer,
      as: { ...grace, email: 'grace@example.com' },
    })
    await provide(other)
    await context.close()
  },
})

const pointerOf = (page: Page, name: string) =>
  page.locator(`[data-slot="remote-cursor"][data-person="${name}"]`)

test('a pointer inside an anonymous area is hidden from the others', async ({
  page,
  other,
  boardServer,
}) => {
  await withoutSnapping(page)
  await openBoard(page, BOARD)
  await openBoard(other, BOARD)

  await tool(page, 'Anonymous area').click()
  await drag(page, { x: 200, y: 150 }, { x: 900, y: 700 })
  await expect
    .poll(() =>
      boardServer
        .elements(BOARD)
        .filter(
          (element) =>
            element.type === 'room' && element.data?.anonymous === true,
        ),
    )
    .toHaveLength(1)
  await expect(page.getByText('Anonymous area', { exact: true })).toHaveCount(1)

  // Both see the empty board at the same place: the area lies from (200, 150) to (900, 700).
  const outside = { x: 1000, y: 400 }
  const inside = { x: 550, y: 400 }

  // Grace moves outside the area: Ada sees her pointer.
  await other.mouse.move(outside.x, outside.y)
  await other.mouse.move(outside.x + 10, outside.y, { steps: 2 })
  await expect(pointerOf(page, 'Grace Hopper')).toBeVisible()

  // Into the area: the pointer is gone, also while she moves on in it.
  await other.mouse.move(inside.x, inside.y, { steps: 4 })
  await other.mouse.move(inside.x + 40, inside.y + 30, { steps: 4 })
  await expect(pointerOf(page, 'Grace Hopper')).toHaveCount(0)
  await other.waitForTimeout(300)
  await expect(pointerOf(page, 'Grace Hopper')).toHaveCount(0)

  // Out again: it is back.
  await other.mouse.move(outside.x, outside.y, { steps: 4 })
  await expect(pointerOf(page, 'Grace Hopper')).toBeVisible()
})
