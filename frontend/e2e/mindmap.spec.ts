import type { Page } from '@playwright/test'

import {
  boxOf,
  centreOf,
  clickAt,
  drag,
  elements,
  history,
  openBoard,
  overlap,
  withoutSnapping,
} from './board'
import { expect, grace, mockBackend, test as base } from './fixtures'

const BOARD = 'b-roadmap'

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

const topic = (page: Page, text: string) =>
  elements(page, 'topic').filter({ hasText: text })

test.describe('mind maps', () => {
  test('are typed with the keys, lay themselves out, fold and move for both people', async ({
    page,
    other,
  }) => {
    await withoutSnapping(page)
    await withoutSnapping(other)
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.keyboard.press('m')
    await clickAt(page, { x: 720, y: 450 })
    await page.keyboard.type('Trip')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Food')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Pasta')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Pizza')
    await page.keyboard.press('Escape')
    await clickAt(page, await centreOf(topic(page, 'Trip')))
    await page.keyboard.press('Tab')
    await page.keyboard.type('Route')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Beach with a long name that wraps')
    await page.keyboard.press('Escape')

    await expect(elements(page, 'topic')).toHaveCount(6)
    await expect(page.locator('[data-slot="branch-lines"] path')).toHaveCount(5)
    // No two topics overlap.
    const boxes = await Promise.all(
      (await elements(page, 'topic').all()).map((one) => boxOf(one)),
    )
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(overlap(boxes[i], boxes[j])).toBe(false)
      }
    }
    await page.screenshot({ path: 'test-results/mind-map.png' })

    // Grace sees the same map.
    await expect(elements(other, 'topic')).toHaveCount(6)
    await expect(topic(other, 'Pizza')).toBeVisible()

    // Ada folds Food; Pasta and Pizza are gone for both.
    const fold = page.locator('[data-topic-control="fold"]').first()
    await clickAt(page, await centreOf(fold.locator('circle')))
    await expect(elements(page, 'topic')).toHaveCount(4)
    await expect(elements(other, 'topic')).toHaveCount(4)
    await history(page).getByRole('button', { name: 'Undo' }).click()
    await expect(elements(other, 'topic')).toHaveCount(6)

    // Grace drags the whole map by its centre; the branches come along.
    const pizzaBefore = await centreOf(topic(page, 'Pizza'))
    const centre = await centreOf(topic(other, 'Trip'))
    await drag(other, centre, { x: centre.x - 100, y: centre.y + 60 })
    await expect
      .poll(async () => (await centreOf(topic(page, 'Pizza'))).x)
      .toBeCloseTo(pizzaBefore.x - 100, 0)
    await page.screenshot({ path: 'test-results/mind-map-moved.png' })
  })
})
