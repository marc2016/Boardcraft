import type { Page } from '@playwright/test'

import {
  arrowTip,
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
  openBoard,
  pathPoints,
  people,
  selectionBar,
  textField,
  tool,
  withoutSnapping,
} from './board'
import { note, shape } from './boardServer'
import { ada, expect, grace, mockBackend, test as base } from './fixtures'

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

const names = (page: Page) => people(page).getByRole('listitem')
const pointerOf = (page: Page, name: string) =>
  page.locator(`[data-slot="remote-cursor"][data-person="${name}"]`)
const selectedBy = (page: Page, name: string) =>
  page.locator(`[data-selected-by="${name}"]`)
const reconnecting = (page: Page) => page.getByText('Reconnecting…')

test.describe('two people on one board', () => {
  test('each sees who else is there, and who has left', async ({
    page,
    other,
  }) => {
    await openBoard(page, BOARD)
    await expect(names(page)).toHaveText(['ALAda Lovelace (you)'])

    await openBoard(other, BOARD)

    await expect(names(page)).toHaveText([
      'ALAda Lovelace (you)',
      'GHGrace Hopper',
    ])
    await expect(names(other)).toHaveText([
      'GHGrace Hopper (you)',
      'ALAda Lovelace',
    ])
    // The two have different colours.
    const colours = await names(page).evaluateAll((items) =>
      items.map((item) => getComputedStyle(item).backgroundColor),
    )
    expect(new Set(colours).size).toBe(2)

    await other.goto('/')

    await expect(names(page)).toHaveText(['ALAda Lovelace (you)'])
  })

  test('what one draws, moves and deletes appears for the other at once', async ({
    page,
    other,
  }) => {
    await withoutSnapping(page)
    await withoutSnapping(other)
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.keyboard.press('n')
    await clickAt(page, { x: 500, y: 350 })
    await page.keyboard.type('Idea')
    await page.keyboard.press('Escape')

    const theirs = elements(other, 'note')
    await expect(theirs).toHaveCount(1)
    await expect(theirs).toContainText('Idea')
    expect(contains(await boxOf(theirs), { x: 500, y: 350 })).toBe(true)

    // Grace moves it; Ada sees it where Grace put it.
    const from = await centreOf(theirs)
    await drag(other, from, { x: from.x + 300, y: from.y + 100 })
    await expect
      .poll(async () => (await centreOf(elements(page, 'note'))).x)
      .toBeCloseTo(from.x + 300, 0)

    // Ada deletes it; it is gone for Grace, who cannot take back what was not her step.
    await clickAt(page, await centreOf(elements(page, 'note')))
    await page.keyboard.press('Delete')
    await expect(elements(other)).toHaveCount(0)

    // Ada takes the deletion back, and it is there again for both.
    await history(page).getByRole('button', { name: 'Undo' }).click()
    await expect(elements(page, 'note')).toHaveCount(1)
    await expect(elements(other, 'note')).toHaveCount(1)
  })

  test('a note the other moves glides into place instead of jumping', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, note('n1'))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    const from = await centreOf(elements(other, 'note'))

    // Ada watches the left edge of the note on every frame while Grace drags it far.
    const watching = page.evaluate(
      () =>
        new Promise<number[]>((resolve) => {
          const samples: number[] = []
          const start = performance.now()
          const tick = () => {
            const paper = document.querySelector(
              '[data-element="n1"] .note-paper',
            )
            samples.push(Number(paper?.getAttribute('x')))
            if (performance.now() - start < 1500) {
              requestAnimationFrame(tick)
            } else {
              resolve(samples)
            }
          }
          requestAnimationFrame(tick)
        }),
    )
    await drag(other, from, { x: from.x + 400, y: from.y })
    const samples = await watching

    expect(samples[0]).toBe(0)
    // Where Grace let go, give or take the snapping to the grid.
    expect(Math.abs(samples.at(-1)! - 400)).toBeLessThanOrEqual(12)
    // Never backwards, and never in one big jump.
    samples.slice(1).forEach((x, index) => {
      expect(x).toBeGreaterThanOrEqual(samples[index] - 0.5)
      expect(x - samples[index]).toBeLessThan(150)
    })
  })

  test('an arrow one docks and makes elbow is docked and elbow for the other', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(
      BOARD,
      note('n1', { x: 0, y: 0, text: 'From' }),
      shape('s1', { x: 420, y: 200, text: 'To' }),
    )
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.mouse.move(...xy(await centreOf(element(page, 'n1'))))
    const start = await centreOf(marker(page, 'n1', 'right'))
    const target = await boxOf(element(page, 's1'))
    await drag(page, start, {
      x: target.x - 20,
      y: target.y + target.height / 2,
    })
    await expect(selectionBar(page)).toBeVisible()
    await selectionBar(page).getByRole('button', { name: 'Elbow' }).click()

    const theirs = elements(other, 'line')
    await expect(theirs).toHaveCount(1)
    await expect
      .poll(async () => isOrthogonal(await pathPoints(theirs)))
      .toBe(true)
    expect((await pathPoints(theirs)).length).toBeGreaterThan(2)
    // It meets the middle of the shape's left side and leaves the note's right side.
    expect(await arrowTip(theirs)).toEqual({ x: 420, y: 252 })
    expect((await pathPoints(theirs))[0]).toEqual({ x: 176, y: 88 })
  })

  test('a colour and an opacity one gives a shape appear for the other', async ({
    page,
    other,
  }) => {
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await page.keyboard.press('s')
    await drag(page, { x: 600, y: 400 }, { x: 800, y: 520 })
    await expect(elements(other, 'shape')).toHaveCount(1)

    await selectionBar(page).getByRole('button', { name: 'Colour' }).click()
    const palette = page.getByRole('dialog', { name: 'Colour of the shape' })
    await palette.getByRole('radio', { name: 'Teal' }).click()
    await palette.getByRole('slider', { name: 'Opacity' }).focus()
    await page.keyboard.press('ArrowLeft')
    await page.keyboard.press('ArrowLeft')

    const theirs = elements(other, 'shape').locator('rect')
    await expect(theirs).toHaveAttribute('fill', '#2dd4bf')
    await expect(theirs).toHaveAttribute('fill-opacity', '0.6')
    await expect(theirs).toHaveAttribute('stroke', '#0d9488')
  })

  test('each sees the pointer of the other with the name beside it', async ({
    page,
    other,
  }) => {
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await expect(pointerOf(page, 'Grace Hopper')).toHaveCount(0)

    await other.mouse.move(600, 400)
    await other.mouse.move(640, 420, { steps: 3 })

    const pointer = pointerOf(page, 'Grace Hopper')
    await expect(pointer).toBeVisible()
    await expect(pointer).toHaveText('Grace Hopper')
    await expect
      .poll(async () => {
        const box = await boxOf(pointer.locator('svg'))
        return [Math.round(box.x), Math.round(box.y)]
      })
      .toEqual([640, 420])
    // Nobody sees a second pointer of their own.
    await expect(pointerOf(other, 'Grace Hopper')).toHaveCount(0)

    // The pointer goes with the board when the view is moved.
    await page.keyboard.press('h')
    await drag(page, { x: 300, y: 600 }, { x: 400, y: 650 })
    await expect
      .poll(async () => {
        const box = await boxOf(pointer.locator('svg'))
        return [Math.round(box.x), Math.round(box.y)]
      })
      .toEqual([740, 470])
  })

  test('what the other has selected is framed in their colour', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, note('n1', { text: 'One' }))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await clickAt(other, await centreOf(element(other, 'n1')))

    const frame = selectedBy(page, 'Grace Hopper')
    await expect(frame).toHaveCount(1)
    const colour = await frame.getAttribute('stroke')
    const avatar = await names(page)
      .nth(1)
      .evaluate((item) => getComputedStyle(item).backgroundColor)
    const [r, g, b] = [1, 3, 5].map((at) =>
      parseInt(colour!.slice(at, at + 2), 16),
    )
    expect(avatar).toBe(`rgb(${r}, ${g}, ${b})`)
    // Ada has selected nothing herself.
    await expect(selectionBar(page)).toHaveCount(0)

    await other.keyboard.press('Escape')
    await expect(frame).toHaveCount(0)
  })

  test('while one is typing, the other sees the text grow and can move another element', async ({
    page,
    other,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await withoutSnapping(other)
    boardServer.has(
      BOARD,
      note('n1', { text: 'One' }),
      note('n2', { x: 300, text: 'Two' }),
    )
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.mouse.dblclick(
      ...(Object.values(await centreOf(element(page, 'n1'))) as [
        number,
        number,
      ]),
    )
    await expect(textField(page)).toBeFocused()
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.type('First')
    await expect(element(other, 'n1')).toContainText('First')

    const from = await centreOf(element(other, 'n2'))
    await drag(other, from, { x: from.x, y: from.y + 220 })
    await page.keyboard.type('!')
    await page.keyboard.press('Escape')

    await expect(element(other, 'n1')).toContainText('First!')
    await expect
      .poll(async () => (await centreOf(element(page, 'n2'))).y)
      .toBeCloseTo(from.y + 220, 0)
    expect(
      boardServer
        .elements(BOARD)
        .map((stored) => [stored.id, stored.data?.text, stored.data?.y]),
    ).toEqual([
      ['n1', 'First!', 0],
      ['n2', 'Two', 220],
    ])
  })

  test('a lost connection is said, work goes on and arrives when it is back', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, note('n1', { x: 400, y: 200 }))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await expect(reconnecting(page)).toHaveCount(0)
    await clickAt(other, await centreOf(element(other, 'n1')))
    await expect(pointerOf(page, 'Grace Hopper')).toBeVisible()
    await expect(selectedBy(page, 'Grace Hopper')).toHaveCount(1)

    boardServer.offline = true
    await boardServer.cut(BOARD)

    await expect(reconnecting(page)).toBeVisible()
    await expect(reconnecting(other)).toBeVisible()
    // Nobody knows now where the others are: they are not shown.
    await expect(pointerOf(page, 'Grace Hopper')).toHaveCount(0)
    await expect(selectedBy(page, 'Grace Hopper')).toHaveCount(0)
    await expect(names(page)).toHaveText(['ALAda Lovelace (you)'])
    // Ada goes on working while she is cut off.
    await page.keyboard.press('s')
    await clickAt(page, { x: 300, y: 650 })
    await expect(elements(page, 'shape')).toHaveCount(1)
    expect(boardServer.elements(BOARD)).toHaveLength(1)

    boardServer.offline = false

    await expect(reconnecting(page)).toHaveCount(0, { timeout: 15_000 })
    await expect(reconnecting(other)).toHaveCount(0, { timeout: 15_000 })
    await expect(elements(other, 'shape')).toHaveCount(1)
    await expect(names(page)).toHaveCount(2)
    await expect(names(other)).toHaveCount(2)
  })

  test('a role that is lowered takes the tools away while the board stays open', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, note('n1', { text: 'One' }))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await expect(tool(page, 'Sticky note')).toBeVisible()

    boardServer.setRole(BOARD, ada.id, 'viewer')

    await expect(tool(page, 'Sticky note')).toHaveCount(0)
    await expect(tool(page, 'Select')).toBeVisible()
    await clickAt(page, await centreOf(element(page, 'n1')))
    await page.keyboard.press('Delete')
    await expect(elements(page)).toHaveCount(1)
    // Grace still works, and Ada still sees it.
    await clickAt(other, await centreOf(element(other, 'n1')))
    await other.keyboard.press('Delete')
    await expect(elements(page)).toHaveCount(0)
  })

  test('the end of the access closes the board with "Board not found"', async ({
    page,
    other,
    boardServer,
  }) => {
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await boardServer.remove(BOARD, ada.id)

    await expect(
      page.getByRole('heading', { name: 'Board not found' }),
    ).toBeVisible()
    await expect(canvas(page)).toHaveCount(0)
    await expect(names(other)).toHaveText(['GHGrace Hopper (you)'])
  })
})

function xy(point: { x: number; y: number }): [number, number] {
  return [point.x, point.y]
}
