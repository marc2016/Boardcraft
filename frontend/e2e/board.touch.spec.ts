import type { Page } from '@playwright/test'

import {
  boxOf,
  canvas,
  centreOf,
  element,
  elements,
  history,
  marker,
  middle,
  openBoard,
  overlap,
  selectionBar,
  textField,
  tool,
  withoutSnapping,
} from './board'
import { line, note, shape, type BoardServer } from './boardServer'
import { css, expect, settled, test } from './fixtures'
import {
  doubleTap,
  dragAndHold,
  fingers,
  liftFingers,
  longPress,
  pinch,
  swipe,
  tap,
} from './touch'

/** Everything on the board screen here runs with fingers on an emulated phone or tablet. */

const zoomLevel = (page: Page) =>
  history(page).getByRole('button', { name: /^Zoom \d+ %/ })
const said = (page: Page) => page.locator('[data-slot="board-announcer"]')
const selectSeveral = (page: Page) =>
  selectionBar(page).getByRole('button', { name: 'Select several' })

/** Three notes in a row from the middle of the window, small enough for a phone. */
function threeNotes(boardServer: BoardServer) {
  boardServer.has(
    'b-sprint',
    note('n1', { x: -150, y: 0, w: 80, h: 80 }),
    note('n2', { x: -40, y: 0, w: 80, h: 80 }),
    note('n3', { x: 70, y: 0, w: 80, h: 80 }),
  )
}

test.describe('moving and zooming with two fingers', () => {
  test('a tap selects a note and a pinch zooms the view', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'Tap me' }))
    await openBoard(page)

    await tap(page, await centreOf(element(page, 'n1')))
    await expect(selectionBar(page)).toBeVisible()

    await pinch(page, middle(page), 2)
    await expect(zoomLevel(page)).not.toHaveAccessibleName(/^Zoom 100 %/)
  })

  test('a pinch over a note zooms and leaves the note where it is', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { x: -88, y: -88 }))
    await openBoard(page)

    await pinch(page, middle(page), 1.8)

    await expect(zoomLevel(page)).not.toHaveAccessibleName(/^Zoom 100 %/)
    const stored = boardServer.elements('b-sprint')[0]
    expect(stored.data).toMatchObject({ x: -88, y: -88 })
    expect(stored.version).toBe(1)
  })

  test('the others see the pointer of the first finger, not one jumping between both', async ({
    page,
    boardServer,
  }) => {
    await openBoard(page)

    // Fingers 120 pixels apart: each stays on its own point of the board.
    await pinch(page, middle(page), 1.8)

    await expect(zoomLevel(page)).not.toHaveAccessibleName(/^Zoom 100 %/)
    await expect
      .poll(() => boardServer.cursors('b-sprint').length)
      .toBeGreaterThan(0)
    const xs = boardServer.cursors('b-sprint').map((cursor) => cursor.x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(20)
  })

  test('a finger erases with the eraser', async ({ page }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    // Above the middle, clear of the pen's flyout on a phone held sideways.
    const { x } = middle(page)
    const y = page.viewportSize()!.height * 0.35
    await swipe(page, { x: x - 100, y }, { x: x + 100, y })
    await expect(elements(page, 'pen')).toHaveCount(1)

    await tool(page, 'Eraser').tap()
    await swipe(page, { x, y: y - 30 }, { x, y: y + 30 })

    await expect(elements(page, 'pen')).toHaveCount(2)
  })

  test('a second finger while drawing drops the stroke and moves the view', async ({
    page,
  }) => {
    await openBoard(page)
    await tool(page, 'Pen').tap()
    const { x, y } = middle(page)

    await fingers.down(page, [{ x, y }])
    await fingers.move(page, [{ x, y }], [{ x: x + 40, y }])
    await fingers.down(page, [
      { x: x + 40, y },
      { x: x + 40, y: y + 100 },
    ])
    await fingers.move(
      page,
      [
        { x: x + 40, y },
        { x: x + 40, y: y + 100 },
      ],
      [
        { x: x + 40, y: y - 60 },
        { x: x + 40, y: y + 40 },
      ],
    )
    await fingers.up(page)

    await expect(elements(page, 'pen')).toHaveCount(0)
    await expect(
      history(page).getByRole('button', { name: 'Undo' }),
    ).toBeDisabled()
  })
})

test.describe('editing text by finger', () => {
  test('a double tap on a note edits its text', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'Hello' }))
    await openBoard(page)

    await doubleTap(page, await centreOf(element(page, 'n1')))

    await expect(textField(page)).toBeFocused()
    await expect(textField(page)).toHaveValue('Hello')
  })

  test('a double tap on an arrow edits its label', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', line('l1', { to: { x: 200, y: 0 } }))
    await openBoard(page)

    await doubleTap(page, await centreOf(element(page, 'l1').locator('path')))
    const field = page.getByRole('textbox', { name: 'Label' })
    await expect(field).toBeFocused()
    await field.pressSequentially('yes')
    await field.blur()

    await expect(element(page, 'l1').locator('[data-label]')).toHaveText('yes')
  })

  test('two slow taps only select the note', async ({ page, boardServer }) => {
    boardServer.has('b-sprint', note('n1', { text: 'Hello' }))
    await openBoard(page)
    const centre = await centreOf(element(page, 'n1'))

    await tap(page, centre)
    await page.waitForTimeout(600)
    await tap(page, centre)

    await expect(selectionBar(page)).toBeVisible()
    await expect(textField(page)).toHaveCount(0)
  })

  test('"Edit text" in the bar edits the selected note', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'Hello' }))
    await openBoard(page)

    await tap(page, await centreOf(element(page, 'n1')))
    await selectionBar(page).getByRole('button', { name: 'Edit text' }).tap()

    await expect(textField(page)).toBeFocused()
  })
})

test.describe('typing with the on-screen keyboard', () => {
  test('an edited note the keyboard would cover is moved above it, and the islands stay in sight', async ({
    page,
    boardServer,
  }) => {
    // One note in the middle: the keyboard below covers its lower half.
    boardServer.has(
      'b-sprint',
      note('low', { x: -40, y: -40, w: 80, h: 80, text: 'Low' }),
    )
    await openBoard(page)
    const low = element(page, 'low')
    await doubleTap(page, await centreOf(low))
    await expect(textField(page)).toBeFocused()

    // Chromium opens no keyboard when emulating: a window that loses its lower part does the same.
    const { width, height } = page.viewportSize()!
    const free = Math.round(height * 0.55)
    await page.setViewportSize({ width, height: free })

    await expect
      .poll(async () => {
        const box = await boxOf(low)
        return box.y + box.height
      })
      .toBeLessThanOrEqual(free - 70)
    expect((await boxOf(low)).y).toBeGreaterThanOrEqual(0)
    for (const island of await page.locator('[data-island]').all()) {
      const box = await boxOf(island)
      expect(box.y + box.height).toBeLessThanOrEqual(free)
    }
  })
})

test.describe('selecting several elements by finger', () => {
  test('"Select several" adds and takes out with taps, and ends with the selection', async ({
    page,
    boardServer,
  }) => {
    threeNotes(boardServer)
    await openBoard(page)

    await tap(page, await centreOf(element(page, 'n1')))
    await selectSeveral(page).tap()
    await expect(selectSeveral(page)).toHaveAttribute('aria-pressed', 'true')
    await tap(page, await centreOf(element(page, 'n2')))
    await tap(page, await centreOf(element(page, 'n3')))
    await expect(said(page)).toHaveText(/^3 elements selected\s*$/)

    await tap(page, await centreOf(element(page, 'n2')))
    await expect(said(page)).toHaveText(/^2 elements selected\s*$/)

    const { x, y } = middle(page)
    await tap(page, { x, y: y - 120 })
    await expect(selectionBar(page)).toHaveCount(0)

    await tap(page, await centreOf(element(page, 'n1')))
    await expect(selectSeveral(page)).toHaveAttribute('aria-pressed', 'false')
  })

  test('a long press on the empty board offers "Select all"', async ({
    page,
    boardServer,
  }) => {
    threeNotes(boardServer)
    await openBoard(page)
    const { x, y } = middle(page)

    await longPress(page, { x, y: y - 120 })
    const menu = page.getByRole('menu', { name: 'Board' })
    await expect(menu).toBeVisible()
    await menu.getByRole('menuitem', { name: 'Select all' }).tap()

    await expect(said(page)).toHaveText(/^3 elements selected\s*$/)
  })

  test('a frame dragged with one finger selects what it covers', async ({
    page,
    boardServer,
  }) => {
    threeNotes(boardServer)
    await openBoard(page)
    const { x, y } = middle(page)

    await swipe(page, { x: x - 170, y: y - 30 }, { x: x + 50, y: y + 100 })

    await expect(said(page)).toHaveText(/^2 elements selected\s*$/)
  })

  test('a viewer gets no menu from a long press', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-budget', note('n1'))
    await openBoard(page, 'b-budget')
    const { x, y } = middle(page)

    await longPress(page, { x, y: y - 120 })

    await expect(page.getByRole('menu')).toHaveCount(0)
  })
})

test.describe('targets for fingers', () => {
  test('every control on the board screen is at least 44 px', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { w: 80, h: 80 }))
    await openBoard(page)
    await tap(page, await centreOf(element(page, 'n1')))
    await expect(selectionBar(page)).toBeVisible()

    // Measured once the buttons stand still: a pressed tool pops for a moment.
    await page.evaluate(() =>
      Promise.all(
        document
          .getAnimations()
          .filter(
            (animation) =>
              animation.effect?.getComputedTiming().endTime !== Infinity,
          )
          .map((animation) => animation.finished.catch(() => undefined)),
      ),
    )
    const buttons = await page.locator('[data-island] button:visible').all()
    expect(buttons.length).toBeGreaterThan(10)
    for (const button of buttons) {
      const box = await boxOf(button)
      expect(
        box.width,
        (await button.getAttribute('aria-label')) ?? '',
      ).toBeGreaterThanOrEqual(43.5)
      expect(
        box.height,
        (await button.getAttribute('aria-label')) ?? '',
      ).toBeGreaterThanOrEqual(43.5)
    }
  })

  test('a finger near a corner handle resizes the shape', async ({
    page,
    boardServer,
  }) => {
    await withoutSnapping(page)
    boardServer.has(
      'b-sprint',
      shape('s1', { x: -100, y: -60, w: 200, h: 120 }),
    )
    await openBoard(page)
    await tap(page, await centreOf(element(page, 's1')))
    const box = await boxOf(element(page, 's1'))
    const corner = { x: box.x + box.width, y: box.y + box.height }

    // 18 px away from the corner, diagonally.
    const from = { x: corner.x + 13, y: corner.y + 12 }
    await swipe(page, from, { x: from.x + 40, y: from.y + 30 })

    await expect
      .poll(() => boardServer.elements('b-sprint')[0].data)
      .toMatchObject({ x: -100, y: -60, w: 240, h: 150 })
  })

  test('the markers of a tapped shape show without hover and draw an arrow', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', shape('s1', { x: -150, y: -40, w: 100, h: 80 }))
    await openBoard(page)

    await tap(page, await centreOf(element(page, 's1')))
    const right = marker(page, 's1', 'right')
    await expect(right).toBeVisible()
    const from = await centreOf(right)
    await swipe(page, from, { x: from.x + 120, y: from.y })

    await expect(elements(page, 'line')).toHaveCount(1)
  })
})

test.describe('the browser keeps out of the board', () => {
  test('a pinch on the board zooms the board, not the page', async ({
    page,
  }) => {
    await openBoard(page)

    await pinch(page, middle(page), 2)

    await expect(zoomLevel(page)).not.toHaveAccessibleName(/^Zoom 100 %/)
    expect(await page.evaluate(() => window.visualViewport?.scale)).toBe(1)
    expect(
      await page.evaluate(
        () => getComputedStyle(document.documentElement).overscrollBehaviorY,
      ),
    ).toBe('none')
  })

  test('the page can still be zoomed outside the board', async ({ page }) => {
    await page.goto('/settings')
    const viewport = await page
      .locator('meta[name="viewport"]')
      .getAttribute('content')
    expect(viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale/)
    expect(
      await page.evaluate(() => getComputedStyle(document.body).touchAction),
    ).toBe('manipulation')
  })
})

test.describe('layout', () => {
  test('the islands stay inside the window and apart', async ({ page }) => {
    await openBoard(page)
    await settled(page)
    const { width, height } = page.viewportSize()!
    const boxes = await Promise.all(
      (await page.locator('[data-island]').all()).map(boxOf),
    )
    expect(boxes.length).toBeGreaterThanOrEqual(4)
    for (const [index, a] of boxes.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0)
      expect(a.y).toBeGreaterThanOrEqual(0)
      expect(a.x + a.width).toBeLessThanOrEqual(width)
      expect(a.y + a.height).toBeLessThanOrEqual(height)
      for (const b of boxes.slice(index + 1)) {
        expect(overlap(a, b)).toBe(false)
      }
    }
    await expect(canvas(page)).toBeVisible()
  })

  test('a flyout fits next to the islands', async ({ page }) => {
    await openBoard(page)
    await tool(page, 'Shape').tap()
    const flyout = page.locator('[data-slot="flyout"]')
    await expect(flyout).toBeVisible()
    await settled(page)
    await page.screenshot({})
    const { width, height } = page.viewportSize()!
    const boxes = await Promise.all(
      (await page.locator('[data-island], [data-slot="flyout"]').all()).map(
        boxOf,
      ),
    )
    for (const [index, a] of boxes.entries()) {
      expect(a.x).toBeGreaterThanOrEqual(0)
      expect(a.y).toBeGreaterThanOrEqual(0)
      expect(a.x + a.width).toBeLessThanOrEqual(width)
      expect(a.y + a.height).toBeLessThanOrEqual(height)
      for (const b of boxes.slice(index + 1)) {
        expect(overlap(a, b)).toBe(false)
      }
    }
  })

  test('turning the device keeps the middle of the view', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { x: -40, y: -40, w: 80, h: 80 }))
    await openBoard(page)
    const before = await centreOf(element(page, 'n1'))
    const { width, height } = page.viewportSize()!
    const off = { x: before.x - width / 2, y: before.y - height / 2 }

    await page.setViewportSize({ width: height, height: width })

    await expect
      .poll(async () => {
        const after = await centreOf(element(page, 'n1'))
        return Math.max(
          Math.abs(after.x - height / 2 - off.x),
          Math.abs(after.y - width / 2 - off.y),
        )
      })
      .toBeLessThan(2)
  })
})

test.describe('notes by finger', () => {
  test('a note dragged with one finger lifts and lays flat again when let go', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const theNote = elements(page, 'note')
    const shadow = theNote.locator('.note-shadow')
    const from = await centreOf(theNote)

    await dragAndHold(page, from, { x: from.x + 60, y: from.y + 40 })
    await expect(theNote).toHaveAttribute('data-lifted', '')
    await expect.poll(async () => css(shadow, 'filter')).toContain('blur')

    await liftFingers(page)
    await expect(theNote).not.toHaveAttribute('data-lifted')
    await expect.poll(async () => css(shadow, 'filter')).toBe('none')
  })
})

test.describe('flyouts by finger', () => {
  test('two notes dragged out with a finger leave the flyout open, a tap on the tool closes it', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page)
    await tool(page, 'Sticky note').tap()
    const flyout = page.getByRole('group', {
      name: 'Colour of the sticky note',
    })
    await expect(flyout).toBeVisible()
    const { width, height } = page.viewportSize()!
    const drops = [
      { name: 'Pink', at: { x: width * 0.3, y: height * 0.35 } },
      { name: 'Green', at: { x: width * 0.7, y: height * 0.35 } },
    ]
    for (const [index, { name, at }] of drops.entries()) {
      // A swipe lets go while still moving, as a hand does.
      await swipe(
        page,
        await centreOf(flyout.getByRole('button', { name })),
        at,
      )
      await expect(elements(page, 'note')).toHaveCount(index + 1)
      await expect(flyout).toBeVisible()
    }

    // The first tap counts: the browser does not spend it on a fling.
    await tool(page, 'Sticky note').tap()
    await expect(flyout).toHaveCount(0)
  })
})

test.describe('the bin', () => {
  const bin = (page: Page) => page.locator('[data-slot="bin"]')

  test('a note dragged into the bin with a finger is deleted, and the bin stays apart from the islands', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { x: -40, y: -40, w: 80, h: 80 }))
    await openBoard(page)
    const from = await centreOf(element(page, 'n1'))
    const start = { x: from.x + 20, y: from.y + 20 }
    await fingers.down(page, [from])
    await fingers.move(page, [from], [start])
    await expect(bin(page)).toBeVisible()
    await settled(page)

    const box = await boxOf(bin(page))
    const { width, height } = page.viewportSize()!
    expect(box.width).toBeGreaterThanOrEqual(44)
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(width)
    expect(box.y + box.height).toBeLessThanOrEqual(height)
    for (const island of await page.locator('[data-island]').all()) {
      expect(overlap(box, await boxOf(island))).toBe(false)
    }

    const target = await centreOf(bin(page))
    await fingers.move(page, [start], [target])
    await expect(bin(page)).toHaveAttribute('data-open', '')
    await fingers.up(page)

    await expect(element(page, 'n1')).toHaveCount(0)
    await expect(bin(page)).toHaveCount(0)
    await expect.poll(() => boardServer.elements('b-sprint')).toEqual([])
  })
})

test('"Show to everyone" is in the bar and at the top of the menu, in sight without scrolling (#273)', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n', { x: 0, y: 0 }))
  await openBoard(page)
  const at = await centreOf(element(page, 'n'))

  await tap(page, at)
  await expect(
    selectionBar(page).getByRole('button', { name: 'Show to everyone' }),
  ).toBeVisible()

  await longPress(page, at)
  const item = page
    .getByRole('menu', { name: 'Selection' })
    .getByRole('menuitem')
    .first()
  await expect(item).toHaveText(/^Show to everyone/)
  const box = (await item.boundingBox())!
  expect(box.y + box.height).toBeLessThanOrEqual(page.viewportSize()!.height)
})
