import type { Page } from '@playwright/test'

import { openBoard } from './board'
import { expect, test } from './fixtures'

/** Moving and resizing the chat and the assistant panel (#357). */

const BOARD = 'b-roadmap'

const panel = (page: Page) => page.getByRole('complementary', { name: 'Chat' })

async function box(page: Page) {
  const found = await panel(page).boundingBox()
  if (found === null) {
    throw new Error('The chat is not shown.')
  }
  return found
}

test('the chat moves, resizes, is remembered and goes back to the edge', async ({
  page,
}) => {
  await openBoard(page, BOARD)
  await page.locator('[data-slot="chat-button"]').click()
  await expect(panel(page)).toBeVisible()
  const docked = await box(page)

  // Dragging the grip moves the panel.
  const grip = panel(page).getByRole('button', { name: 'Move panel' })
  const at = await grip.boundingBox()
  await page.mouse.move(at!.x + at!.width / 2, at!.y + at!.height / 2)
  await page.mouse.down()
  await page.mouse.move(at!.x - 400, at!.y + 100, { steps: 5 })
  await page.mouse.up()
  const moved = await box(page)
  expect(Math.round(moved.x)).toBe(Math.round(docked.x - 400 - at!.width / 2))
  expect(Math.round(moved.width)).toBe(Math.round(docked.width))

  // The corner makes it larger; the keyboard too.
  const corner = panel(page).getByRole('button', { name: 'Resize panel' })
  const c = await corner.boundingBox()
  await page.mouse.move(c!.x + c!.width / 2, c!.y + c!.height / 2)
  await page.mouse.down()
  await page.mouse.move(c!.x + 150, c!.y + 50, { steps: 5 })
  await page.mouse.up()
  const larger = await box(page)
  expect(larger.width).toBeGreaterThan(moved.width + 100)
  await corner.focus()
  await page.keyboard.press('ArrowRight')
  expect(Math.round((await box(page)).width)).toBe(
    Math.round(larger.width) + 16,
  )

  // It stays inside a smaller window.
  await page.setViewportSize({ width: 900, height: 700 })
  await expect
    .poll(async () => {
      const inside = await box(page)
      return inside.x + inside.width <= 900 && inside.y + inside.height <= 700
    })
    .toBe(true)
  await page.setViewportSize({ width: 1440, height: 900 })

  // After a reload it is where it was.
  const before = await box(page)
  await page.reload()
  await page.locator('[data-slot="chat-button"]').click()
  const after = await box(page)
  expect(Math.round(after.x)).toBe(Math.round(before.x))
  expect(Math.round(after.width)).toBe(Math.round(before.width))

  // Back to the edge.
  await panel(page).getByRole('button', { name: 'Back to the edge' }).click()
  const back = await box(page)
  expect(Math.round(back.x)).toBe(Math.round(docked.x))
  expect(Math.round(back.width)).toBe(Math.round(docked.width))
  await expect(
    panel(page).getByRole('button', { name: 'Back to the edge' }),
  ).toHaveCount(0)
})

test('on a phone the chat covers the screen and does not move', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 800 })
  await openBoard(page, BOARD)
  await page.locator('[data-slot="chat-button"]').click()
  await expect(panel(page)).toBeVisible()
  await expect(
    panel(page).getByRole('button', { name: 'Move panel' }),
  ).toHaveCount(0)
  const covered = await box(page)
  expect(covered.width).toBe(390)
})
