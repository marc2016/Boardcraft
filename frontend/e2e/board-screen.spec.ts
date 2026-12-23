import { readFile } from 'node:fs/promises'

import type { Page } from '@playwright/test'

import {
  arrowTip,
  boardMenu,
  boxOf,
  canvas,
  chooseInBar,
  centreOf,
  clickAt,
  contains,
  drag,
  element,
  elements,
  history,
  isOrthogonal,
  marker,
  middle,
  openBoard,
  overlap,
  pathPoints,
  people,
  selectionBar,
  textField,
  tool,
  tools,
  withoutSnapping,
} from './board'
import { line, note, shape } from './boardServer'
import {
  boardTile,
  colours,
  css,
  expect,
  mainNavigation,
  settled,
  test,
  expectFocusRing,
} from './fixtures'
import { contrastRatio, distinctColours } from './pixels'

const islands = (page: Page) => page.locator('[data-island]')

/** The islands, and a flyout that is open: all inside the window, none on another. */
async function expectApart(page: Page, count: number) {
  await settled(page)
  const { width, height } = page.viewportSize()!
  const boxes = await Promise.all(
    (await page.locator('[data-island], [data-slot="flyout"]').all()).map(
      boxOf,
    ),
  )
  expect(boxes).toHaveLength(count)
  for (const [index, a] of boxes.entries()) {
    expect(a.x).toBeGreaterThanOrEqual(0)
    expect(a.y).toBeGreaterThanOrEqual(0)
    expect(a.x + a.width).toBeLessThanOrEqual(width)
    expect(a.y + a.height).toBeLessThanOrEqual(height)
    for (const b of boxes.slice(index + 1)) {
      expect(overlap(a, b)).toBe(false)
    }
  }
}

test.describe('layout of the board screen', () => {
  test('the canvas fills the window and the islands float in its corners', async ({
    page,
  }) => {
    // Wide enough for the island with undo and zoom to share the bottom with the toolbar.
    await page.setViewportSize({ width: 1788, height: 900 })
    await openBoard(page)
    const { width, height } = page.viewportSize()!

    expect(await boxOf(canvas(page))).toEqual({ x: 0, y: 0, width, height })
    await expect(mainNavigation(page)).toHaveCount(0)

    const board = await boxOf(page.getByRole('link', { name: 'All boards' }))
    expect(board.x).toBeLessThan(40)
    expect(board.y).toBeLessThan(40)
    const share = await boxOf(page.getByRole('button', { name: 'Share' }))
    expect(share.x + share.width).toBeGreaterThan(width - 40)
    expect(share.y).toBeLessThan(40)
    const zoom = await boxOf(history(page))
    expect(zoom.x).toBeLessThan(40)
    expect(zoom.y + zoom.height).toBeGreaterThan(height - 40)
    const bar = await boxOf(tools(page))
    expect(bar.x + bar.width / 2).toBeCloseTo(width / 2, 0)
    expect(bar.y + bar.height).toBeGreaterThan(height - 40)

    // Nothing lies on top of anything else.
    const boxes = await Promise.all((await islands(page).all()).map(boxOf))
    expect(boxes).toHaveLength(4)
    for (const [index, a] of boxes.entries()) {
      for (const b of boxes.slice(index + 1)) {
        expect(overlap(a, b)).toBe(false)
      }
    }
  })

  test('the board lies behind the islands, with its grid', async ({ page }) => {
    await openBoard(page)

    // An empty stretch of the board shows the lines of the grid.
    const seen = await distinctColours(page, {
      x: 500,
      y: 200,
      width: 200,
      height: 200,
    })
    expect(seen.length).toBeGreaterThan(1)
  })

  test('glass on: the islands are translucent and soften the board behind them', async ({
    page,
  }) => {
    await openBoard(page)

    for (const island of await islands(page).all()) {
      await expect(island).toHaveCSS(
        'background-color',
        'rgba(255, 255, 255, 0.8)',
      )
      expect(await css(island, 'backdrop-filter')).toContain('blur(5px)')
    }
  })

  test.describe('glass off', () => {
    test.use({ storedGlass: 'off' })

    test('the islands are opaque', async ({ page }) => {
      await openBoard(page)

      for (const island of await islands(page).all()) {
        await expect(island).toHaveCSS('background-color', colours.white)
        expect(await css(island, 'backdrop-filter')).toBe('none')
      }
    })
  })

  test('a plain background has no grid and is kept for the board', async ({
    page,
  }) => {
    await openBoard(page)

    await boardMenu(page).click()
    await page.getByRole('menuitemradio', { name: 'Plain' }).click()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await page.mouse.move(900, 600)

    const area = { x: 500, y: 200, width: 200, height: 200 }
    await expect
      .poll(async () => (await distinctColours(page, area)).length)
      .toBe(1)

    await page.reload()
    await expect(canvas(page)).toBeVisible()
    await boardMenu(page).click()
    await expect(
      page.getByRole('menuitemradio', { name: 'Plain' }),
    ).toHaveAttribute('aria-checked', 'true')
  })
})

test.describe('toolbar', () => {
  test('snaps to the edge it is dragged to and stays there after a reload', async ({
    page,
  }) => {
    await openBoard(page)
    const { height } = page.viewportSize()!
    await expect(tools(page)).toHaveAttribute('data-edge', 'bottom')

    const handle = await centreOf(
      tools(page).getByRole('button', { name: 'Move toolbar' }),
    )
    await drag(page, handle, { x: 60, y: height / 2 })

    await expect(tools(page)).toHaveAttribute('data-edge', 'left')
    await settled(page)
    const bar = await boxOf(tools(page))
    expect(bar.x).toBeLessThan(40)
    expect(bar.height).toBeGreaterThan(bar.width)
    expect(bar.y + bar.height / 2).toBeCloseTo(height / 2, 0)

    await page.reload()
    await expect(tools(page)).toHaveAttribute('data-edge', 'left')
  })

  test('stays wherever it is let go, also after a reload', async ({ page }) => {
    await openBoard(page)
    const { width, height } = page.viewportSize()!
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    await settled(page)
    const before = await boxOf(tools(page))
    // Far enough from the left edge that the bar does not turn and dock there, however many tools it has.
    const shift = Math.min(200, before.x - 150)

    await drag(page, await centreOf(handle), {
      x: (await centreOf(handle)).x - shift,
      y: height / 2,
    })

    await expect(tools(page)).toHaveAttribute('data-spot', 'floating')
    await expect(tools(page)).toHaveAttribute('data-edge', 'bottom')
    await settled(page)
    const floating = await boxOf(tools(page))
    expect(floating.width).toBeCloseTo(before.width, 0)
    expect(floating.x).toBeCloseTo(before.x - shift, -1)
    expect(floating.y + floating.height / 2).toBeCloseTo(height / 2, -1)

    await page.reload()
    await expect(tools(page)).toHaveAttribute('data-spot', 'floating')
    await settled(page)
    const reloaded = await boxOf(tools(page))
    expect(reloaded.x).toBeCloseTo(floating.x, 0)
    expect(reloaded.y).toBeCloseTo(floating.y, 0)

    // Made smaller, the window keeps it inside. Still wide enough for the whole bar,
    // which no longer shrinks below its buttons at 900 now that it holds so many tools.
    const narrower = Math.ceil(floating.width) + 100
    await page.setViewportSize({ width: narrower, height: 700 })
    // The bar moves in after the resize; on a busy machine that can take a
    // few frames longer than settling the board (#407).
    await expect
      .poll(async () => {
        const box = await boxOf(tools(page))
        return box.x + box.width
      })
      .toBeLessThanOrEqual(narrower)
    await settled(page)
    const smaller = await boxOf(tools(page))
    expect(smaller.x + smaller.width).toBeLessThanOrEqual(narrower)
    expect(smaller.y + smaller.height).toBeLessThanOrEqual(700)
    expect(width).toBeGreaterThan(narrower)
  })

  test('docks along an edge where it is let go, and in the middle near the middle', async ({
    page,
  }) => {
    // Wide enough that the toolbar, with all its tools, is far from the left edge, where it would turn and dock.
    await page.setViewportSize({ width: 1800, height: 900 })
    await openBoard(page)
    const { height } = page.viewportSize()!
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    await settled(page)
    const before = await boxOf(tools(page))

    let from = await centreOf(handle)
    await drag(page, from, { x: from.x - 250, y: from.y - 10 })
    await expect(tools(page)).toHaveAttribute('data-spot', 'docked')
    await settled(page)
    const docked = await boxOf(tools(page))
    expect(docked.y + docked.height).toBeCloseTo(height - 12, 0)
    expect(docked.x).toBeLessThan(before.x - 5)
    await expectApart(page, await islands(page).count())

    from = await centreOf(handle)
    await drag(page, from, {
      x: from.x + (before.x - docked.x) + 10,
      y: from.y - 20,
    })
    await expect(tools(page)).not.toHaveAttribute('data-spot')
    await settled(page)
    expect((await boxOf(tools(page))).x).toBeCloseTo(before.x, 0)
  })

  test('stays upright when taken off a side, and its flyout opens towards the middle', async ({
    page,
  }) => {
    await openBoard(page)
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    await handle.focus()
    await page.keyboard.press('ArrowLeft')
    await expect(tools(page)).toHaveAttribute('data-edge', 'left')

    const from = await centreOf(handle)
    await drag(page, from, { x: from.x + 900, y: from.y })
    await expect(tools(page)).toHaveAttribute('data-spot', 'floating')
    await expect(tools(page)).toHaveAttribute('data-edge', 'left')
    await settled(page)
    const bar = await boxOf(tools(page))
    expect(bar.height).toBeGreaterThan(bar.width)
    expect(bar.x).toBeGreaterThan(800)

    // In the right half, the flyout opens to its left.
    await tool(page, 'Sticky note').click()
    const flyout = await boxOf(page.locator('[data-slot="flyout"]'))
    expect(flyout.x + flyout.width).toBeLessThan(bar.x)
  })

  test('floating in the upper half, its flyout opens below it', async ({
    page,
  }) => {
    await openBoard(page)
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    const from = await centreOf(handle)
    await drag(page, from, { x: from.x, y: 200 })
    await expect(tools(page)).toHaveAttribute('data-spot', 'floating')
    await settled(page)
    const bar = await boxOf(tools(page))

    await tool(page, 'Sticky note').click()
    const flyout = await boxOf(page.locator('[data-slot="flyout"]'))
    expect(flyout.y).toBeGreaterThan(bar.y + bar.height)
  })

  test('let go on another island, it is pushed clear of it', async ({
    page,
  }) => {
    await openBoard(page)
    await settled(page)
    const island = await boxOf(people(page))
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    const from = await centreOf(handle)
    const bar = await boxOf(tools(page))
    // The bar's middle onto the middle of the island at the top right.
    await drag(page, from, {
      x: from.x + (island.x + island.width / 2 - (bar.x + bar.width / 2)),
      y: island.y + island.height + 70,
    })
    await expect(tools(page)).toHaveAttribute('data-spot')
    await expectApart(page, await islands(page).count())
  })

  test('goes back to the start with a double-click or Home, and moves a little with Shift', async ({
    page,
  }) => {
    await openBoard(page)
    await settled(page)
    const start = await boxOf(tools(page))
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })

    await handle.focus()
    await page.keyboard.press('Shift+ArrowUp')
    await page.keyboard.press('Shift+ArrowUp')
    await page.keyboard.press('Shift+ArrowUp')
    await expect(tools(page)).toHaveAttribute('data-spot', 'floating')
    await settled(page)
    expect((await boxOf(tools(page))).y).toBeCloseTo(start.y - 192, -1)
    await expect(handle).toBeFocused()

    await page.keyboard.press('Home')
    await expect(tools(page)).not.toHaveAttribute('data-spot')

    const from = await centreOf(handle)
    await drag(page, from, { x: from.x, y: 300 })
    await expect(tools(page)).toHaveAttribute('data-spot', 'floating')
    await handle.dblclick()
    await expect(tools(page)).not.toHaveAttribute('data-spot')
    await settled(page)
    expect(await boxOf(tools(page))).toEqual(start)
  })

  test('moves with the arrow keys on its handle', async ({ page }) => {
    await openBoard(page)
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })

    await handle.focus()
    await page.keyboard.press('ArrowRight')
    await expect(tools(page)).toHaveAttribute('data-edge', 'right')
    await expect(handle).toBeFocused()
    await page.keyboard.press('ArrowUp')
    await expect(tools(page)).toHaveAttribute('data-edge', 'top')

    // At the top it lies below the islands in the corners.
    await settled(page)
    const bar = await boxOf(tools(page))
    const corner = await boxOf(page.getByRole('link', { name: 'All boards' }))
    expect(bar.y).toBeGreaterThan(corner.y + corner.height)
  })

  test('folds into two rows at the bottom and two columns at a side, also after a reload', async ({
    page,
  }) => {
    await openBoard(page)
    await settled(page)
    const single = await boxOf(tools(page))

    await tool(page, 'Two rows').click()
    await settled(page)
    const rows = await boxOf(tools(page))
    expect(rows.width).toBeLessThan(single.width * 0.6)
    expect(rows.height).toBeGreaterThan(single.height * 1.8)
    // The pairs go across the bar: select above the hand.
    const select = await boxOf(tool(page, 'Select'))
    const hand = await boxOf(tool(page, 'Move the view'))
    expect(hand.y).toBeGreaterThan(select.y + select.height - 1)
    expect(Math.abs(hand.x - select.x)).toBeLessThan(2)
    // The flyout still opens above the bar.
    await tool(page, 'Sticky note').click()
    const flyout = await boxOf(page.locator('[data-slot="flyout"]'))
    expect(flyout.y + flyout.height).toBeLessThan(rows.y)

    await page.reload()
    await expect(tool(page, 'Two rows')).toHaveAttribute('aria-pressed', 'true')
    await tools(page).getByRole('button', { name: 'Move toolbar' }).focus()
    await page.keyboard.press('ArrowLeft')
    await expect(tool(page, 'Two columns')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await settled(page)
    const columns = await boxOf(tools(page))
    expect(columns.width).toBeGreaterThan(rows.height * 0.9)
    const left = await boxOf(tool(page, 'Select'))
    const right = await boxOf(tool(page, 'Move the view'))
    expect(right.x).toBeGreaterThan(left.x + left.width - 1)
    expect(Math.abs(right.y - left.y)).toBeLessThan(2)
  })

  test('folds in two on its own where one row does not fit the window, and back where it does (#404)', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 800, height: 700 })
    await openBoard(page)
    await settled(page)

    // One row of all the tools runs past 800 pixels: the bar takes two rows.
    await expect(tools(page)).toHaveAttribute('data-double', 'true')
    const twoRows = tool(page, 'Two rows')
    await expect(twoRows).toHaveAttribute('aria-pressed', 'true')
    await expect(twoRows).toHaveAttribute('aria-disabled', 'true')
    await expect(twoRows).toHaveAttribute(
      'title',
      'One row does not fit the window, so the toolbar stays in two rows',
    )
    let bar = await boxOf(tools(page))
    expect(bar.x).toBeGreaterThanOrEqual(0)
    expect(bar.x + bar.width).toBeLessThanOrEqual(800)
    // Its switch cannot unfold it while the room is missing.
    await twoRows.click({ force: true })
    await expect(tools(page)).toHaveAttribute('data-double', 'true')

    // With room enough, it lies in one row again, as the person chose.
    await page.setViewportSize({ width: 1000, height: 700 })
    await expect(tools(page)).not.toHaveAttribute('data-double')
    await expect(twoRows).toHaveAttribute('aria-pressed', 'false')
    await expect(twoRows).not.toHaveAttribute('aria-disabled')
    await settled(page)
    bar = await boxOf(tools(page))
    expect(bar.x + bar.width).toBeLessThanOrEqual(1000)
  })

  test('at the side of a low window keeps inside it and puts what does not fit in its menu (#404)', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('boardcraft.board.toolbar-edge', 'left'),
    )
    await page.setViewportSize({ width: 1200, height: 520 })
    await openBoard(page)
    await settled(page)

    await expect(tools(page)).toHaveAttribute('data-double', 'true')
    await expect(tool(page, 'Two columns')).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    const bar = await boxOf(tools(page))
    expect(bar.y).toBeGreaterThanOrEqual(0)
    expect(bar.y + bar.height).toBeLessThanOrEqual(520)
    // The tools that do not fit are in the menu, and can be chosen there.
    await tool(page, 'More tools').click()
    await expect(page.getByRole('menuitem').first()).toBeVisible()
  })

  test('shows the colours of the sticky note in a flyout that opens towards the board', async ({
    page,
  }) => {
    await openBoard(page)

    await tool(page, 'Sticky note').click()

    const flyout = page.getByRole('group', {
      name: 'Colour of the sticky note',
    })
    await expect(flyout.getByRole('button')).toHaveCount(6)
    await expect(
      flyout.getByRole('button', { name: 'Yellow' }),
    ).toHaveAttribute('aria-pressed', 'true')
    const above = await boxOf(flyout)
    const bar = await boxOf(tools(page))
    expect(above.y + above.height).toBeLessThanOrEqual(bar.y)

    await tool(page, 'Shape').click()
    await expect(flyout).toHaveCount(0)
    await expect(
      page.getByRole('group', { name: 'Shape' }).getByRole('button'),
    ).toHaveCount(3)
  })

  test('a colour dragged from the flyout becomes a note where it is dropped', async ({
    page,
  }) => {
    await openBoard(page)
    await tool(page, 'Sticky note').click()
    const pink = page
      .getByRole('group', { name: 'Colour of the sticky note' })
      .getByRole('button', { name: 'Pink' })
    const from = await centreOf(pink)
    const drop = { x: 400, y: 300 }

    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(600, 500, { steps: 4 })
    await expect(page.locator('[data-slot="drag-ghost"]')).toBeVisible()
    await page.mouse.move(drop.x, drop.y, { steps: 4 })
    await page.mouse.up()

    await expect(page.locator('[data-slot="drag-ghost"]')).toHaveCount(0)
    const placed = elements(page, 'note')
    await expect(placed).toHaveCount(1)
    expect(contains(await boxOf(placed), drop)).toBe(true)
    await expect(placed.locator('.note-paper')).toHaveAttribute(
      'fill',
      '#fbcfe8',
    )
  })

  test('the colour of the next note is kept on the device across a reload', async ({
    page,
  }) => {
    await openBoard(page)
    const flyout = page.getByRole('group', {
      name: 'Colour of the sticky note',
    })
    await tool(page, 'Sticky note').click()
    await expect(
      flyout.getByRole('button', { name: 'Yellow' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await flyout.getByRole('button', { name: 'Blue' }).click()

    await page.reload()
    await tool(page, 'Sticky note').click()
    await expect(flyout.getByRole('button', { name: 'Blue' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await clickAt(page, { x: 400, y: 300 })
    const placed = elements(page, 'note')
    await expect(placed).toHaveCount(1)
    await expect(placed.locator('.note-paper')).toHaveAttribute(
      'fill',
      '#bfdbfe',
    )
  })

  test('new notes take the size of the instance', async ({
    page,
    boardServer,
  }) => {
    const details = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/boards/b-sprint' &&
        response.request().method() === 'GET',
    )
    await openBoard(page)
    const board = (await (await details).json()) as Record<string, unknown>
    await tool(page, 'Sticky note').click()
    await clickAt(page, middle(page))
    await expect.poll(() => boardServer.elements('b-sprint').length).toBe(1)
    expect(boardServer.elements('b-sprint')[0].data).toMatchObject({
      w: 144,
      h: 144,
    })

    // An administrator sets new notes to 120 while the board is open.
    await page.route('**/api/boards/b-sprint', (route) =>
      route.fulfill({ json: { ...board, noteSize: 120 } }),
    )
    await page.reload()
    await tool(page, 'Sticky note').click()
    const at = middle(page)
    await clickAt(page, { x: at.x - 300, y: at.y })
    await expect.poll(() => boardServer.elements('b-sprint').length).toBe(2)
    expect(boardServer.elements('b-sprint')[1].data).toMatchObject({
      w: 120,
      h: 120,
    })
  })

  test('new notes take the size a note was resized to, until "Default size"', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    await clickAt(page, await centreOf(element(page, 'n1')))
    const handle = await centreOf(page.locator('[data-handle="se"]'))
    await page.mouse.move(handle.x, handle.y)
    await page.mouse.down()
    await page.mouse.move(handle.x + 40, handle.y - 50, { steps: 6 })
    await page.mouse.up()
    await expect
      .poll(() => boardServer.elements('b-sprint')[0].data?.h)
      .toBeLessThan(150)
    const { w, h } = boardServer.elements('b-sprint')[0].data as {
      w: number
      h: number
    }
    expect(w).toBeGreaterThan(200)

    await page.reload()
    await tool(page, 'Sticky note').click()
    const at = middle(page)
    await clickAt(page, { x: at.x - 300, y: at.y + 150 })
    await expect.poll(() => boardServer.elements('b-sprint').length).toBe(2)
    const placed = boardServer.elements('b-sprint')[1]
    expect(placed.data).toMatchObject({ w, h })

    await page.keyboard.press('Escape')
    await clickAt(page, await centreOf(element(page, placed.id)))
    await selectionBar(page)
      .getByRole('button', { name: 'Default size' })
      .click()
    await expect
      .poll(() => boardServer.elements('b-sprint')[1].data)
      .toMatchObject({ w: 144, h: 144 })

    await page.reload()
    await tool(page, 'Sticky note').click()
    await clickAt(page, { x: at.x + 300, y: at.y + 150 })
    await expect.poll(() => boardServer.elements('b-sprint').length).toBe(3)
    expect(boardServer.elements('b-sprint')[2].data).toMatchObject({
      w: 144,
      h: 144,
    })
  })

  test('the flyout stays open while several notes are dragged out, until it is closed', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    await tool(page, 'Sticky note').click()
    const flyout = page.getByRole('group', {
      name: 'Colour of the sticky note',
    })
    const drops = [
      { name: 'Pink', at: { x: 250, y: 200 } },
      { name: 'Yellow', at: { x: 450, y: 200 } },
      { name: 'Green', at: { x: 650, y: 200 } },
    ]
    for (const [index, { name, at }] of drops.entries()) {
      const from = await centreOf(flyout.getByRole('button', { name }))
      await page.mouse.move(from.x, from.y)
      await page.mouse.down()
      await page.mouse.move(at.x, at.y, { steps: 8 })
      await page.mouse.up()
      await expect(elements(page, 'note')).toHaveCount(index + 1)
      await expect(flyout).toBeVisible()
    }
    await expect(tool(page, 'Sticky note')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    // Dragged out, nothing is selected and no note is opened for typing.
    await expect(selectionBar(page)).toHaveCount(0)
    await expect(page.getByRole('textbox')).toHaveCount(0)

    await tool(page, 'Sticky note').click()
    await expect(flyout).toHaveCount(0)
    await tool(page, 'Sticky note').click()
    await expect(flyout).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(flyout).toHaveCount(0)
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
  })

  test('a shape dragged out keeps the flyout, a click on the board puts the tool down', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    await tool(page, 'Shape').click()
    const flyout = page.getByRole('group', { name: 'Shape' })
    const from = await centreOf(flyout.getByRole('button').first())
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(300, 250, { steps: 8 })
    await page.mouse.up()
    await expect(elements(page, 'shape')).toHaveCount(1)
    await expect(flyout).toBeVisible()

    await clickAt(page, { x: 600, y: 250 })
    await expect(elements(page, 'shape')).toHaveCount(2)
    await expect(flyout).toHaveCount(0)
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
  })

  test('the highlighter lays a see-through band over text, also in the exported image', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', shape('s1', { text: 'Readable' }))
    await openBoard(page)
    const words = await boxOf(element(page, 's1').getByText('Readable'))

    await tool(page, 'Pen').click()
    const flyout = page.getByRole('group', { name: 'Pen', exact: true })
    await flyout.getByRole('button', { name: 'Orange' }).click()
    await flyout.getByRole('button', { name: 'Highlighter' }).click()
    const y = words.y + words.height / 2
    await drag(
      page,
      { x: words.x - 10, y },
      { x: words.x + words.width + 10, y },
    )

    const band = elements(page, 'pen')
    await expect(band).toHaveCount(1)
    await expect(band).toHaveAttribute('stroke-width', '16')
    expect(Number(await css(band, 'stroke-opacity'))).toBeCloseTo(0.35)
    // The band tints the words orange, and the letters still stand out dark.
    const seen = await distinctColours(page, words)
    expect(seen.some(([r, , b]) => r - b > 60 && r > 200)).toBe(true)
    expect(seen.some((rgb) => Math.max(...rgb) < 120)).toBe(true)

    await boardMenu(page).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Export as image' }).click()
    const bytes = await readFile(await (await download).path())
    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })
})

test.describe('drawing on the board', () => {
  test('a sticky note is placed with a click and typed at once', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)
    const at = { x: 500, y: 350 }

    await page.keyboard.press('n')
    await expect(tool(page, 'Sticky note')).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await clickAt(page, at)
    await expect(textField(page)).toBeFocused()
    await page.keyboard.type('Idea')
    await page.keyboard.press('Escape')

    const placed = elements(page, 'note')
    await expect(placed).toHaveCount(1)
    await expect(placed).toContainText('Idea')
    expect(contains(await boxOf(placed), at)).toBe(true)
    // Back at "Select", so that the note can be moved at once.
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')
    await expect
      .poll(() => boardServer.elements('b-sprint').map((e) => e.data?.text))
      .toEqual(['Idea'])
  })

  test('a shape is drawn across the dragged area, in the chosen form', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)

    await tool(page, 'Shape').click()
    await page
      .getByRole('group', { name: 'Shape' })
      .getByRole('button', { name: 'Ellipse' })
      .click()
    await drag(page, { x: 400, y: 300 }, { x: 640, y: 440 })

    const drawn = elements(page, 'shape')
    await expect(drawn).toHaveCount(1)
    await expect(drawn.locator('ellipse')).toHaveCount(1)
    const box = await boxOf(drawn)
    expect(box.width).toBeGreaterThan(236)
    expect(box.width).toBeLessThan(246)
    expect(box.height).toBeGreaterThan(136)
    expect(box.height).toBeLessThan(146)
  })

  test('text is written where the board is clicked', async ({ page }) => {
    await openBoard(page)

    await page.keyboard.press('t')
    await clickAt(page, { x: 420, y: 300 })
    await page.keyboard.type('Agenda')
    // A click beside it ends the writing.
    await clickAt(page, { x: 900, y: 600 })

    const written = elements(page, 'text')
    await expect(written).toHaveCount(1)
    await expect(written).toContainText('Agenda')
    await expect(textField(page)).toHaveCount(0)
  })

  test('the pen draws a stroke and stays chosen for the next one', async ({
    page,
  }) => {
    await openBoard(page)

    await page.keyboard.press('p')
    await drag(page, { x: 400, y: 300 }, { x: 520, y: 360 })
    await drag(page, { x: 400, y: 420 }, { x: 520, y: 480 })

    await expect(elements(page, 'pen')).toHaveCount(2)
    await expect(tool(page, 'Pen')).toHaveAttribute('aria-pressed', 'true')
  })

  test('writing on a sticky note stays on it: cut off at its edge, whole again, and moved with it', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const paper = element(page, 'n1').locator('.note-paper')
    const card = await boxOf(paper)
    const y = card.y + card.height / 2

    await tool(page, 'Pen').click()
    const flyout = page.getByRole('group', { name: 'Pen', exact: true })
    await flyout.getByRole('button', { name: 'Red' }).click()
    await flyout.getByRole('button', { name: 'Bold' }).click()
    await drag(
      page,
      { x: card.x + card.width * 0.15, y },
      { x: card.x + card.width * 0.85, y },
    )
    await expect
      .poll(
        () =>
          boardServer.elements('b-sprint').find((e) => e.type === 'pen')?.data
            ?.note,
      )
      .toBe('n1')

    // Narrowed to half, the note hides the end of the stroke; widened again, it shows it.
    await page.keyboard.press('v')
    await clickAt(page, {
      x: card.x + card.width / 2,
      y: card.y + card.height * 0.8,
    })
    const rightEdge = {
      x: card.x + card.width + 2,
      y: card.y + card.height * 0.8,
    }
    const half = { x: card.x + card.width / 2 + 2, y: rightEdge.y }
    await drag(page, rightEdge, half)
    const hidden = {
      x: card.x + card.width * 0.6,
      y: y - 4,
      width: card.width * 0.2,
      height: 8,
    }
    const red = ([r, g, b]: number[]) => r > 180 && r - g > 100 && r - b > 100
    expect((await distinctColours(page, hidden)).some(red)).toBe(false)
    await drag(page, half, rightEdge)
    expect((await distinctColours(page, hidden)).some(red)).toBe(true)

    // Dragged away, the note takes the stroke along.
    const before = await boxOf(elements(page, 'pen'))
    await drag(
      page,
      { x: card.x + card.width / 2, y: card.y + card.height * 0.8 },
      { x: card.x + card.width / 2 + 150, y: card.y + card.height * 0.8 + 60 },
    )
    // Let go, the note settles back from being lifted.
    await settled(page)
    const after = await boxOf(elements(page, 'pen'))
    expect(after.x - before.x).toBeCloseTo(150, 0)
    expect(after.y - before.y).toBeCloseTo(60, 0)
  })

  test('an arrow drawn between two elements follows them when they move', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0, text: 'From' }),
      shape('s1', { x: 420, y: 36, text: 'To' }),
    )
    await openBoard(page)
    const from = await centreOf(element(page, 'n1'))
    const to = await centreOf(element(page, 's1'))

    await page.keyboard.press('a')
    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move((from.x + to.x) / 2, from.y, { steps: 4 })
    await page.mouse.move(to.x, to.y, { steps: 4 })
    // The element the arrow would be attached to is marked.
    await expect(page.locator('[data-slot="attach-target"]')).toBeVisible()
    await page.mouse.up()

    const arrow = elements(page, 'line')
    await expect(arrow).toHaveCount(1)
    await expect(arrow.locator('polygon')).toHaveCount(1)
    // It runs between the borders of the two, not from middle to middle.
    const before = await boxOf(arrow.locator('path'))
    const target = await boxOf(element(page, 's1'))
    expect(before.x + before.width).toBeLessThanOrEqual(target.x + 2)
    await expect
      .poll(() => {
        const stored = boardServer
          .elements('b-sprint')
          .find((e) => e.type === 'line')?.data as
          { from: { element?: string }; to: { element?: string } } | undefined
        return [stored?.from.element, stored?.to.element]
      })
      .toEqual(['n1', 's1'])

    // Move the shape down: the arrow's end goes with it.
    await page.keyboard.press('Escape')
    await drag(page, to, { x: to.x, y: to.y + 200 })

    const after = await boxOf(arrow.locator('path'))
    expect(after.height).toBeGreaterThan(before.height + 100)
    const moved = await boxOf(element(page, 's1'))
    expect(moved.y).toBeCloseTo(target.y + 200, 0)
  })

  test('an arrow from a docking point docks at a side, bends at right angles and stays so after a reload', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0, text: 'From' }),
      shape('s1', { x: 420, y: 36, text: 'To' }),
    )
    await openBoard(page)
    const storedLine = () =>
      boardServer.elements('b-sprint').find((e) => e.type === 'line')?.data as
        | {
            from: { element?: string; side?: string }
            to: { element?: string; side?: string }
            route?: string
          }
        | undefined

    // Over the note its markers appear; from the right one an arrow is dragged
    // onto the left marker of the shape, which is marked as the end comes near.
    await page.mouse.move(...xy(await centreOf(element(page, 'n1'))))
    await expect(marker(page, 'n1', 'right')).toBeVisible()
    const start = await centreOf(marker(page, 'n1', 'right'))
    const shapeBox = await boxOf(element(page, 's1'))
    const end = { x: shapeBox.x - 20, y: shapeBox.y + shapeBox.height / 2 }
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move((start.x + end.x) / 2, start.y, { steps: 4 })
    await page.mouse.move(end.x, end.y, { steps: 4 })
    await expect(page.locator('[data-marked]')).toHaveAttribute(
      'data-marker-of',
      's1',
    )
    await page.mouse.up()

    await expect
      .poll(() => [storedLine()?.from, storedLine()?.to])
      .toEqual([
        expect.objectContaining({ element: 'n1', side: 'right' }),
        expect.objectContaining({ element: 's1', side: 'left' }),
      ])
    const arrow = elements(page, 'line')
    await expect(arrow).toHaveCount(1)
    await expect(selectionBar(page)).toBeVisible()

    // Moved down, the shape keeps the arrow at the middle of its left side.
    await page.keyboard.press('Escape')
    const to = await centreOf(element(page, 's1'))
    await drag(page, to, { x: to.x + 40, y: to.y + 200 })
    await expect.poll(async () => arrowTip(arrow)).toEqual({ x: 460, y: 288 })

    // As an elbow arrow it runs only horizontally and vertically.
    const [first, last] = [
      (await pathPoints(arrow))[0],
      (await pathPoints(arrow)).at(-1)!,
    ]
    const zoom = (await boxOf(element(page, 's1'))).width / 176
    const origin = await boxOf(element(page, 'n1'))
    await clickAt(page, {
      x: origin.x + ((first.x + last.x) / 2) * zoom,
      y: origin.y + ((first.y + last.y) / 2) * zoom,
    })
    await chooseInBar(page, 'Line', 'Elbow')
    await expect.poll(() => storedLine()?.route).toBe('elbow')
    let points = await pathPoints(arrow)
    expect(points.length).toBeGreaterThan(2)
    expect(isOrthogonal(points)).toBe(true)

    // After a reload it is the same.
    await page.reload()
    await expect(canvas(page)).toBeVisible()
    await expect(elements(page, 'line')).toHaveCount(1)
    points = await pathPoints(elements(page, 'line'))
    expect(points.length).toBeGreaterThan(2)
    expect(isOrthogonal(points)).toBe(true)
    expect(await arrowTip(elements(page, 'line'))).toEqual({ x: 460, y: 288 })
  })

  test('an arrow gets a label at its middle that follows it and stays after a reload', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0, text: 'From' }),
      shape('s1', { x: 420, y: 36, text: 'To' }),
      {
        ...line('l1', {
          from: { x: 0, y: 0, element: 'n1', side: 'right' },
          to: { x: 0, y: 0, element: 's1', side: 'left' },
        }),
        z: 3,
      },
    )
    await openBoard(page)
    const arrow = element(page, 'l1')
    const label = arrow.locator('[data-label]')
    /** The middle of the label's background and of the arrow, in board units. */
    const labelMiddle = async () => {
      const rect = label.locator('rect')
      const [x, y, w, h] = await Promise.all(
        ['x', 'y', 'width', 'height'].map(async (name) =>
          Number(await rect.getAttribute(name)),
        ),
      )
      return { x: Math.round(x + w / 2), y: Math.round(y + h / 2) }
    }
    const arrowMiddle = async () => {
      // The stroke stops inside the arrowhead: the end of the arrow is its tip.
      const [first, last] = [
        (await pathPoints(arrow))[0],
        await arrowTip(arrow),
      ]
      return {
        x: Math.round((first.x + last.x) / 2),
        y: Math.round((first.y + last.y) / 2),
      }
    }

    await page.mouse.dblclick(...xy(await centreOf(arrow.locator('path'))))
    const field = page.getByRole('textbox', { name: 'Label' })
    await expect(field).toBeFocused()
    await field.pressSequentially('yes')
    await page.keyboard.press('Enter')

    await expect(field).toBeHidden()
    await expect(label).toHaveText('yes')
    await expect
      .poll(
        () =>
          boardServer.elements('b-sprint').find((e) => e.id === 'l1')?.data
            ?.label,
      )
      .toBe('yes')
    expect(await labelMiddle()).toEqual(await arrowMiddle())

    // The shape moves down: the label stays at the middle of the arrow.
    await page.keyboard.press('Escape')
    const to = await centreOf(element(page, 's1'))
    await drag(page, to, { x: to.x, y: to.y + 200 })
    await expect
      .poll(async () => (await labelMiddle()).y)
      .toBe((await arrowMiddle()).y)
    expect(await labelMiddle()).toEqual(await arrowMiddle())

    // A click on the label selects the arrow.
    await page.keyboard.press('Escape')
    await clickAt(page, await centreOf(label))
    await expect(selectionBar(page)).toBeVisible()
    await expect(
      selectionBar(page).getByRole('button', { name: 'Edit label' }),
    ).toBeVisible()

    await page.reload()
    await expect(canvas(page)).toBeVisible()
    await expect(element(page, 'l1').locator('[data-label]')).toHaveText('yes')
  })

  test('a line gets heads at both ends, a style, a width and a curve, shown on the board and in the next arrow', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0, text: 'From' }),
      shape('s1', { x: 420, y: 236, text: 'To' }),
      line('l1', {
        from: { x: 0, y: 0, element: 'n1', side: 'right' },
        to: { x: 0, y: 0, element: 's1', side: 'top' },
        width: 3,
      }),
    )
    await openBoard(page)
    const storedLine = (id: string) =>
      boardServer.elements('b-sprint').find((e) => e.id === id)?.data as
        Record<string, unknown> | undefined

    // The straight line runs from (168, 84) to (508, 236); its middle selects it.
    const lineEl = element(page, 'l1')
    const points = await pathPoints(lineEl)
    const zoom = (await boxOf(element(page, 's1'))).width / 176
    const origin = await boxOf(element(page, 'n1'))
    await clickAt(page, {
      x: origin.x + ((points[0].x + points.at(-1)!.x) / 2) * zoom,
      y: origin.y + ((points[0].y + points.at(-1)!.y) / 2) * zoom,
    })
    await expect(selectionBar(page)).toBeVisible()

    await chooseInBar(page, 'Head at the start', 'Circle')
    await chooseInBar(page, 'Head at the end', "Crow's foot")
    await chooseInBar(page, 'Line', 'Dotted')
    await chooseInBar(page, 'Line', 'Thick')
    await chooseInBar(page, 'Line', 'Curved')
    await expect
      .poll(() => storedLine('l1'))
      .toMatchObject({
        startHead: true,
        startKind: 'circle',
        endHead: true,
        endKind: 'crowfoot',
        dash: 'dotted',
        width: 6,
        route: 'curved',
      })

    await expect(lineEl.locator('[data-head="circle"]')).toHaveCount(1)
    await expect(lineEl.locator('[data-head="crowfoot"]')).toHaveCount(1)
    await expect(lineEl.locator('path').first()).toHaveAttribute(
      'stroke-dasharray',
      '0 12',
    )
    // A curve: many points, leaving the note to the right and entering the shape from above.
    const curve = await pathPoints(lineEl)
    expect(curve.length).toBeGreaterThan(10)
    expect(curve[1].x).toBeGreaterThan(curve[0].x)
    expect(curve.at(-2)!.y).toBeLessThan(curve.at(-1)!.y)

    // The next arrow is drawn the same way, also after a reload.
    await page.reload()
    await expect(canvas(page)).toBeVisible()
    await tool(page, 'Arrow').click()
    await page.mouse.move(100, 600)
    await page.mouse.down()
    await page.mouse.move(200, 650, { steps: 4 })
    await page.mouse.move(300, 700, { steps: 4 })
    await page.mouse.up()
    await expect
      .poll(
        () =>
          boardServer
            .elements('b-sprint')
            .find((e) => e.type === 'line' && e.id !== 'l1')?.data,
      )
      .toMatchObject({
        startKind: 'circle',
        endKind: 'crowfoot',
        dash: 'dotted',
        width: 6,
        route: 'curved',
      })
  })

  test('an arrow from a docking point let go on the empty board brings a copy to type into', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', shape('s1', { color: 'blue', fill: true }))
    await openBoard(page)

    await page.mouse.move(...xy(await centreOf(element(page, 's1'))))
    const start = await centreOf(marker(page, 's1', 'bottom'))
    await page.mouse.move(start.x, start.y)
    await page.mouse.down()
    await page.mouse.move(start.x, start.y + 60, { steps: 4 })
    await page.mouse.move(start.x, start.y + 160, { steps: 4 })
    await expect(page.locator('[data-slot="copy-outline"]')).toBeVisible()
    await page.mouse.up()

    await expect(textField(page)).toBeFocused()
    await page.keyboard.type('Next')
    await page.keyboard.press('Escape')

    await expect(elements(page, 'shape')).toHaveCount(2)
    const copy = elements(page, 'shape').filter({ hasText: 'Next' })
    await expect(copy).toHaveCount(1)
    const copyBox = await boxOf(copy)
    const sourceBox = await boxOf(element(page, 's1'))
    expect(copyBox.width).toBeCloseTo(sourceBox.width, 0)
    expect(copyBox.y).toBeGreaterThan(sourceBox.y + sourceBox.height)
    await expect
      .poll(() => {
        const stored = boardServer
          .elements('b-sprint')
          .find((e) => e.type === 'line')?.data as
          { to: { side?: string } } | undefined
        return stored?.to.side
      })
      .toBe('top')
  })

  test('a click on a docking point twice brings two copies that do not lie on each other', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'Start' }))
    await openBoard(page)
    const source = await centreOf(element(page, 'n1'))

    for (let i = 0; i < 2; i++) {
      await page.mouse.move(source.x, source.y)
      await clickAt(page, await centreOf(marker(page, 'n1', 'right')))
      await expect(textField(page)).toBeFocused()
      await page.keyboard.press('Escape')
    }

    await expect(elements(page, 'note')).toHaveCount(3)
    await expect(elements(page, 'line')).toHaveCount(2)
    const [first, second] = await Promise.all(
      (await elements(page, 'note').all()).slice(1).map((copy) => boxOf(copy)),
    )
    expect(overlap(first, second)).toBe(false)
  })

  test('undo and redo take back and repeat the last step', async ({ page }) => {
    await openBoard(page)
    const undo = history(page).getByRole('button', { name: 'Undo' })
    const redo = history(page).getByRole('button', { name: 'Redo' })
    await expect(undo).toBeDisabled()

    await page.keyboard.press('s')
    await clickAt(page, { x: 500, y: 350 })
    await expect(elements(page, 'shape')).toHaveCount(1)

    await undo.click()
    await expect(elements(page)).toHaveCount(0)
    await expect(undo).toBeDisabled()
    await redo.click()
    await expect(elements(page, 'shape')).toHaveCount(1)

    await page.keyboard.press('ControlOrMeta+z')
    await expect(elements(page)).toHaveCount(0)
    await page.keyboard.press('ControlOrMeta+Shift+z')
    await expect(elements(page, 'shape')).toHaveCount(1)
  })

  test('the bar at the selection changes the colour, the order and deletes', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'One' }))
    await openBoard(page)
    await expect(selectionBar(page)).toHaveCount(0)

    await clickAt(page, await centreOf(element(page, 'n1')))

    await expect(selectionBar(page)).toBeVisible()
    // It lies beside the selection, not on it.
    expect(
      overlap(
        await boxOf(selectionBar(page)),
        await boxOf(element(page, 'n1')),
      ),
    ).toBe(false)
    await selectionBar(page).getByRole('button', { name: 'Colour' }).click()
    await page.getByRole('menuitem', { name: 'Green' }).click()
    await expect(element(page, 'n1').locator('.note-paper')).toHaveAttribute(
      'fill',
      '#bbf7d0',
    )

    await selectionBar(page).getByRole('button', { name: 'Duplicate' }).click()
    await expect(elements(page, 'note')).toHaveCount(2)
    await selectionBar(page).getByRole('button', { name: 'Delete' }).click()
    await expect(elements(page, 'note')).toHaveCount(1)
    await expect(selectionBar(page)).toHaveCount(0)
  })

  test('a shape over a note takes a colour from the palette that the note shows through, also after a reload', async ({
    page,
    boardServer,
  }) => {
    // The shape lies over the note and reaches beyond it on the right.
    boardServer.has('b-sprint', note('n1', { x: 0, y: 0, w: 176, h: 176 }), {
      ...shape('s1', { x: -20, y: -20, w: 420, h: 216, text: 'Area' }),
      z: 2,
    })
    await openBoard(page)
    const noteBox = await boxOf(element(page, 'n1'))
    const shapeBox = await boxOf(element(page, 's1'))

    // Beside the note, inside the shape: only the shape is hit there.
    await clickAt(page, {
      x: noteBox.x + noteBox.width + 60,
      y: noteBox.y + 30,
    })
    await selectionBar(page).getByRole('button', { name: 'Colour' }).click()
    const palette = page.getByRole('dialog', { name: 'Colour of the shape' })
    await palette.getByRole('radio', { name: 'Magenta' }).click()
    const slider = palette.getByRole('slider', { name: 'Opacity' })
    await slider.focus()
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowLeft')
    await expect(slider).toHaveAttribute('aria-valuetext', '40 %')
    await page.keyboard.press('Escape')
    await clickAt(page, { x: shapeBox.x + shapeBox.width + 80, y: 120 })
    await expect(selectionBar(page)).toHaveCount(0)

    const rect = element(page, 's1').locator('rect')
    await expect(rect).toHaveAttribute('fill', '#e879f9')
    await expect(rect).toHaveAttribute('fill-opacity', '0.4')
    // Over the note, the yellow shows through the magenta.
    const [overNote] = await distinctColours(page, {
      x: noteBox.x + 20,
      y: noteBox.y + 20,
      width: 2,
      height: 2,
    })
    const expected = [
      0.4 * 232 + 0.6 * 253,
      0.4 * 121 + 0.6 * 230,
      0.4 * 249 + 0.6 * 138,
    ]
    overNote.forEach((channel, index) =>
      expect(Math.abs(channel - expected[index])).toBeLessThan(8),
    )
    // The text is written dark and stays readable on the background beside the note.
    const text = element(page, 's1').locator('text')
    await expect(text).toHaveAttribute('fill', '#111827')
    const [beside] = await distinctColours(page, {
      x: noteBox.x + noteBox.width + 40,
      y: shapeBox.y + shapeBox.height - 12,
      width: 2,
      height: 2,
    })
    expect(contrastRatio([17, 24, 39], beside)).toBeGreaterThanOrEqual(4.5)

    await expect
      .poll(
        () => boardServer.elements('b-sprint').find((e) => e.id === 's1')?.data,
      )
      .toMatchObject({ color: 'magenta', fill: true, fillOpacity: 40 })
    await page.reload()
    await expect(canvas(page)).toBeVisible()
    await expect(element(page, 's1').locator('rect')).toHaveAttribute(
      'fill-opacity',
      '0.4',
    )
    await expect(element(page, 's1').locator('rect')).toHaveAttribute(
      'fill',
      '#e879f9',
    )

    await boardMenu(page).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Export as image' }).click()
    const bytes = await readFile(await (await download).path())
    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('in the palette, the arrow keys choose and the focus shows apart from the chosen colour', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', shape('s1', { color: 'blue', fill: true }))
    await openBoard(page)
    await clickAt(page, await centreOf(element(page, 's1')))
    await selectionBar(page).getByRole('button', { name: 'Colour' }).focus()
    await page.keyboard.press('Enter')
    const palette = page.getByRole('dialog', { name: 'Colour of the shape' })
    const field = (name: string) =>
      palette.getByRole('radio', { name, exact: true })
    const look = (name: string) =>
      field(name).evaluate((node) => {
        const style = getComputedStyle(node)
        return {
          outline: style.outlineStyle,
          colour: style.outlineColor,
          chosen: style.boxShadow.includes('rgb(47, 91, 234)'),
        }
      })
    await expect(field('Blue')).toBeFocused()
    expect(await look('Blue')).toEqual({
      outline: 'solid',
      colour: 'rgb(17, 24, 39)',
      chosen: true,
    })

    await page.keyboard.press('ArrowRight')

    await expect(field('Purple')).toBeFocused()
    await expect(field('Purple')).toHaveAttribute('aria-checked', 'true')
    await expect
      .poll(
        () =>
          boardServer.elements('b-sprint').find((e) => e.id === 's1')?.data
            ?.color,
      )
      .toBe('purple')
    // The marks fade, so they are read once they have come to rest.
    await expect.poll(() => look('Blue')).toMatchObject({ chosen: false })
    await page.keyboard.press('Tab')
    await expect(palette.getByRole('slider', { name: 'Opacity' })).toBeFocused()
    await expect
      .poll(() => look('Purple'))
      .toMatchObject({ outline: 'none', chosen: true })
  })

  test('the wheel moves the view, with Ctrl it zooms at the pointer', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const level = history(page).getByRole('button', { name: /back to 100 %/ })
    const before = await boxOf(element(page, 'n1'))

    await page.mouse.move(300, 300)
    await page.mouse.wheel(0, 120)
    await expect
      .poll(async () => (await boxOf(element(page, 'n1'))).y)
      .toBeCloseTo(before.y - 120, 0)

    await page.keyboard.down('Control')
    await page.mouse.wheel(0, -200)
    await page.keyboard.up('Control')
    await expect(level).not.toHaveAccessibleName(/^Zoom 100 %/)
    const zoomed = await boxOf(element(page, 'n1'))
    expect(zoomed.width).toBeGreaterThan(before.width)

    await level.click()
    await expect(level).toHaveAccessibleName(/^Zoom 100 %/)
  })

  test('dragging with the right button moves the view, a right click opens the menu', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const before = await centreOf(element(page, 'n1'))

    // Pressed on the note, the right button moves the view and not the note.
    await page.mouse.move(before.x, before.y)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(before.x + 60, before.y + 40, { steps: 5 })
    await expect(canvas(page)).toHaveCSS('cursor', 'grabbing')
    await page.mouse.move(before.x + 120, before.y + 80, { steps: 5 })
    await page.mouse.up({ button: 'right' })
    const after = await centreOf(element(page, 'n1'))
    expect(after.x).toBeCloseTo(before.x + 120, 0)
    expect(after.y).toBeCloseTo(before.y + 80, 0)
    expect(boardServer.elements('b-sprint')[0].data).toMatchObject({
      x: 0,
      y: 0,
    })
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(canvas(page)).not.toHaveCSS('cursor', 'grabbing')

    // A click with a shaky hand still opens the menu, and the view stays.
    await page.mouse.move(after.x, after.y)
    await page.mouse.down({ button: 'right' })
    await page.mouse.move(after.x + 2, after.y + 1)
    await page.mouse.up({ button: 'right' })
    await expect(page.getByRole('menu')).toBeVisible()
    await expect(
      page.getByRole('menuitem', { name: 'Duplicate' }),
    ).toBeVisible()
    expect(await centreOf(element(page, 'n1'))).toEqual(after)
  })

  test('resizing selects no text on the board, while the text of an element being edited can be selected', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { text: 'Hello world' }),
      note('n2', { x: 240, text: 'Other note' }),
    )
    await openBoard(page)
    // What Safari does despite select-none: a selection of the text on the board is begun.
    const selectionBegun = (selector: string) =>
      page.evaluate((selector) => {
        const target = document.querySelector(selector)!
        const event = new Event('selectstart', {
          bubbles: true,
          cancelable: true,
        })
        target.dispatchEvent(event)
        return !event.defaultPrevented
      }, selector)
    const selected = () =>
      page.evaluate(() => window.getSelection()?.toString() ?? '')

    await clickAt(page, await centreOf(element(page, 'n1')))
    // A selection left from before goes with the press on the handle.
    await page.evaluate(() => {
      const text = document.querySelector('#board-canvas-description')!
      window.getSelection()!.selectAllChildren(text)
    })
    expect(await selected()).toContain('The board.')
    const handle = await centreOf(page.locator('[data-handle="se"]'))
    await page.mouse.move(handle.x, handle.y)
    await page.mouse.down()
    expect(await selected()).toBe('')
    await page.mouse.move(handle.x + 60, handle.y + 40, { steps: 4 })
    expect(await selectionBegun('[data-element="n2"] text')).toBe(false)
    expect(await selectionBegun('[data-element="n1"]')).toBe(false)
    await page.mouse.move(handle.x - 30, handle.y - 20, { steps: 4 })
    await page.mouse.up()
    expect(await selected()).toBe('')

    const centre = await centreOf(element(page, 'n1'))
    await page.mouse.dblclick(centre.x, centre.y)
    await expect(textField(page)).toBeFocused()
    expect(await selectionBegun('[aria-label="Text"]')).toBe(true)
  })

  test('picking several elements selects no text of the page, outside the board neither (#279)', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { text: 'Hello world' }),
      note('n2', { x: 240, text: 'Other note' }),
    )
    await openBoard(page)
    const selected = () =>
      page.evaluate(() => window.getSelection()?.toString() ?? '')
    // What Safari does with Shift held: the text of the whole page is selected.
    const selectPage = () =>
      page.evaluate(() =>
        window.getSelection()!.selectAllChildren(document.body),
      )
    // Whether the browser may do what a press does by default, such as extending a selection.
    await page.evaluate(() => {
      window.addEventListener('pointerdown', (event) => {
        document.body.dataset.pressDefault = String(!event.defaultPrevented)
      })
    })
    const pressDefault = () =>
      page.evaluate(() => document.body.dataset.pressDefault)

    await clickAt(page, await centreOf(element(page, 'n1')))
    expect(await pressDefault()).toBe('true')
    const other = await centreOf(element(page, 'n2'))
    await page.keyboard.down('Shift')
    await page.mouse.move(other.x, other.y)
    await page.mouse.down()
    expect(await pressDefault()).toBe('false')
    await selectPage()
    await expect.poll(selected).toBe('')
    await page.mouse.move(other.x + 200, other.y + 100, { steps: 4 })
    await page.mouse.up()
    await page.keyboard.up('Shift')
    expect(await selected()).toBe('')

    // A frame drawn from the empty board over the islands selects no text on its way either.
    await page.mouse.move(20, 450)
    await page.mouse.down()
    await selectPage()
    await expect.poll(selected).toBe('')
    await page.mouse.move(700, 880, { steps: 6 })
    await page.mouse.up()
    expect(await selected()).toBe('')

    // Once the press is over, the page keeps a selection made on purpose.
    await selectPage()
    await page.waitForTimeout(100)
    expect(await selected()).not.toBe('')
  })
})

test.describe('snapping and the menu of the selection', () => {
  const snapping = (page: Page) =>
    page.getByRole('button', { name: 'Snapping' })
  const guides = (page: Page) => page.locator('[data-slot="snap-guide"]')

  test('a shape dragged near a note lines up with its top edge, with a guide line while dragging', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0 }),
      shape('s1', { x: 312, y: 96 }),
    )
    await openBoard(page)
    const top = (await boxOf(element(page, 'n1'))).y
    const from = await centreOf(element(page, 's1'))
    const shapeTop = (await boxOf(element(page, 's1'))).y
    // Three pixels short of the note's top edge: close enough to snap.
    const to = { x: from.x, y: from.y + top - shapeTop + 3 }

    await page.mouse.move(from.x, from.y)
    await page.mouse.down()
    await page.mouse.move(to.x, (from.y + to.y) / 2, { steps: 4 })
    await page.mouse.move(to.x, to.y, { steps: 4 })
    await expect(guides(page)).toHaveCount(1)
    const guide = await boxOf(guides(page))
    expect(Math.abs(guide.y - top)).toBeLessThan(2)
    // The guide stands out from the board as a part of a control does, even on a line of the grid.
    const strip = await distinctColours(page, {
      x: guide.x + guide.width / 2,
      y: guide.y - 3,
      width: 1,
      height: 7,
    })
    const ratios = strip.flatMap((a) => strip.map((b) => contrastRatio(a, b)))
    expect(Math.max(...ratios)).toBeGreaterThanOrEqual(3)
    await page.mouse.up()

    await expect(guides(page)).toHaveCount(0)
    await expect
      .poll(
        () => boardServer.elements('b-sprint').find((e) => e.id === 's1')?.data,
      )
      .toMatchObject({ x: 312, y: 0 })
    expect(Math.abs((await boxOf(element(page, 's1'))).y - top)).toBeLessThan(2)
  })

  test('"Snap to grid" turned off stays off after a reload', async ({
    page,
  }) => {
    await openBoard(page)
    await expect(snapping(page)).toHaveAttribute('data-snapping', 'on')

    await snapping(page).click()
    const grid = page.getByRole('menuitemcheckbox', { name: 'Snap to grid' })
    await expect(grid).toHaveAttribute('aria-checked', 'true')
    await grid.click()
    await expect(grid).toHaveAttribute('aria-checked', 'false')
    await expect(
      page.getByRole('menuitemcheckbox', { name: 'Snap to elements' }),
    ).toBeVisible()
    await page.keyboard.press('Escape')

    await page.reload()
    await expect(canvas(page)).toBeVisible()
    await snapping(page).click()
    await expect(
      page.getByRole('menuitemcheckbox', { name: 'Snap to grid' }),
    ).toHaveAttribute('aria-checked', 'false')
    await expect(
      page.getByRole('menuitemcheckbox', { name: 'Snap to elements' }),
    ).toHaveAttribute('aria-checked', 'true')
  })

  test('three notes distributed from the menu of a right click get equal gaps', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { x: 0, y: 0 }),
      note('n2', { x: 120, y: 30 }),
      note('n3', { x: 320, y: 0 }),
    )
    await openBoard(page)
    await page.keyboard.press('ControlOrMeta+a')

    const at = await centreOf(element(page, 'n1'))
    await page.mouse.click(at.x, at.y, { button: 'right' })
    const menu = page.getByRole('menu', { name: 'Selection' })
    await expect(menu).toBeVisible()
    await menu
      .getByRole('menuitem', { name: 'Distribute horizontally' })
      .click()

    await expect(menu).toHaveCount(0)
    await expect
      .poll(() =>
        boardServer
          .elements('b-sprint')
          .sort((a, b) => a.id.localeCompare(b.id))
          .map((e) => [e.data?.x, e.data?.y]),
      )
      .toEqual([
        [0, 0],
        [160, 30],
        [320, 0],
      ])
    await expect(selectionBar(page)).toBeVisible()
  })
})

test.describe('picture of the board', () => {
  test('"Export as image" downloads a PNG named after the board', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { text: 'Idea' }),
      shape('s1', { x: 300, y: 0 }),
      line('l1', {
        from: { x: 0, y: 0, element: 'n1' },
        to: { x: 0, y: 0, element: 's1' },
      }),
    )
    await openBoard(page)

    await boardMenu(page).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Export as image' }).click()
    const file = await download

    // Playwright's WebKit puts an underscore for the space.
    expect(file.suggestedFilename()).toMatch(/^Sprint[ _]planning\.png$/)
    const bytes = await readFile(await file.path())
    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
    expect(bytes.length).toBeGreaterThan(2_000)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('"Export as PDF" lays the board out on pages and opens the print dialog', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { text: 'Idea' }),
      shape('s1', { x: 1400, y: 0 }),
    )
    await page.addInitScript(() => {
      // Counts the print dialogs instead of opening one.
      ;(window as unknown as { printed: number }).printed = 0
      HTMLIFrameElement.prototype.addEventListener = new Proxy(
        HTMLIFrameElement.prototype.addEventListener,
        {
          apply(target, frame: HTMLIFrameElement, args) {
            if (args[0] === 'load') {
              const listener = args[1] as () => void
              args[1] = () => {
                frame.contentWindow!.print = () => {
                  ;(window as unknown as { printed: number }).printed++
                }
                listener()
              }
            }
            return Reflect.apply(target, frame, args)
          },
        },
      )
    })
    await openBoard(page)

    await boardMenu(page).click()
    await page.getByRole('menuitem', { name: 'Export as PDF…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Export as PDF' })
    await dialog.getByLabel('Paper').selectOption('A4')
    await dialog.getByLabel('Orientation').selectOption('Landscape')
    await dialog.getByRole('button', { name: 'Open print dialog' }).click()

    await expect(dialog).toBeHidden()
    await expect
      .poll(() =>
        page.evaluate(() => (window as unknown as { printed: number }).printed),
      )
      .toBe(1)
    const printed = page.frameLocator('iframe[aria-hidden="true"]')
    await expect(printed.locator('.page')).toHaveCount(2)
    await expect(printed.locator('.page').first()).toContainText('Idea')
    const html = await page
      .locator('iframe[aria-hidden="true"]')
      .getAttribute('srcdoc')
    expect(html).toContain('@page{size:297mm 210mm;margin:10mm}')
    expect(html).toContain('<title>Sprint planning</title>')
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('a docked elbow arrow is part of the exported image', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { text: 'Idea' }),
      shape('s1', { x: 300, y: 240 }),
      line('l1', {
        from: { x: 0, y: 0, element: 'n1', side: 'right' },
        to: { x: 0, y: 0, element: 's1', side: 'left' },
        route: 'elbow',
      }),
    )
    await openBoard(page)
    expect(isOrthogonal(await pathPoints(element(page, 'l1')))).toBe(true)

    await boardMenu(page).click()
    const download = page.waitForEvent('download')
    await page.getByRole('menuitem', { name: 'Export as image' }).click()
    const bytes = await readFile(await (await download).path())

    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
    expect(bytes.length).toBeGreaterThan(2_000)
    await expect(page.getByRole('alert')).toHaveCount(0)
  })

  test('the tile in the overview shows the board after it was changed', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit',
      "Playwright's WebKit does not show a request body sent as a Blob",
    )
    await page.goto('/')
    await expect(boardTile(page, 'Sprint planning').locator('img')).toHaveCount(
      0,
    )
    await boardTile(page, 'Sprint planning').getByRole('link').click()
    await expect(canvas(page)).toBeVisible()

    await page.keyboard.press('n')
    await clickAt(page, middle(page))
    await page.keyboard.type('Idea')
    await page.keyboard.press('Escape')
    await expect(elements(page, 'note')).toHaveCount(1)
    await page.getByRole('link', { name: 'All boards' }).click()

    const picture = boardTile(page, 'Sprint planning').locator('img')
    await expect(picture).toBeVisible()
    await expect
      .poll(() =>
        picture.evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0)
  })
})

test.describe('a viewer', () => {
  test('sees the board and moves the view, but cannot change anything', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-budget', note('n1', { text: 'Fixed' }))
    await openBoard(page, 'b-budget')

    await expect(tools(page).getByRole('button')).toHaveText(['', '', ''])
    await expect(tool(page, 'Sticky note')).toHaveCount(0)
    await expect(
      history(page).getByRole('button', { name: 'Undo' }),
    ).toHaveCount(0)
    const at = await centreOf(element(page, 'n1'))

    // Dragging the note moves the view with everything on it, and the server hears nothing.
    await clickAt(page, at)
    // A selected note can only be reacted to, commented on and shown to everyone.
    await expect(selectionBar(page).getByRole('button')).toHaveCount(3)
    await expect(
      selectionBar(page).getByRole('button', { name: 'Show to everyone' }),
    ).toBeVisible()
    await expect(
      selectionBar(page).getByRole('button', { name: 'React' }),
    ).toBeVisible()
    await expect(
      selectionBar(page).getByRole('button', { name: 'Comments' }),
    ).toBeVisible()
    await page.keyboard.press('Delete')
    await page.keyboard.press('n')
    await clickAt(page, { x: 300, y: 300 })
    await expect(elements(page)).toHaveCount(1)
    expect(boardServer.elements('b-budget')).toEqual([
      note('n1', { text: 'Fixed' }),
    ])

    await boardMenu(page).click()
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toHaveCount(0)
    await expect(
      page.getByRole('menuitem', { name: 'Export as image' }),
    ).toBeVisible()
  })
})

test.describe('board screen with the keyboard', () => {
  test('every island is reached with Tab, and what has the focus shows it', async ({
    page,
  }) => {
    await openBoard(page)

    const reached: string[] = []
    for (let i = 0; i < 24; i++) {
      await page.keyboard.press('Tab')
      const name = await page.evaluate(
        () =>
          document.activeElement?.getAttribute('aria-label') ??
          document.activeElement?.textContent ??
          '',
      )
      reached.push(name.trim())
    }

    for (const name of [
      'All boards',
      'Sprint planning, board menu',
      'Share',
      'Zoom in',
      'Move toolbar',
      'Select',
      'Arrow',
    ]) {
      expect(reached).toContain(name)
    }
    await tool(page, 'Select').focus()
    await page.keyboard.press('Tab')
    await expectFocusRing(page.locator(':focus'))
  })

  test('elements are moved, edited and deleted with keys', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'One' }))
    await openBoard(page)
    const before = await boxOf(element(page, 'n1'))

    await page.keyboard.press('ControlOrMeta+a')
    await expect(selectionBar(page)).toBeVisible()
    await page.keyboard.press('Shift+ArrowRight')
    await page.keyboard.press('ArrowDown')
    const moved = await boxOf(element(page, 'n1'))
    expect(moved.x).toBeCloseTo(before.x + 10, 0)
    expect(moved.y).toBeCloseTo(before.y + 1, 0)

    await page.keyboard.press('Enter')
    await expect(textField(page)).toBeFocused()
    await page.keyboard.press('End')
    // Letters are text here, not tools.
    await page.keyboard.type(' an')
    await page.keyboard.press('Escape')
    await expect(element(page, 'n1')).toContainText('an')
    await expect(tool(page, 'Select')).toHaveAttribute('aria-pressed', 'true')

    await page.keyboard.press('Delete')
    await expect(elements(page)).toHaveCount(0)
    await expect.poll(() => boardServer.elements('b-sprint')).toEqual([])
  })

  test('Tab goes from element to element with a ring that stands out, Space selects, and Tab leaves past the last', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { text: 'One' }),
      note('n2', { x: 300, color: 'blue', text: 'Two' }),
    )
    await openBoard(page)
    const ring = page.locator('[data-slot="keyboard-focus"]')
    const said = page.locator('[data-slot="board-announcer"]')

    await canvas(page).focus()
    await page.keyboard.press('Tab')
    await expect(canvas(page)).toBeFocused()
    await expect(ring).toHaveAttribute('data-focus-of', 'n1')
    await expect(said).toHaveText(/^Yellow sticky note “One”, 1 of 2\s*$/)
    await expect(selectionBar(page)).toHaveCount(0)
    // Light and dark lines: the ring stands out against the board and the note.
    const around = await boxOf(ring)
    const strip = await distinctColours(page, {
      x: around.x + around.width / 2,
      y: around.y - 6,
      width: 1,
      height: 14,
    })
    const ratios = strip.flatMap((a) => strip.map((b) => contrastRatio(a, b)))
    expect(Math.max(...ratios)).toBeGreaterThanOrEqual(3)

    await page.keyboard.press('Space')
    await expect(selectionBar(page)).toBeVisible()
    await page.keyboard.press('Tab')
    await expect(ring).toHaveAttribute('data-focus-of', 'n2')
    await page.keyboard.press('Space')
    await expect(said).toHaveText(/^Selected, 2 elements in all\s*$/)

    await page.keyboard.press('Tab')
    await expect(canvas(page)).not.toBeFocused()
    await expect(ring).toHaveCount(0)
    await expect(
      page
        .getByRole('region', { name: 'Content of the board' })
        .getByRole('listitem'),
    ).toHaveText(['Yellow sticky note “One”', 'Blue sticky note “Two”'])
  })

  test('the menu of the board opens and closes with the keyboard and gives the focus back', async ({
    page,
  }) => {
    await openBoard(page)

    await boardMenu(page).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Rename board' })
    await expect(dialog.getByRole('textbox')).toBeFocused()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('Sprint 12')
    await page.keyboard.press('Enter')

    await expect(dialog).toHaveCount(0)
    await expect(boardMenu(page)).toHaveText(/Sprint 12/)
    await expect(boardMenu(page)).toBeFocused()
  })
})

test.describe('board screen on a window of medium width', () => {
  test.use({ viewport: { width: 820, height: 700 } })

  test('the toolbar can be moved, and at every edge nothing lies on anything else', async ({
    page,
  }) => {
    await openBoard(page)
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    await tool(page, 'Shape').click()
    await expectApart(page, 5)
    await expect(history(page)).toHaveAttribute('data-place', 'top')

    for (const [key, edge] of [
      ['ArrowLeft', 'left'],
      ['ArrowUp', 'top'],
      ['ArrowRight', 'right'],
    ]) {
      await handle.focus()
      await page.keyboard.press(key)
      await expect(tools(page)).toHaveAttribute('data-edge', edge)
      await expect(history(page)).toHaveAttribute('data-place', 'bottom')
      await expectApart(page, 5)
    }
  })

  test('the island with undo and zoom shares the bottom only where the toolbar leaves room', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1784, height: 800 })
    await openBoard(page)
    await expect(history(page)).toHaveAttribute('data-place', 'bottom')
    await expectApart(page, 4)
    await page.setViewportSize({ width: 1783, height: 800 })
    await expect(history(page)).toHaveAttribute('data-place', 'top')
    await expectApart(page, 4)
  })

  test('the flyout of the pen finds room at every edge', async ({ page }) => {
    await openBoard(page)
    const handle = tools(page).getByRole('button', { name: 'Move toolbar' })
    await tool(page, 'Pen').click()
    await expect(
      page.getByRole('group', { name: 'Pen', exact: true }),
    ).toBeVisible()
    await expectApart(page, 5)

    for (const key of ['ArrowLeft', 'ArrowUp', 'ArrowRight']) {
      await handle.focus()
      await page.keyboard.press(key)
      await expectApart(page, 5)
    }
  })
})

test.describe('board screen on a narrow screen', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the toolbar stays at the bottom and nothing overlaps or leaves the window', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('boardcraft.board.toolbar-edge', 'left'),
    )
    await openBoard(page)

    await expect(tools(page)).toHaveAttribute('data-edge', 'bottom')
    await expect(
      tools(page).getByRole('button', { name: 'Move toolbar' }),
    ).toHaveCount(0)
    await expectApart(page, 4)
    // The island with undo and zoom has left the bottom to the toolbar.
    await expect(history(page)).toHaveAttribute('data-place', 'top')
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(390)
  })

  test('the flyout of a tool and the notice of a lost connection find room too', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)

    await tool(page, 'Sticky note').click()
    await expect(
      page.getByRole('group', { name: 'Colour of the sticky note' }),
    ).toBeVisible()
    await expectApart(page, 5)

    boardServer.offline = true
    await boardServer.cut('b-sprint')
    await expect(page.getByText('Reconnecting…')).toBeAttached()
    const status = page.locator('[data-slot="connection-status"]')
    await expect(status).toHaveRole('status')
    await expect(status).toHaveAttribute('title', 'Reconnecting…')
    await expectApart(page, 5)
  })

  test('the flyout of the pen fits on the screen', async ({ page }) => {
    await openBoard(page)

    await tool(page, 'Pen').click()
    await expect(
      page.getByRole('group', { name: 'Pen', exact: true }),
    ).toBeVisible()
    await expectApart(page, 5)
  })

  test('a long name is cut off instead of pushing the islands apart', async ({
    page,
  }) => {
    await page.goto('/b/b-offer')
    await expect(canvas(page)).toBeVisible()

    const menu = await boxOf(boardMenu(page))
    const share = await boxOf(page.getByRole('button', { name: 'Share' }))
    expect(menu.x + menu.width).toBeLessThan(share.x)
    await expect(people(page)).toBeVisible()
  })

  test('the "Snapping" button stays whole beside a long name', async ({
    page,
  }) => {
    await page.goto('/b/b-offer')
    await expect(canvas(page)).toBeVisible()

    const name = await boxOf(boardMenu(page))
    const button = await boxOf(page.getByRole('button', { name: 'Snapping' }))
    const share = await boxOf(page.getByRole('button', { name: 'Share' }))
    expect(button.width).toBeGreaterThanOrEqual(36)
    expect(name.x + name.width).toBeLessThanOrEqual(button.x)
    expect(button.x + button.width).toBeLessThan(share.x)
    await expect(boardMenu(page)).toContainText('Offer')
  })

  test('the palette of a shape lies inside the window', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', shape('s1', { color: 'blue', fill: true }))
    await openBoard(page)

    await clickAt(page, await centreOf(element(page, 's1')))
    await selectionBar(page).getByRole('button', { name: 'Colour' }).click()
    const palette = page.getByRole('dialog', { name: 'Colour of the shape' })
    await expect(palette).toBeVisible()
    await settled(page)

    const box = await boxOf(palette)
    const { width, height } = page.viewportSize()!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    expect(box.y + box.height).toBeLessThanOrEqual(height)
  })

  test('a note can be placed and typed with a finger', async ({ page }) => {
    await openBoard(page)

    await tool(page, 'Sticky note').click()
    await clickAt(page, { x: 195, y: 300 })
    await page.keyboard.type('Idea')
    await page.keyboard.press('Escape')

    await expect(elements(page, 'note')).toContainText('Idea')
  })
})

function xy(point: { x: number; y: number }): [number, number] {
  return [point.x, point.y]
}

test.describe('board screen on a touch screen', () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true })
  test.skip(
    ({ browserName }) => browserName !== 'chromium',
    'Sends touch input through a Chromium DevTools session',
  )

  test('a long press on an element opens the menu of the selection without moving it', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { x: 0, y: 0 }))
    await openBoard(page)
    const at = await centreOf(element(page, 'n1'))
    const touch = await page.context().newCDPSession(page)

    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x: at.x, y: at.y }],
    })
    const menu = page.getByRole('menu', { name: 'Selection' })
    await expect(menu).toBeVisible()
    await touch.send('Input.dispatchTouchEvent', {
      type: 'touchEnd',
      touchPoints: [],
    })

    await expect(menu).toBeVisible()
    await expect(
      menu.getByRole('menuitem', { name: 'Duplicate' }),
    ).toBeVisible()
    expect(
      boardServer.elements('b-sprint').find((e) => e.id === 'n1')?.data,
    ).toMatchObject({ x: 0, y: 0 })
  })
})
