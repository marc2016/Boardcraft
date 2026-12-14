import type { Page } from '@playwright/test'

import {
  boardMenu,
  boxOf,
  canvas,
  centreOf,
  clickAt,
  drag,
  element,
  elements,
  openBoard,
  withoutSnapping,
} from './board'
import { note, room } from './boardServer'
import { ada, expect, grace, mockBackend, test as base } from './fixtures'

/** A second browser on the same boards, in which Grace is signed in. */
const test = base.extend<{ other: Page }>({
  other: async ({ browser, baseURL, boardServer }, provide) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1280, height: 800 },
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

const bar = (page: Page) => page.locator('[data-slot="breakout-bar"]')
const dialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Breakout rooms' })

/** Whether the element lies wholly inside the window. */
async function inWindow(page: Page, id: string): Promise<boolean> {
  const box = await boxOf(element(page, id))
  const { width, height } = page.viewportSize()!
  return (
    box.x >= 0 &&
    box.y >= 0 &&
    box.x + box.width <= width &&
    box.y + box.height <= height
  )
}

test.describe('rooms and breakouts', () => {
  test('a room takes what lies in it along, and is grabbed by its name', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has(
      'b-sprint',
      room('r', { x: -200, y: -200, w: 1000, h: 600, label: 'Ideas' }),
      note('n', { x: 300, y: 0, text: 'Inside' }),
    )
    await openBoard(page)
    const id = 'r'
    await expect(
      element(page, id).locator('[data-slot="room-name"]'),
    ).toHaveText('Ideas')

    // A drag inside the room draws a selection frame: the room stays.
    const start = await boxOf(element(page, id))
    await drag(
      page,
      { x: start.x + 40, y: start.y + start.height - 60 },
      { x: start.x + 120, y: start.y + start.height - 20 },
    )
    expect((await boxOf(element(page, id))).y).toBe(start.y)

    // Its name grabs it, and the note goes along.
    const roomBox = await boxOf(element(page, id))
    const before = await centreOf(element(page, 'n'))
    await drag(
      page,
      { x: roomBox.x + 200, y: roomBox.y + 20 },
      { x: roomBox.x + 200, y: roomBox.y + 120 },
    )
    const after = await centreOf(element(page, 'n'))
    expect(Math.round(after.y - before.y)).toBe(100)
    expect(Math.round(after.x - before.x)).toBe(0)

    // One undo puts both back.
    await page.keyboard.press('ControlOrMeta+z')
    await expect
      .poll(async () => Math.round((await centreOf(element(page, 'n'))).y))
      .toBe(Math.round(before.y))
  })

  test('the facilitator creates rooms, sends Grace to hers and brings her back', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('task', { x: -100, y: -100, text: 'Task' }),
    )
    await openBoard(page)
    await openBoard(other)
    boardServer.setRole('b-sprint', grace.id, 'viewer')

    // Create three rooms with a copy of the selected task in each.
    await clickAt(page, await centreOf(element(page, 'task')))
    await boardMenu(page).click()
    await page.getByRole('menuitem', { name: 'Breakout rooms' }).click()
    await dialog(page).getByLabel('Number of rooms').selectOption('3')
    await expect(
      dialog(page).getByLabel('Copy the selection into every room'),
    ).toBeChecked()
    await dialog(page).getByRole('button', { name: 'Create' }).click()
    await expect(elements(page, 'room')).toHaveCount(3)
    await expect(elements(page, 'note')).toHaveCount(4)

    // Grace goes into room 2; five minutes.
    const lists = dialog(page)
    await lists
      .getByLabel(`Room of ${grace.name}`)
      .selectOption({ label: 'Room 2' })
    await expect(
      lists.getByRole('region', { name: 'Room 2' }).getByText(grace.name),
    ).toBeVisible()
    await lists.getByRole('button', { name: '5 min', exact: true }).click()
    await lists.getByRole('button', { name: 'Start breakout' }).click()
    await expect(dialog(page)).toHaveCount(0)

    // Grace is taken to room 2 and sees where she is and how long it lasts.
    await expect(bar(other)).toContainText('You’re in Room 2')
    await expect(other.locator('[data-slot="timer-island"]')).toContainText(
      /4:5\d|5:00/,
    )
    const second = boardServer.breakout('b-sprint')!.rooms[1]
    await expect.poll(() => inWindow(other, second)).toBe(true)
    await expect(bar(page)).toContainText('Breakout running')

    // After a reload she is taken to her room again, not shown everything (#293).
    const width = async () => (await boxOf(element(other, second))).width
    const shown = await width()
    await other.reload()
    await expect(bar(other)).toContainText('You’re in Room 2')
    await expect.poll(width).toBeGreaterThan(shown * 0.9)
    await expect.poll(() => inWindow(other, second)).toBe(true)

    // She looks elsewhere and comes back.
    await other.mouse.move(640, 400)
    await other.mouse.wheel(2000, 0)
    await expect.poll(() => inWindow(other, second)).toBe(false)
    await bar(other).getByRole('button', { name: 'Back to my room' }).click()
    await expect.poll(() => inWindow(other, second)).toBe(true)

    // Everybody back: the bar goes, the timer stops.
    await bar(page).getByRole('button', { name: 'Bring everyone back' }).click()
    await expect(bar(other)).toHaveCount(0)
    await expect(bar(page)).toHaveCount(0)
    expect(boardServer.breakout('b-sprint')).toBeNull()
    await expect(canvas(other)).toBeVisible()
  })

  test('the dialog lists the rooms and wants people in them before the start', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      room('r1', { x: 0, y: 0, label: 'Ideas' }),
      room('r2', { x: 3000, y: 2000, label: 'Risks' }),
    )
    await openBoard(page)
    await boardMenu(page).click()
    await page.getByRole('menuitem', { name: 'Breakout rooms' }).click()
    await expect(
      dialog(page).getByRole('region', { name: 'Ideas' }),
    ).toBeVisible()
    await expect(
      dialog(page).getByRole('region', { name: 'Risks' }),
    ).toBeVisible()
    // Ada is the facilitator: she is not offered to herself.
    await expect(dialog(page).getByText(ada.name)).toHaveCount(0)
    await expect(
      dialog(page).getByText('Put people into rooms first.'),
    ).toBeVisible()
    await expect(
      dialog(page).getByRole('button', { name: 'Start breakout' }),
    ).toBeDisabled()
  })
})
