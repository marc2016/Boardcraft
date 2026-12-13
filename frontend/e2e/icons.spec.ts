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
  selectionBar,
  tool,
  withoutSnapping,
} from './board'
import { icon, shape } from './boardServer'
import { expect, settled, test } from './fixtures'
import { coloursOfPng, distinctColours } from './pixels'

const picker = (page: Page) =>
  page.getByRole('group', { name: 'Emoji and icons', exact: true })
const search = (page: Page) =>
  picker(page).getByRole('combobox', { name: 'Search icons' })
const option = (page: Page, name: string) =>
  picker(page)
    .getByRole('listbox', { name: 'Icons' })
    .getByRole('option', { name, exact: true })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() =>
    localStorage.setItem('boardcraft.board.emoji', '{"tab":"icon"}'),
  )
})

test.describe('icons on the board', () => {
  test('an icon is found by search, placed with a click, and drawn from the app itself', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    const fetched: string[] = []
    page.on('request', (request) => fetched.push(request.url()))
    await openBoard(page)
    expect(fetched.some((url) => url.includes('/assets/icons/'))).toBe(false)

    await page.keyboard.press('i')
    await expect(search(page)).toBeFocused()
    await expect(search(page)).toHaveValue('')
    await page.keyboard.type('lightbulb on')
    await expect(option(page, 'lightbulb on outline')).toBeVisible()
    await option(page, 'lightbulb on outline').click()
    // Left of the middle: the picker lies above the toolbar in the middle.
    const at = { x: middle(page).x - 400, y: middle(page).y }
    await clickAt(page, at)

    await expect(elements(page, 'icon')).toHaveCount(1)
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
    const placed = elements(page, 'icon')
    await expect(placed).toHaveAttribute('data-icon', 'lightbulb-on-outline')
    await expect(placed.locator('svg path')).toHaveAttribute('d', /^M/)
    const box = await boxOf(placed)
    expect(box.width).toBeCloseTo(48, 0)
    expect(box.height).toBeCloseTo(48, 0)
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data))
      .toEqual([
        {
          x: -424,
          y: -24,
          w: 48,
          h: 48,
          icon: 'lightbulb-on-outline',
          color: 'ink',
        },
      ])
    // Everything came from the app's own address.
    const origin = new URL(page.url()).origin
    expect(
      fetched.filter((url) => url.includes('/assets/icons/')).length,
    ).toBeGreaterThan(0)
    expect(fetched.every((url) => url.startsWith(origin))).toBe(true)
  })

  test('icons are found by words and categories in another language of the app', async ({
    page,
  }) => {
    await openBoard(page)
    await page.keyboard.press('i')
    await search(page).fill('Mülleimer')
    await expect(option(page, 'trash can')).toBeVisible()
    await search(page).fill('Wetter')
    await expect(option(page, 'weather sunny')).toBeVisible()
    await search(page).fill('maison')
    await expect(option(page, 'home')).toBeVisible()
  })

  test('an icon is coloured from its palette and stays so after a reload', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', icon('i1'))
    await openBoard(page)
    await clickAt(page, await centreOf(element(page, 'i1')))
    await selectionBar(page).getByRole('button', { name: 'Colour' }).click()
    const palette = page.getByRole('dialog', { name: 'Colour of the icon' })
    await palette.getByRole('radio', { name: 'Teal' }).click()

    await expect(element(page, 'i1').locator('svg path')).toHaveAttribute(
      'fill',
      '#0d9488',
    )
    await expect
      .poll(() => boardServer.elements('b-sprint')[0]?.data?.color)
      .toBe('teal')
    await page.reload()
    await expect(element(page, 'i1').locator('svg path')).toHaveAttribute(
      'fill',
      '#0d9488',
    )
    const seen = await distinctColours(page, await boxOf(element(page, 'i1')))
    expect(seen.some(([r, g, b]) => g > 120 && b > 110 && r < 60)).toBe(true)
  })

  test('an arrow docks to an icon, and a click on its marker brings a connected copy', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      icon('i1', { color: 'orange' }),
      shape('s1', { x: 0, y: 300 }),
    )
    await openBoard(page)

    await page.mouse.move(...xy(await centreOf(element(page, 'i1'))))
    await expect(marker(page, 'i1', 'right')).toBeVisible()
    await clickAt(page, await centreOf(marker(page, 'i1', 'right')))

    await expect(elements(page, 'icon')).toHaveCount(2)
    await expect(page.getByRole('textbox')).toHaveCount(0)
    await expect
      .poll(() =>
        boardServer
          .elements('b-sprint')
          .filter((e) => e.type === 'icon' && e.id !== 'i1')
          .map((e) => e.data),
      )
      .toMatchObject([{ w: 96, h: 96, icon: 'server', color: 'orange' }])
    await expect
      .poll(
        () =>
          boardServer.elements('b-sprint').find((e) => e.type === 'line')?.data,
      )
      .toMatchObject({
        from: { element: 'i1', side: 'right' },
        to: { side: 'left' },
      })

    // Drawn from the bottom marker onto the shape.
    await page.mouse.move(...xy(await centreOf(element(page, 'i1'))))
    const start = await centreOf(marker(page, 'i1', 'bottom'))
    const end = await centreOf(element(page, 's1'))
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(end.x, end.y - 20, { steps: 6 })
    await page.mouse.move(end.x, end.y, { steps: 2 })
    await page.mouse.up()
    await expect
      .poll(() =>
        boardServer
          .elements('b-sprint')
          .filter((e) => e.type === 'line')
          .map((e) => (e.data as { from: unknown }).from),
      )
      .toContainEqual(
        expect.objectContaining({ element: 'i1', side: 'bottom' }),
      )
  })

  test('an icon keeps square when it is resized by a side handle', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has('b-sprint', icon('i1'))
    await openBoard(page)
    await clickAt(page, await centreOf(element(page, 'i1')))
    const before = await boxOf(element(page, 'i1'))
    const handle = page.locator('[data-handle="e"]')
    const at = await centreOf(handle)
    await page.mouse.move(at.x, at.y)
    await page.mouse.down()
    await page.mouse.move(at.x + 48, at.y, { steps: 6 })
    await page.mouse.up()

    const after = await boxOf(element(page, 'i1'))
    // The pointer takes a few pixels before the drag starts.
    expect(after.width).toBeGreaterThan(before.width + 40)
    expect(after.width).toBeLessThan(before.width + 56)
    expect(after.height).toBeCloseTo(after.width, 0)
  })

  test('icons dragged from the picker are placed one after another while it stays open', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    await page.keyboard.press('i')
    await search(page).fill('server')
    for (const [index, dx] of [-400, -250].entries()) {
      const cell = await centreOf(option(page, 'server'))
      const target = { x: middle(page).x + dx, y: middle(page).y - 150 }
      await page.mouse.move(cell.x, cell.y)
      await page.mouse.down()
      await page.mouse.move(target.x, target.y, { steps: 8 })
      await page.mouse.up()
      await expect(elements(page, 'icon')).toHaveCount(index + 1)
      await expect(picker(page)).toBeVisible()
    }
    await expect(search(page)).toHaveValue('server')
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data?.icon))
      .toEqual(['server', 'server'])

    await tool(page, 'Emoji and icons').click()
    await expect(picker(page)).toHaveCount(0)
  })

  test('an icon is part of the exported image, in its colour', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', icon('i1', { color: 'red', w: 200, h: 200 }))
    await openBoard(page)

    await boardMenu(page).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Export as image' }).click()
    const bytes = await readFile(await (await download).path())
    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
    const colours = await coloursOfPng(page, bytes)
    // The red of the icon, #dc2626.
    expect(colours.some(([r, g, b]) => r > 200 && g < 60 && b < 60)).toBe(true)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
})

test.describe('the icon picker on a narrow screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })

  test('lies inside the window, covers no island, and its icons can be hit with a finger', async ({
    page,
  }) => {
    await openBoard(page)
    // On a narrow screen the tool is in the menu of the tools that do not fit.
    await tool(page, 'More tools').click()
    await page.getByRole('menuitem', { name: 'Emoji and icons' }).click()
    await expect(option(page, 'ab testing')).toBeVisible()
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
    const cell = await boxOf(option(page, 'ab testing'))
    expect(cell.width).toBeGreaterThanOrEqual(44)
    expect(cell.height).toBeGreaterThanOrEqual(44)
  })
})

function xy(point: { x: number; y: number }): [number, number] {
  return [point.x, point.y]
}
