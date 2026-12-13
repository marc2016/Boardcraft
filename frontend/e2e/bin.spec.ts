import type { Page } from '@playwright/test'

import {
  boxOf,
  centreOf,
  clickAt,
  element,
  elements,
  history,
  openBoard,
  overlap,
  tools,
  type Point,
} from './board'
import { line, note, pen, shape } from './boardServer'
import { expect, settled, test } from './fixtures'

/** Dropping elements into the bin that is shown while they are dragged (#44). */

const bin = (page: Page) => page.locator('[data-slot="bin"]')
const said = (page: Page) => page.locator('[data-slot="board-announcer"]')

/** Records the names of the CSS animations that start from now on. */
async function recordAnimations(page: Page) {
  await page.evaluate(() => {
    const started: string[] = []
    ;(window as unknown as { started: string[] }).started = started
    document.addEventListener(
      'animationstart',
      (event) => started.push(event.animationName),
      true,
    )
  })
  return () =>
    page.evaluate(() => (window as unknown as { started: string[] }).started)
}

async function press(page: Page, at: Point) {
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.mouse.move(at.x + 30, at.y + 20, { steps: 4 })
}

/** Drags from a point onto the bin, without letting go. */
async function toBin(page: Page, from: Point) {
  await press(page, from)
  await expect(bin(page)).toBeVisible()
  const target = await centreOf(bin(page))
  await page.mouse.move(target.x, target.y, { steps: 8 })
}

test('the bin is there only while something is dragged', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n1'))
  await openBoard(page)
  await expect(bin(page)).toHaveCount(0)

  // Pressing alone is no drag.
  const at = await centreOf(element(page, 'n1'))
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await expect(bin(page)).toHaveCount(0)
  await page.mouse.move(at.x + 30, at.y + 20, { steps: 4 })
  await expect(bin(page)).toBeVisible()
  await expect(bin(page)).not.toHaveAttribute('data-open')
  await page.mouse.up()

  await expect(bin(page)).toHaveCount(0)
  await expect(elements(page)).toHaveCount(1)
})

test('after a drop the bin stays open until the elements have fallen in', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n1'))
  await openBoard(page)
  await toBin(page, await centreOf(element(page, 'n1')))
  await page.mouse.up()
  await expect(bin(page)).toHaveAttribute('data-open', '')
  await expect(bin(page)).toHaveCount(0)
})

test('the bin opens under the pointer and closes when it leaves', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n1'))
  await openBoard(page)
  await toBin(page, await centreOf(element(page, 'n1')))

  await expect(bin(page)).toHaveAttribute('data-open', '')
  await page.mouse.move(400, 400, { steps: 4 })
  await expect(bin(page)).not.toHaveAttribute('data-open')
  await page.mouse.up()
})

test('the bin lies at the bottom right, apart from the islands', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n1'))
  await openBoard(page)
  await press(page, await centreOf(element(page, 'n1')))
  await expect(bin(page)).toBeVisible()
  // Measured where it rests, not while it rises into place.
  await expect(bin(page)).toHaveClass(/translate-y-0/)
  await settled(page)

  const box = await boxOf(bin(page))
  const { width, height } = page.viewportSize()!
  expect(box.x).toBeGreaterThan(width / 2)
  expect(box.y).toBeGreaterThan(height / 2)
  expect(box.x + box.width).toBeLessThanOrEqual(width)
  expect(box.y + box.height).toBeLessThanOrEqual(height)
  expect(box.width).toBeGreaterThanOrEqual(44)
  for (const island of await page.locator('[data-island]').all()) {
    expect(overlap(box, await boxOf(island))).toBe(false)
  }
  await page.mouse.up()
})

test('letting go over the bin deletes, and undo brings everything back where it was', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    'b-sprint',
    note('n1'),
    // Left of the note, so that it is still in view when the note reaches the bin.
    shape('s1', { x: -240, y: 0 }),
    line('l1', {
      from: { x: -240, y: 52, element: 's1', side: 'left' },
      to: { x: -400, y: 52 },
    }),
  )
  await openBoard(page)
  const noteAt = await centreOf(element(page, 'n1'))
  const shapeBox = await boxOf(element(page, 's1'))
  await clickAt(page, noteAt)
  await page.keyboard.down('Shift')
  await clickAt(page, { x: shapeBox.x + 20, y: shapeBox.y + 4 })
  await page.keyboard.up('Shift')
  const animations = await recordAnimations(page)

  await toBin(page, noteAt)
  await page.mouse.up()

  await expect(element(page, 'n1')).toHaveCount(0)
  await expect(element(page, 's1')).toHaveCount(0)
  await expect(said(page)).toContainText('Deleted 2 elements')
  // The arrow stays, with a free end.
  await expect(element(page, 'l1')).toHaveCount(1)
  await expect
    .poll(() => boardServer.elements('b-sprint').map((stored) => stored.id))
    .toEqual(['l1'])
  await expect
    .poll(animations)
    .toEqual(expect.arrayContaining(['exit-crumple', 'exit-bin']))
  await expect(page.locator('[data-leaving]')).toHaveCount(0)

  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(element(page, 'n1')).toHaveCount(1)
  await expect(element(page, 's1')).toHaveCount(1)
  await expect
    .poll(async () => {
      const at = await centreOf(element(page, 'n1'))
      return Math.hypot(at.x - noteAt.x, at.y - noteAt.y)
    })
    .toBeLessThan(2)
  await expect
    .poll(() => {
      const arrow = boardServer
        .elements('b-sprint')
        .find((stored) => stored.id === 'l1')
      return arrow === undefined
        ? undefined
        : (arrow.data as { from: { element?: string } }).from.element
    })
    .toBe('s1')

  await history(page).getByRole('button', { name: 'Redo' }).click()
  await expect(element(page, 'n1')).toHaveCount(0)
})

test('the ink on a note goes into the bin with it', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    'b-sprint',
    note('n1'),
    pen('p1', { points: [40, 40, 80, 60, 120, 40], note: 'n1' }),
  )
  await openBoard(page)
  await toBin(page, await centreOf(element(page, 'n1')))
  await page.mouse.up()

  await expect.poll(() => boardServer.elements('b-sprint')).toEqual([])
  await expect(said(page)).toContainText('Deleted')

  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect
    .poll(() => boardServer.elements('b-sprint').map((stored) => stored.id))
    .toEqual(expect.arrayContaining(['n1', 'p1']))
})

test('letting go beside the bin moves the note', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n1'))
  await openBoard(page)
  await press(page, await centreOf(element(page, 'n1')))
  const box = await boxOf(bin(page))
  await page.mouse.move(box.x - 40, box.y + box.height / 2, { steps: 8 })
  await expect(bin(page)).not.toHaveAttribute('data-open')
  await page.mouse.up()

  await expect(element(page, 'n1')).toHaveCount(1)
  const at = await centreOf(element(page, 'n1'))
  expect(Math.abs(at.x - (box.x - 40))).toBeLessThan(20)
})

test('a viewer gets no bin', async ({ page, boardServer }) => {
  boardServer.has('b-budget', note('n1'))
  await openBoard(page, 'b-budget')
  await press(page, await centreOf(element(page, 'n1')))
  await page.mouse.move(800, 700, { steps: 4 })
  await expect(bin(page)).toHaveCount(0)
  await page.mouse.up()
})

test('with the toolbar at the right edge the bin stays clear of it', async ({
  page,
  boardServer,
}) => {
  await page.addInitScript(() =>
    localStorage.setItem('boardcraft.board.toolbar-edge', 'right'),
  )
  boardServer.has('b-sprint', note('n1'))
  await openBoard(page)
  await expect(tools(page)).toHaveAttribute('data-edge', 'right')
  await press(page, await centreOf(element(page, 'n1')))
  await expect(bin(page)).toBeVisible()
  expect(overlap(await boxOf(bin(page)), await boxOf(tools(page)))).toBe(false)
  await page.mouse.up()
})

test.describe('with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('elements let go over the bin fade where they are', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1'))
    await openBoard(page)
    const animations = await recordAnimations(page)
    await toBin(page, await centreOf(element(page, 'n1')))
    await page.mouse.up()

    await expect(element(page, 'n1')).toHaveCount(0)
    await expect.poll(animations).toEqual(['exit-fade'])
  })
})
