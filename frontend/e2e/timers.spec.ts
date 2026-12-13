import type { Page } from '@playwright/test'

import {
  canvas,
  centreOf,
  clickAt,
  element,
  elements,
  history,
  middle,
  openBoard,
  selectionBar,
  tool,
  withoutSnapping,
} from './board'
import { timer } from './boardServer'
import { ada, expect, grace, mockBackend, test as base } from './fixtures'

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

const timeOf = (page: Page, id: string) =>
  element(page, id).locator('[data-slot="timer-time"]')
const statusOf = (page: Page, id: string) =>
  element(page, id).locator('[data-slot="timer-status"]')
const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })

test.describe('timers on the board', () => {
  test('a timer is placed, set up and run, and undo leaves it running', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)

    await page.keyboard.press('c')
    await expect(tool(page, 'Timer')).toHaveAttribute('aria-pressed', 'true')
    const at = { x: middle(page).x - 300, y: middle(page).y }
    await clickAt(page, at)

    await expect(elements(page, 'timer')).toHaveCount(1)
    const id = (await elements(page, 'timer').getAttribute('data-element'))!
    await expect(timeOf(page, id)).toHaveText('5:00')

    // Settings: a double click opens them.
    await page.mouse.dblclick(at.x, at.y - 20)
    const settings = page.getByRole('dialog', { name: 'Timer settings' })
    await expect(settings.getByLabel('Label')).toBeFocused()
    // Both modes show, and which one is chosen.
    await expect(
      settings.getByRole('radio', { name: 'Countdown' }),
    ).toBeVisible()
    await expect(
      settings.getByRole('radio', { name: 'Countdown' }),
    ).toBeChecked()
    await settings.getByRole('radio', { name: 'Stopwatch' }).click()
    await expect(
      settings.getByRole('radio', { name: 'Stopwatch' }),
    ).toBeChecked()
    await settings.getByRole('radio', { name: 'Countdown' }).click()
    await settings.getByLabel('Label').fill('Station 1')
    await settings.getByLabel('Minutes').fill('2')
    await settings.getByLabel('Seconds').fill('30')
    await settings.getByRole('button', { name: 'Save' }).click()
    await expect(settings).toHaveCount(0)
    await expect(timeOf(page, id)).toHaveText('2:30')
    await expect
      .poll(() => boardServer.elements('b-sprint')[0].data)
      .toMatchObject({ label: 'Station 1', seconds: 150 })

    // Started, it counts down; moving it and undoing the move keeps it running.
    await button(page, 'Start Station 1').click()
    await expect(timeOf(page, id)).toHaveText('2:29', { timeout: 3000 })
    await clickAt(page, { x: at.x, y: at.y - 30 })
    await page.keyboard.press('ArrowRight')
    await expect
      .poll(() => boardServer.elements('b-sprint')[0].data?.x)
      .toBe(-399)
    await history(page).getByRole('button', { name: 'Undo' }).click()
    await expect
      .poll(() => boardServer.elements('b-sprint')[0].data?.x)
      .toBe(-400)
    await expect(button(page, 'Pause Station 1')).toBeVisible()
    expect(boardServer.timer('b-sprint', id)?.state).toBe('running')

    await button(page, 'Pause Station 1').click()
    await expect(statusOf(page, id)).toHaveText('Paused')
    await button(page, '+1 min Station 1').click()
    await expect(timeOf(page, id)).toHaveText(/^3:2\d$/)
    await button(page, 'Reset Station 1').click()
    await expect(timeOf(page, id)).toHaveText('2:30')
    await expect(button(page, 'Start Station 1')).toBeVisible()
  })

  test('several timers run at once and their end shows on each', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      timer('a', { label: 'Group A', x: -260, seconds: 60 }),
      timer('b', { label: 'Group B', x: 60, mode: 'stopwatch', color: 'teal' }),
    )
    await openBoard(page)

    await button(page, 'Start Group A').click()
    await button(page, 'Start Group B').click()
    await expect(timeOf(page, 'a')).toHaveText('0:59', { timeout: 3000 })
    await expect(timeOf(page, 'b')).toHaveText('0:01', { timeout: 3000 })
    await expect(button(page, '+1 min Group B')).toHaveCount(0)

    boardServer.endTimer('b-sprint', 'a')
    await expect(timeOf(page, 'a')).toHaveText('0:00')
    await expect(statusOf(page, 'a')).toHaveText("Time's up")
    // The other one runs on.
    await expect(button(page, 'Pause Group B')).toBeVisible()

    await page.screenshot({ path: 'test-results/timers.png' })
  })

  test('a viewer sees timers run but gets no controls', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has('b-roadmap', timer('t', { label: 'Break' }))
    await openBoard(other, 'b-roadmap')
    await openBoard(page, 'b-roadmap')
    await expect(button(page, 'Start Break')).toBeVisible()
    boardServer.setRole('b-roadmap', ada.id, 'viewer')
    await expect(button(page, 'Start Break')).toHaveCount(0)

    await button(other, 'Start Break').click()

    await expect(timeOf(page, 't')).toHaveText('4:59', { timeout: 3000 })
    const controls = page.getByRole('group', { name: /^Break, countdown/ })
    await expect(controls.getByRole('button')).toHaveCount(1)
    await expect(controls.getByRole('button')).toHaveAttribute(
      'aria-label',
      'Timer sound',
    )
    // No settings either: only comments, and showing it to everyone.
    await clickAt(page, await centreOf(element(page, 't')))
    await expect(selectionBar(page).getByRole('button')).toHaveCount(2)
    await expect(
      selectionBar(page).getByRole('button').first(),
    ).toHaveAccessibleName('Comments')
    await expect(
      selectionBar(page).getByRole('button').last(),
    ).toHaveAccessibleName('Show to everyone')
    await expect(canvas(page)).toBeVisible()
  })
})
