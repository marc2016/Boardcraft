import type { Page } from '@playwright/test'

import { centreOf, clickAt, element, openBoard, selectionBar } from './board'
import { note } from './boardServer'
import { expect, grace, mockBackend, test as base } from './fixtures'

/** Comments on elements (#11). */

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

const panel = (page: Page) =>
  page.getByRole('complementary', { name: 'Comments' })
const field = (page: Page) => panel(page).getByLabel('Write a comment')

test('a comment is written, seen live by others, answered and deleted', async ({
  page,
  other,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n', { x: 0, y: 0, text: 'Idea' }))
  await openBoard(page, BOARD)
  await openBoard(other, BOARD)

  // Ada opens the comments from the selection bar and writes one.
  await clickAt(page, await centreOf(element(page, 'n')))
  await selectionBar(page).getByRole('button', { name: 'Comments' }).click()
  await expect(panel(page)).toBeVisible()
  await expect(panel(page).getByText('No comments yet.')).toBeVisible()
  await expect(field(page)).toBeFocused()
  await field(page).fill('Why this one?')
  await field(page).press('Enter')
  await expect(panel(page).getByRole('listitem')).toHaveCount(1)
  await expect(panel(page).getByRole('listitem')).toContainText('Ada Lovelace')
  await expect(panel(page).getByRole('listitem')).toContainText('Why this one?')
  await expect(field(page)).toHaveValue('')
  expect(boardServer.comments(BOARD).map((comment) => comment.text)).toEqual([
    'Why this one?',
  ])

  // Grace sees the badge on the note and opens the comments with it.
  const badge = other.getByRole('button', { name: '1 comment' })
  await expect(badge).toBeVisible()
  await badge.click()
  await expect(panel(other).getByRole('listitem')).toContainText(
    'Why this one?',
  )
  // Not her comment: nothing to delete.
  await expect(
    panel(other).getByRole('button', { name: /^Delete comment/ }),
  ).toHaveCount(0)
  await field(other).fill('Because it is cheap.\nAnd quick.')
  await panel(other)
    .getByRole('button', { name: 'Comment', exact: true })
    .click()
  await expect(panel(page).getByRole('listitem')).toHaveCount(2)
  await expect(page.getByRole('button', { name: '2 comments' })).toBeVisible()

  // Ada may delete her own comment only: the board is Grace's.
  await expect(
    panel(page).getByRole('button', { name: 'Delete comment by Grace Hopper' }),
  ).toHaveCount(0)
  await panel(page)
    .getByRole('button', { name: 'Delete comment by Ada Lovelace' })
    .click()
  await expect(panel(other).getByRole('listitem')).toHaveCount(1)
  await expect(panel(other).getByRole('listitem')).toContainText('And quick.')
  await expect(other.getByRole('button', { name: '1 comment' })).toBeVisible()

  // Escape closes the panel.
  await field(page).press('Escape')
  await expect(panel(page)).toHaveCount(0)
})

test('comments are there after a reload', async ({ page, boardServer }) => {
  boardServer.has(BOARD, note('n', { x: 0, y: 0, text: 'Idea' }))
  await openBoard(page, BOARD)
  await clickAt(page, await centreOf(element(page, 'n')))
  await selectionBar(page).getByRole('button', { name: 'Comments' }).click()
  await field(page).fill('Remember me')
  await field(page).press('Enter')
  await expect(page.getByRole('button', { name: '1 comment' })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: '1 comment' }).click()
  await expect(panel(page).getByRole('listitem')).toContainText('Remember me')
})
