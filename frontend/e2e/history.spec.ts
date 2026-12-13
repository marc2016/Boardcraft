import type { Page } from '@playwright/test'

import { boardMenu, element, elements, history, openBoard } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'

/** The time machine of a board (#8), against a mocked history. */

const BOARD = 'b-roadmap'

const at = (minute: number) =>
  `2026-12-12T10:${String(minute).padStart(2, '0')}:00Z`

function wire(id: string, text: string, deleted = false) {
  const { type, z, data } = note(id, { x: 0, y: 0, text })
  return {
    id,
    type,
    z,
    data: { ...data, x: id === 'b' ? 240 : 0 },
    ...(deleted ? { deleted: true } : {}),
  }
}

/** Three steps: Ada adds A, Grace adds B, Ada deletes A. */
async function mockHistory(page: Page) {
  const people = { 'u-ada': 'Ada Lovelace', 'u-grace': 'Grace Hopper' }
  await page.route(
    /\/api\/boards\/[^/]+\/history(\/steps)?(\?.*)?$/,
    (route) => {
      const url = new URL(route.request().url())
      if (!url.pathname.endsWith('/steps')) {
        return route.fulfill({
          json: { first: 0, firstAt: at(0), last: 3, lastAt: at(3), people },
        })
      }
      return route.fulfill({
        json: {
          frame: { seq: 0, at: at(0), elements: [] },
          steps: [
            {
              seq: 1,
              kind: 'change',
              by: 'u-ada',
              at: at(1),
              elements: [wire('a', 'Alpha')],
            },
            {
              seq: 2,
              kind: 'change',
              by: 'u-grace',
              at: at(2),
              elements: [wire('b', 'Beta')],
            },
            {
              seq: 3,
              kind: 'change',
              by: 'u-ada',
              at: at(3),
              elements: [wire('a', 'Alpha', true)],
            },
          ],
        },
      })
    },
  )
}

const machine = (page: Page) =>
  page.getByRole('group', { name: 'Time machine' })
const shownStep = (page: Page) => page.getByTestId('history-step')

test('the history plays step by step, and an earlier state is restored as one change', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('b', { x: 240, y: 0, text: 'Beta' }))
  await mockHistory(page)
  await openBoard(page, BOARD)

  await boardMenu(page).click()
  await page.getByRole('menuitem', { name: 'History' }).click()
  await expect(machine(page)).toBeVisible()
  await expect(shownStep(page)).toContainText('Step 3 of 3 · Ada Lovelace')
  await expect(elements(page)).toHaveCount(1)

  // Back one step: Alpha is there again, and Grace made the step.
  await machine(page).getByRole('button', { name: 'Step back' }).click()
  await expect(shownStep(page)).toContainText('Step 2 of 3 · Grace Hopper')
  await expect(elements(page)).toHaveCount(2)
  await page.keyboard.press('ArrowLeft')
  await expect(shownStep(page)).toContainText('Step 1 of 3')
  await expect(element(page, 'b')).toHaveCount(0)

  // Playing goes on to the end and stops there.
  await page.keyboard.press(' ')
  await expect(shownStep(page)).toContainText('Step 3 of 3', { timeout: 5000 })
  await expect(
    machine(page).getByRole('button', { name: 'Play' }),
  ).toBeVisible()

  // Restoring step 2 brings Alpha back on the live board.
  await machine(page).getByRole('button', { name: 'Step back' }).click()
  await machine(page)
    .getByRole('button', { name: 'Restore this state' })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Restore' })
    .click()
  await expect(machine(page)).toHaveCount(0)
  await expect(elements(page)).toHaveCount(2)
  await expect
    .poll(() =>
      boardServer
        .elements(BOARD)
        .map((stored) => stored.id)
        .sort(),
    )
    .toEqual(['a', 'b'])

  // It is one change: Undo takes it back.
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(elements(page)).toHaveCount(1)
  await expect
    .poll(() => boardServer.elements(BOARD).map((stored) => stored.id))
    .toEqual(['b'])
})

test('viewers play the history but cannot restore', async ({ page }) => {
  await mockHistory(page)
  // Ada only views the budget review.
  await openBoard(page, 'b-budget')
  await boardMenu(page).click()
  await page.getByRole('menuitem', { name: 'History' }).click()
  await expect(shownStep(page)).toContainText('Step 3 of 3')
  await expect(
    machine(page).getByRole('button', { name: 'Restore this state' }),
  ).toHaveCount(0)
  await machine(page).getByRole('button', { name: 'Step back' }).click()
  await expect(shownStep(page)).toContainText('Step 2 of 3')
  await page.getByRole('button', { name: 'Back to the board' }).click()
  await expect(machine(page)).toHaveCount(0)
})
