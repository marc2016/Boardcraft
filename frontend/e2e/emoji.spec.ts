import { readFile } from 'node:fs/promises'

import type { Page } from '@playwright/test'

import {
  boardMenu,
  boxOf,
  centreOf,
  clickAt,
  element,
  elements,
  marker,
  middle,
  openBoard,
  overlap,
  tool,
  withoutSnapping,
} from './board'
import { emoji } from './boardServer'
import { ada, expect, settled, test } from './fixtures'
import { coloursOfPng } from './pixels'

const picker = (page: Page) =>
  page.getByRole('group', { name: 'Emoji and icons', exact: true })
const search = (page: Page) =>
  picker(page).getByRole('combobox', { name: 'Search emoji' })
const option = (page: Page, name: string) =>
  picker(page)
    .getByRole('listbox', { name: 'Emoji' })
    .getByRole('option', { name, exact: true })

test.describe('emoji on the board', () => {
  test('an emoji is found by search, placed with a click in the chosen skin tone, and drawn from the app itself', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    const fetched: string[] = []
    page.on('request', (request) => fetched.push(request.url()))
    await openBoard(page)
    expect(fetched.some((url) => url.includes('/assets/emoji/'))).toBe(false)

    await page.keyboard.press('i')
    await expect(
      picker(page).getByRole('tab', { name: 'Emoji' }),
    ).toHaveAttribute('aria-selected', 'true')
    await expect(search(page)).toBeFocused()
    await picker(page)
      .getByRole('radio', { name: 'Medium-dark skin tone' })
      .click()
    await page.keyboard.type('wave')
    await option(page, 'Waving hand').click()
    const at = { x: middle(page).x - 400, y: middle(page).y }
    await clickAt(page, at)

    await expect(elements(page, 'emoji')).toHaveCount(1)
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
    const placed = elements(page, 'emoji')
    await expect(placed).toHaveAttribute('data-emoji', '👋🏾')
    await expect(placed.locator('svg path').first()).toHaveAttribute('d', /./)
    const box = await boxOf(placed)
    expect(box.width).toBeCloseTo(64, 0)
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data))
      .toEqual([{ x: -432, y: -32, w: 64, h: 64, emoji: '👋🏾' }])
    const origin = new URL(page.url()).origin
    expect(
      fetched.filter((url) => url.includes('/assets/emoji/')).length,
    ).toBeGreaterThan(0)
    expect(fetched.every((url) => url.startsWith(origin))).toBe(true)
  })

  test('an emoji is found by its name in another language of the app', async ({
    page,
  }) => {
    await openBoard(page)
    await page.keyboard.press('i')
    await search(page).fill('Rakete')
    await expect(option(page, 'Rocket')).toBeVisible()
    await search(page).fill('fusee')
    await expect(option(page, 'Rocket')).toBeVisible()
    await search(page).fill('serce')
    await expect(option(page, 'Red heart')).toBeVisible()
  })

  test('an emoji is placed where it is dragged from the picker, which stays open', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    await page.keyboard.press('i')
    await search(page).fill('rocket')
    const cell = await centreOf(option(page, 'Rocket'))
    const target = { x: middle(page).x - 300, y: middle(page).y - 100 }
    await page.mouse.move(cell.x, cell.y)
    await page.mouse.down()
    await page.mouse.move(target.x, target.y, { steps: 8 })
    await page.mouse.up()

    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data?.emoji))
      .toEqual(['🚀'])
    // The picker stays open as it was, for the next one.
    await expect(picker(page)).toBeVisible()
    await expect(search(page)).toHaveValue('rocket')
    await expect(option(page, 'Rocket')).toBeVisible()
  })

  test('a click on the marker of an emoji brings a connected copy', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', emoji('e1', { emoji: '🇩🇪' }))
    await openBoard(page)
    await page.mouse.move(
      ...(Object.values(await centreOf(element(page, 'e1'))) as [
        number,
        number,
      ]),
    )
    await clickAt(page, await centreOf(marker(page, 'e1', 'right')))

    await expect(elements(page, 'emoji')).toHaveCount(2)
    await expect(page.getByRole('textbox')).toHaveCount(0)
    await expect
      .poll(() =>
        boardServer
          .elements('b-sprint')
          .filter((e) => e.type === 'emoji' && e.id !== 'e1')
          .map((e) => e.data),
      )
      .toMatchObject([{ w: 96, h: 96, emoji: '🇩🇪' }])
  })

  test('an emoji is part of the exported image', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', emoji('e1', { emoji: '❤️', w: 200, h: 200 }))
    await openBoard(page)

    await boardMenu(page).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Export as image' }).click()
    const bytes = await readFile(await (await download).path())
    const colours = await coloursOfPng(page, bytes)
    // The red of Twemoji's heart, #dd2e44.
    expect(
      colours.some(
        ([r, g, b]) => r > 200 && g > 30 && g < 70 && b > 50 && b < 90,
      ),
    ).toBe(true)
  })
})

test.describe('typing a colon on the board', () => {
  test('opens the emoji search, and Enter places the first match at the pointer', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    const at = { x: middle(page).x + 200, y: middle(page).y - 100 }
    await page.mouse.move(at.x, at.y)

    await page.keyboard.type(':tad')
    await expect(search(page)).toBeFocused()
    await expect(search(page)).toHaveValue(':tad')
    await expect(option(page, 'Party popper')).toBeVisible()
    await page.keyboard.type('a')
    await page.keyboard.press('Enter')

    await expect(elements(page, 'emoji')).toHaveCount(1)
    await expect(elements(page, 'emoji')).toHaveAttribute('data-emoji', '🎉')
    await expect(picker(page)).toHaveCount(0)
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
    await expect(page.locator('[data-board-canvas]')).toBeFocused()
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data))
      .toEqual([{ x: 168, y: -132, w: 64, h: 64, emoji: '🎉' }])
  })

  test('without a pointer the emoji goes to the middle of the window', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    await page.locator('[data-board-canvas]').focus()
    await page.keyboard.type(':rocket')
    await expect(option(page, 'Rocket')).toBeVisible()
    await page.keyboard.press('Enter')
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data))
      .toEqual([{ x: -32, y: -32, w: 64, h: 64, emoji: '🚀' }])
  })

  test('Escape gives up, and a viewer gets no picker', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)
    await page.keyboard.type(':tad')
    await expect(search(page)).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(picker(page)).toHaveCount(0)
    await expect(elements(page, 'emoji')).toHaveCount(0)

    boardServer.setRole('b-sprint', ada.id, 'viewer')
    await expect(tool(page, 'Sticky note')).toHaveCount(0)
    await page.locator('[data-board-canvas]').focus()
    await page.keyboard.type(':')
    await expect(picker(page)).toHaveCount(0)
  })
})

/** How many options stand in the first row of the grid. */
async function firstRow(page: Page) {
  const options = picker(page).getByRole('listbox').getByRole('option')
  await expect(options.first()).toBeVisible()
  const top = (await boxOf(options.first())).y
  let count = 0
  for (const cell of (await options.all()).slice(0, 20)) {
    if (Math.abs((await boxOf(cell)).y - top) < 1) {
      count += 1
    }
  }
  return count
}

test.describe('the size of the picker', () => {
  test('shows nine emoji in a row on a desktop, and the down arrow moves by a row', async ({
    page,
  }) => {
    await openBoard(page)
    await page.keyboard.press('i')
    await expect(option(page, 'Grinning face')).toBeVisible()
    expect(await firstRow(page)).toBe(9)
    const list = picker(page).getByRole('listbox', { name: 'Emoji' })
    expect((await boxOf(list)).height).toBeGreaterThan(400)

    await page.keyboard.press('ArrowDown')
    const options = list.getByRole('option')
    await expect(options.nth(9)).toHaveAttribute('data-active', 'true')
  })
})

test.describe('the emoji tab on a narrow screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('lies inside the window, covers no island, and its emoji can be hit with a finger', async ({
    page,
  }) => {
    await openBoard(page)
    // On a narrow screen the tool is in the menu of the tools that do not fit.
    await tool(page, 'More tools').click()
    await page.getByRole('menuitem', { name: 'Emoji and icons' }).click()
    await expect(option(page, 'Grinning face')).toBeVisible()
    await settled(page)

    const { width, height } = page.viewportSize()!
    const box = await boxOf(picker(page))
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    expect(box.y + box.height).toBeLessThanOrEqual(height)
    for (const island of await page.locator('[data-island]').all()) {
      expect(overlap(box, await boxOf(island))).toBe(false)
    }
    expect(await firstRow(page)).toBe(7)
    const last = await boxOf(
      picker(page).getByRole('listbox').getByRole('option').nth(6),
    )
    expect(last.x + last.width).toBeLessThanOrEqual(box.x + box.width)
    const cell = await boxOf(option(page, 'Grinning face'))
    expect(cell.width).toBeGreaterThanOrEqual(44)
    expect(cell.height).toBeGreaterThanOrEqual(44)
    await expect(
      picker(page).getByRole('link', { name: 'Twemoji' }),
    ).toBeVisible()
  })
})
