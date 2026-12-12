import type { Page } from '@playwright/test'

import { clickAt, element, openBoard, selectionBar } from './board'
import { parking } from './boardServer'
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

const lot = (page: Page, id: string) =>
  page.locator(`[data-parking-of="${id}"]`)
const count = (page: Page, id: string) =>
  lot(page, id).locator('[data-slot="parking-count"]')
const parked = (page: Page, id: string) =>
  lot(page, id).locator('[data-slot="parked"]')

test.describe('a parking lot shared by two people', () => {
  test('both park, see each other and the count, and the owner empties it', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, parking('p'))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await expect(element(page, 'p')).toContainText('Done')
    await expect(count(page, 'p')).toHaveText('0 of 2 done')
    await expect(lot(page, 'p')).toContainText('Nobody parked yet')

    // Grace parks with a tap on the button; Ada sees her cursor and the count.
    await lot(other, 'p').getByRole('button', { name: 'Park me' }).click()
    await expect(parked(page, 'p')).toHaveText(['Grace Hopper'])
    await expect(count(page, 'p')).toHaveText('1 of 2 done')
    await expect(
      lot(other, 'p').getByRole('button', { name: 'Unpark me' }),
    ).toBeVisible()

    // Ada parks with the keyboard.
    await lot(page, 'p').getByRole('button', { name: 'Park me' }).focus()
    await page.keyboard.press('Enter')
    await expect(count(other, 'p')).toHaveText('2 of 2 done')
    await expect(parked(other, 'p')).toHaveText(['You', 'Ada Lovelace'])
    await expect(lot(other, 'p')).not.toContainText('Nobody parked yet')

    // One's own cursor lies wholly inside the bay, so its ring is not cut off.
    const bay = await lot(other, 'p').getByRole('list').boundingBox()
    const mine = await parked(other, 'p').first().boundingBox()
    expect(mine!.x).toBeGreaterThan(bay!.x)
    expect(mine!.y).toBeGreaterThan(bay!.y)

    // Grace leaves: her cursor stays, faded, and she no longer counts.
    await other.goto('/')
    await expect(count(page, 'p')).toHaveText('1 of 1 done')
    await expect(
      lot(page, 'p').locator('[data-person="Grace Hopper"][data-away]'),
    ).toBeVisible()

    // Ada, the owner, empties the lot from the selection.
    await clickAt(
      page,
      await lot(page, 'p')
        .boundingBox()
        .then((box) => ({
          x: box!.x + box!.width - 30,
          y: box!.y + box!.height / 2,
        })),
    )
    await selectionBar(page).getByRole('button', { name: 'Unpark all' }).click()
    await expect(parked(page, 'p')).toHaveCount(0)
    await expect(count(page, 'p')).toHaveText('0 of 1 done')
  })
})
