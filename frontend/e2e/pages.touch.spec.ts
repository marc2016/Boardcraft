import type { Page } from '@playwright/test'

import { accountRow, mockAdministration } from './administration'
import { boardTile, expect, settled, test } from './fixtures'

/** The pages around the board on an emulated phone or tablet, upright and turned. */

async function expectNoSidewaysScroll(page: Page) {
  // A phone widens its layout to fit what is too wide, so the page is measured against the device.
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width)
}

test('the overview fits the window', async ({ page }) => {
  await page.goto('/')
  await expect(boardTile(page, 'Sprint planning')).toBeVisible()
  const menu = page.getByRole('button', { name: 'Menu of Sprint planning' })
  const box = (await menu.boundingBox())!
  expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44)
  await menu.tap()
  await expect(page.getByRole('menuitem', { name: 'Settings' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expectNoSidewaysScroll(page)
})

test('the settings fit the window', async ({ page }) => {
  await page.goto('/settings')
  await expect(
    page.getByRole('heading', { name: 'Settings' }).first(),
  ).toBeVisible()
  await expectNoSidewaysScroll(page)
})

test('a focused field stays above the keyboard', async ({ page }) => {
  await page.goto('/settings')
  const field = page.locator('input[type="password"]').last()
  await field.scrollIntoViewIfNeeded()
  await field.tap()
  await expect(field).toBeFocused()

  // Chromium opens no keyboard when emulating: a window that loses its lower part does the same.
  const { width, height } = page.viewportSize()!
  await page.setViewportSize({ width, height: Math.round(height * 0.5) })

  await expect(field).toBeInViewport()
})

test.describe('administration', () => {
  test.use({ account: 'administrator' })
  test('fits the window', async ({ page }) => {
    await mockAdministration(page)
    await page.goto('/admin/accounts')
    await expect(accountRow(page, 'Grace Hopper')).toBeVisible()
    await page
      .getByRole('button', { name: 'More actions for Grace Hopper' })
      .tap()
    await expect(page.getByRole('menuitem')).toHaveCount(5)
    await settled(page)
    for (const item of await page.getByRole('menuitem').all()) {
      // At a fractional position the box comes out a rounding error (about
      // 0.00003 px) short of 44; a hundredth of a pixel covers that.
      expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(43.99)
    }
    await page.keyboard.press('Escape')
    await expectNoSidewaysScroll(page)
  })
})
