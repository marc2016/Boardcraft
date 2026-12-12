import { readFile } from 'node:fs/promises'

import type { Page } from '@playwright/test'

import {
  arrowTip,
  boardMenu,
  boxOf,
  canvas,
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
} from './fixtures'
import { distinctColours } from './pixels'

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
    await expect(placed.locator('rect').last()).toHaveAttribute(
      'fill',
      '#fbcfe8',
    )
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

  test('an arrow drawn between two elements follows them when they move', async ({
    page,
    boardServer,
  }) => {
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
    await selectionBar(page).getByRole('button', { name: 'Elbow' }).click()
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
    await expect(element(page, 'n1').locator('rect').last()).toHaveAttribute(
      'fill',
      '#bbf7d0',
    )

    await selectionBar(page).getByRole('button', { name: 'Duplicate' }).click()
    await expect(elements(page, 'note')).toHaveCount(2)
    await selectionBar(page).getByRole('button', { name: 'Delete' }).click()
    await expect(elements(page, 'note')).toHaveCount(1)
    await expect(selectionBar(page)).toHaveCount(0)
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

    expect(file.suggestedFilename()).toBe('Sprint planning.png')
    const bytes = await readFile(await file.path())
    expect(bytes.subarray(1, 4).toString('latin1')).toBe('PNG')
    expect(bytes.length).toBeGreaterThan(2_000)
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
  }) => {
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
    await expect(selectionBar(page)).toHaveCount(0)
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
    for (let i = 0; i < 20; i++) {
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
    expect(await css(page.locator(':focus'), 'box-shadow')).not.toBe('none')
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

  test('the menu of the board opens and closes with the keyboard and gives the focus back', async ({
    page,
  }) => {
    await openBoard(page)

    await boardMenu(page).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Rename' })).toBeFocused()
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog', { name: 'Rename board' })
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
    await expect(page.getByRole('status')).toHaveAttribute(
      'title',
      'Reconnecting…',
    )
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
