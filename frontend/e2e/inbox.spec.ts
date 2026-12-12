import type { Page } from '@playwright/test'

import { element, elements, openBoard, tool } from './board'
import { inbox } from './boardServer'
import { expect, grace, mockBackend, test as base } from './fixtures'

const BOARD = 'b-roadmap'

/** A second browser on the same boards, in which Grace is signed in as a viewer. */
const test = base.extend<{ viewer: Page }>({
  viewer: async ({ browser, baseURL, boardServer }, provide) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
    })
    const viewer = await context.newPage()
    await mockBackend(viewer, {
      boardServer,
      as: { ...grace, email: 'grace@example.com' },
    })
    await provide(viewer)
    await context.close()
  },
})

const overlay = (page: Page, id: string) =>
  page.locator(`[data-inbox-of="${id}"]`)

test.describe('a note inbox', () => {
  test('is placed closed with its tool', async ({ page }) => {
    await openBoard(page, BOARD)
    await tool(page, 'Note inbox').click()
    await page.mouse.click(700, 450)

    const placed = elements(page, 'inbox')
    await expect(placed).toHaveCount(1)
    await expect(placed).toContainText('Add your notes')
    await expect(page.locator('[data-slot="inbox-state"]')).toHaveText(
      'Closed for guests',
    )
    await expect(
      page.getByRole('button', { name: /Open Add your notes for guests/ }),
    ).toBeVisible()
  })

  test('opens for guests, shows its code to everybody and lets notes land', async ({
    page,
    viewer,
    boardServer,
  }) => {
    boardServer.has(BOARD, inbox('i'))
    await openBoard(page, BOARD)
    await openBoard(viewer, BOARD)
    boardServer.setRole(BOARD, grace.id, 'viewer')
    await expect(overlay(viewer, 'i')).toContainText('Closed for guests')
    await expect(overlay(viewer, 'i').getByRole('button')).toHaveCount(0)

    await overlay(page, 'i')
      .getByRole('combobox', { name: 'How long' })
      .selectOption('30')
    await overlay(page, 'i')
      .getByRole('button', {
        name: 'Open Add your notes for guests for 30 min',
      })
      .click()

    for (const tab of [page, viewer]) {
      await expect(
        overlay(tab, 'i').locator('[data-slot="inbox-qr"]'),
      ).toBeVisible()
      await expect(overlay(tab, 'i')).toContainText('30 min left')
    }
    const url = await overlay(viewer, 'i')
      .locator('[data-slot="inbox-qr"]')
      .getAttribute('data-url')
    expect(url).toContain('/g/token-i')
    // Viewers see the code, but not the buttons.
    await expect(overlay(viewer, 'i').getByRole('button')).toHaveCount(0)
    await expect(
      overlay(page, 'i').getByRole('button', { name: 'Copy link' }),
    ).toBeVisible()

    // A guest's note arrives for everybody, with the guest's name.
    boardServer.guestNote(BOARD, {
      id: 'g1',
      type: 'note',
      z: 2,
      version: 1,
      data: {
        x: 16,
        y: 200,
        w: 168,
        h: 168,
        color: 'pink',
        text: 'More breaks',
        guest: 'Lena',
      },
    })
    for (const tab of [page, viewer]) {
      await expect(element(tab, 'g1')).toContainText('More breaks')
      await expect(
        element(tab, 'g1').locator('[data-slot="guest-name"]'),
      ).toHaveText('Lena')
    }
    // It is nobody's step: undo has nothing to take back.
    await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled()

    await overlay(page, 'i')
      .getByRole('button', { name: /^Close/ })
      .click()
    for (const tab of [page, viewer]) {
      await expect(
        overlay(tab, 'i').locator('[data-slot="inbox-qr"]'),
      ).toHaveCount(0)
      await expect(overlay(tab, 'i')).toContainText('Closed for guests')
    }
    expect(boardServer.inbox(BOARD, 'i')).toBeUndefined()
  })
})
