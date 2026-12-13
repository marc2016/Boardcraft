import type { Page } from '@playwright/test'

import {
  arrowTip,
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
  openBoard,
  pathPoints,
  people,
  selectionBar,
  textField,
  tool,
  withoutSnapping,
} from './board'
import { line, note, shape } from './boardServer'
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

  test('ink on a note moves, is duplicated and is deleted with it for the other, and stays when the note goes while it is drawn', async ({
    page,
    other,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await withoutSnapping(other)
    boardServer.has(BOARD, note('n1'))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    const inkIn = (on: Page, id: string) =>
      element(on, id).locator('[data-type="pen"]')

    // Ada writes on the note; Grace sees the writing on it.
    const card = await boxOf(element(page, 'n1').locator('.note-paper'))
    const y = card.y + card.height / 2
    await page.keyboard.press('p')
    await drag(
      page,
      { x: card.x + card.width * 0.2, y },
      { x: card.x + card.width * 0.8, y },
    )
    await expect(inkIn(other, 'n1')).toHaveCount(1)

    // Grace moves the note; Ada sees the writing go along.
    await other.keyboard.press('v')
    const theirs = await boxOf(element(other, 'n1').locator('.note-paper'))
    const grip = {
      x: theirs.x + theirs.width / 2,
      y: theirs.y + theirs.height * 0.85,
    }
    const before = await boxOf(inkIn(page, 'n1'))
    await drag(other, grip, { x: grip.x + 200, y: grip.y + 80 })
    await expect
      .poll(async () => (await boxOf(inkIn(page, 'n1'))).x - before.x)
      .toBeCloseTo(200, 0)

    // Grace duplicates it, then deletes the original: Ada sees the copy with writing, and no other.
    await other.keyboard.press('ControlOrMeta+d')
    await expect(page.locator('[data-ink] [data-type="pen"]')).toHaveCount(2)
    const original = await boxOf(element(other, 'n1').locator('.note-paper'))
    await clickAt(other, {
      x: original.x + 10,
      y: original.y + original.height * 0.85,
    })
    await other.keyboard.press('Delete')
    await expect(element(page, 'n1')).toHaveCount(0)
    await expect(elements(page, 'pen')).toHaveCount(1)
    await expect(page.locator('[data-ink] [data-type="pen"]')).toHaveCount(1)

    // Ada draws on the copy while Grace deletes it: the stroke stays, free, for both.
    // Grace selects it first: in Firefox a pointer held down on one page also
    // catches the pointer of another page in the same browser.
    const copy = page.locator('[data-element][data-type="note"]')
    const paper = await boxOf(copy.locator('.note-paper'))
    await clickAt(
      other,
      await centreOf(
        other
          .locator('[data-element][data-type="note"]')
          .locator('.note-paper'),
      ),
    )
    await page.keyboard.press('p')
    await page.mouse.move(paper.x + 20, paper.y + paper.height * 0.8)
    await page.mouse.down()
    await page.mouse.move(paper.x + 60, paper.y + paper.height * 0.8, {
      steps: 4,
    })
    await other.keyboard.press('Delete')
    await expect(copy).toHaveCount(0)
    await page.mouse.move(paper.x + 100, paper.y + paper.height * 0.8, {
      steps: 4,
    })
    await page.mouse.up()
    await expect(elements(page, 'pen')).toHaveCount(1)
    await expect(elements(other, 'pen')).toHaveCount(1)
    await expect(other.locator('[data-ink]')).toHaveCount(0)
  })

  test('the eraser cuts a stroke for both, and one undo brings it back', async ({
    page,
    other,
  }) => {
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    const strokes = (on: Page) => elements(on, 'pen')

    // Ada draws a long stroke.
    const start = { x: 500, y: 650 }
    const end = { x: 900, y: 650 }
    await page.keyboard.press('p')
    await drag(page, start, end)
    await expect(strokes(other)).toHaveCount(1)

    // Ada rubs across its middle: two strokes remain, also for Grace.
    await page.keyboard.press('e')
    await expect(tool(page, 'Eraser')).toHaveAttribute('aria-pressed', 'true')
    await drag(page, { x: 700, y: 600 }, { x: 700, y: 700 })
    await expect(strokes(page)).toHaveCount(2)
    await expect(strokes(other)).toHaveCount(2)

    // One undo makes it one stroke again, for both.
    await page.keyboard.press('ControlOrMeta+z')
    await expect(strokes(page)).toHaveCount(1)
    await expect(strokes(other)).toHaveCount(1)
  })

  test('ticks of a to-do list from both arrive, and a move does not take one back', async ({
    page,
    other,
  }) => {
    await withoutSnapping(page)
    await withoutSnapping(other)
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.keyboard.press('k')
    await clickAt(page, { x: 500, y: 300 })
    await page.keyboard.type('Book room')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Send invite')
    await page.keyboard.press('Escape')

    const theirs = elements(other, 'todo')
    await expect(theirs).toContainText('Send invite')
    const box = (target: Page, index: number) =>
      elements(target, 'todo').locator('[data-entry] rect').nth(index)

    // Each ticks another entry at the same time.
    await Promise.all([box(page, 0).click(), box(other, 1).click()])
    for (const target of [page, other]) {
      await expect(elements(target, 'todo').locator('[data-done]')).toHaveCount(
        2,
      )
      await expect(
        elements(target, 'todo').locator('[data-slot="todo-progress"]'),
      ).toHaveText('2 of 2')
    }

    // Ada takes her tick back and Grace moves the list before she has seen it:
    // the move carries the older entries, and the server keeps the newer ones.
    const from = await centreOf(elements(other, 'todo').locator('rect').nth(1))
    await box(page, 0).click()
    await drag(
      other,
      { x: from.x + 80, y: from.y - 30 },
      { x: from.x + 280, y: from.y + 70 },
    )
    for (const target of [page, other]) {
      await expect(elements(target, 'todo').locator('[data-done]')).toHaveCount(
        1,
      )
    }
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
            const paper = document.querySelector<SVGGraphicsElement>(
              '[data-element="n1"] .note-paper',
            )
            samples.push(paper?.getBBox().x ?? Number.NaN)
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

    // Close to 0: Firefox and WebKit leave a rounding error of the transform.
    expect(samples[0]).toBeCloseTo(0, 3)
    // Where Grace let go, give or take the snapping to the grid.
    expect(Math.abs(samples.at(-1)! - 400)).toBeLessThanOrEqual(12)
    // Never backwards, and never in one big jump.
    samples.slice(1).forEach((x, index) => {
      expect(x).toBeGreaterThanOrEqual(samples[index] - 0.5)
      expect(x - samples[index]).toBeLessThan(150)
    })
  })

  test('a drag is seen while it happens and stored once when it ends', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, note('n1'))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    const from = await centreOf(elements(other, 'note'))
    const paperX = () =>
      page
        .locator('[data-element="n1"] .note-paper')
        .evaluate((paper) => (paper as SVGGraphicsElement).getBBox().x)
    const before = boardServer.traffic(BOARD)

    await other.mouse.move(from.x, from.y)
    await other.mouse.down()
    await other.mouse.move(from.x + 300, from.y, { steps: 10 })
    // Grace still holds the note: Ada sees it moved, and nothing was stored.
    await expect.poll(paperX).toBeGreaterThan(200)
    expect(boardServer.traffic(BOARD).stored).toBe(before.stored)
    expect(boardServer.traffic(BOARD).moves).toBeGreaterThan(before.moves)

    await other.mouse.up()
    await expect
      .poll(() => boardServer.traffic(BOARD).stored)
      .toBe(before.stored + 1)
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
    await chooseInBar(page, 'Line', 'Elbow')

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

  test('a label one types on an arrow appears for the other as it is typed', async ({
    page,
    other,
    boardServer,
  }) => {
    boardServer.has(BOARD, line('l1', { to: { x: 300, y: 0 } }))
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.mouse.dblclick(
      ...xy(await centreOf(element(page, 'l1').locator('path'))),
    )
    await page
      .getByRole('textbox', { name: 'Label' })
      .pressSequentially('calls')

    await expect(element(other, 'l1').locator('[data-label]')).toHaveText(
      'calls',
    )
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

  test('a pointer at rest goes along when its person scrolls the board under it', async ({
    page,
    other,
  }) => {
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await other.mouse.move(600, 400)
    await other.mouse.move(640, 420, { steps: 3 })
    const pointer = pointerOf(page, 'Grace Hopper')
    await expect
      .poll(async () => Math.round((await boxOf(pointer.locator('svg'))).y))
      .toBe(420)

    // Grace scrolls down without moving the mouse: her pointer is now further down the board.
    await other.mouse.wheel(0, 100)

    await expect
      .poll(async () => Math.round((await boxOf(pointer.locator('svg'))).y))
      .toBe(520)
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

  test('live reactions rise for everybody and leave again', async ({
    page,
    other,
  }) => {
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)
    await expect(names(page)).toHaveCount(2)

    await page.getByRole('button', { name: 'Send a reaction' }).click()
    await page.getByRole('button', { name: 'Applause' }).click()
    await page.getByRole('button', { name: 'Celebrate' }).click()

    const mine = page.locator('[data-live-reaction]')
    await expect(mine).toHaveCount(2)
    await expect(mine.first()).toContainText('You')
    const theirs = other.locator('[data-live-reaction="👏"]')
    await expect(theirs).toContainText('Ada Lovelace')
    await expect(other.locator('[data-live-reaction="🎉"]')).toHaveCount(1)
    // Side by side, not on top of each other.
    const lanes = await other
      .locator('[data-live-reaction]')
      .evaluateAll((all) => all.map((one) => (one as HTMLElement).style.left))
    expect(new Set(lanes).size).toBe(2)
    // One stands in the middle lane, centred on the middle of the screen.
    expect(lanes).toContain('-32px')

    // Gone after a few seconds, and nothing was put on the board.
    await expect(theirs).toHaveCount(0, { timeout: 6000 })
    await expect(mine).toHaveCount(0)
    await expect(
      history(page).getByRole('button', { name: 'Undo' }),
    ).toBeDisabled()
  })
})

test('an editor brings everybody or one person to their view, and they can go back (#272)', async ({
  page,
  other,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    note('n1', { x: 0, y: 0, text: 'Here' }),
    note('n2', { x: 3000, y: 2000, text: 'Over there' }),
  )
  await openBoard(page, BOARD)
  await openBoard(other, BOARD)
  await expect(people(page).getByRole('listitem')).toHaveCount(2)
  const notice = (on: Page) => on.locator('[data-bring-notice]')
  const inViewport = async (on: Page, id: string) => {
    const box = await boxOf(element(on, id))
    return (
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= 1440 &&
      box.y + box.height <= 900
    )
  }

  // Grace zooms in to 100 %, where the far note is out of view; Ada sees both.
  await history(other).getByRole('button', { name: 'Back to 100 %' }).click()
  await expect.poll(() => inViewport(other, 'n2')).toBe(false)
  await expect.poll(() => inViewport(page, 'n2')).toBe(true)

  // Ada brings everybody from the menu of her own avatar.
  await people(page)
    .getByRole('button', { name: 'Actions for Ada Lovelace' })
    .click()
  await page.getByRole('menuitem', { name: 'Bring everyone to me' }).click()

  // Grace follows Ada's view and gets a notice near the bottom.
  await expect(notice(other)).toContainText(
    'Ada Lovelace brought you to their view',
  )
  await expect(other.locator('[data-follow-frame]')).toBeVisible()
  await expect.poll(() => inViewport(other, 'n2')).toBe(true)
  expect((await boxOf(notice(other))).y).toBeGreaterThan(450)

  // Going back ends following and returns to where she was.
  await notice(other).getByRole('button', { name: 'Go back' }).click()
  await expect(notice(other)).toHaveCount(0)
  await expect(other.locator('[data-follow-frame]')).toHaveCount(0)
  await expect.poll(() => inViewport(other, 'n2')).toBe(false)

  // One person, from the menu of their avatar; "OK" keeps following.
  await people(page)
    .getByRole('button', { name: 'Actions for Grace Hopper' })
    .click()
  await page.getByRole('menuitem', { name: 'Bring Grace Hopper to me' }).click()
  await expect(notice(other)).toBeVisible()
  await notice(other).getByRole('button', { name: 'OK' }).click()
  await expect(notice(other)).toHaveCount(0)
  await expect(other.locator('[data-follow-frame]')).toBeVisible()
  await expect.poll(() => inViewport(other, 'n2')).toBe(true)

  // A viewer gets no menu: pressing an avatar follows at once.
  boardServer.setRole(BOARD, grace.id, 'viewer')
  await expect(
    people(other).getByRole('button', { name: 'Follow Ada Lovelace' }),
  ).toBeVisible()
})

test('a highlight glows for everybody, and whoever does not see it can jump there or dismiss it (#242)', async ({
  page,
  other,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    note('n1', { x: 0, y: 0, text: 'Here' }),
    note('n2', { x: 3000, y: 2000, text: 'Over there' }),
  )
  boardServer.setRole(BOARD, grace.id, 'viewer')
  await openBoard(page, BOARD)
  await openBoard(other, BOARD)
  await expect(people(page).getByRole('listitem')).toHaveCount(2)
  const notice = (on: Page) => on.locator('[data-highlight-notice]')
  const glows = (on: Page) => on.locator('[data-highlight-glow]')
  const inViewport = async (on: Page, id: string) => {
    const box = await boxOf(element(on, id))
    return (
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= 1440 &&
      box.y + box.height <= 900
    )
  }

  // Grace zooms in to 100 %, where the far note is out of view.
  await history(other).getByRole('button', { name: 'Back to 100 %' }).click()
  await expect.poll(() => inViewport(other, 'n2')).toBe(false)

  // Ada points everybody to the far note with Shift+P.
  await element(page, 'n2').click()
  await page.keyboard.press('Shift+P')
  await expect(glows(page)).toContainText('You')
  await expect(notice(page)).toHaveCount(0)

  // Grace gets a notice near the bottom, not at the top edge.
  await expect(notice(other)).toContainText(
    'Ada Lovelace wants to show you something',
  )
  await expect(notice(other)).toContainText('Sticky note')
  await expect(notice(other)).toHaveAttribute('role', 'status')
  const placed = await boxOf(notice(other))
  expect(placed.y).toBeGreaterThan(450)
  await expect(glows(other)).toHaveAttribute('data-highlight-ids', 'n2')

  // Jumping there brings the note into view and lets it glow again.
  await notice(other).getByRole('button', { name: 'Jump there' }).click()
  await expect(notice(other)).toHaveCount(0)
  await expect.poll(() => inViewport(other, 'n2')).toBe(true)
  await expect(glows(other).last()).toContainText('Ada Lovelace')

  // A highlight of the note Grace no longer sees: she dismisses it and stays where she is.
  await element(page, 'n1').click()
  await page.keyboard.press('Shift+P')
  await expect(notice(other)).toBeVisible()
  // Once the glide has ended.
  let before = await boxOf(element(other, 'n2'))
  await expect
    .poll(async () => {
      const last = before
      await other.waitForTimeout(100)
      before = await boxOf(element(other, 'n2'))
      return before.x === last.x && before.y === last.y
    })
    .toBe(true)
  await notice(other).getByRole('button', { name: 'Dismiss' }).click()
  await expect(notice(other)).toHaveCount(0)
  expect(await boxOf(element(other, 'n2'))).toEqual(before)

  // A viewer may highlight too, from the menu; Ada sees the note already, so it only glows.
  await element(other, 'n2').click({ button: 'right' })
  await other.getByRole('menuitem', { name: 'Show to everyone' }).click()
  await expect(glows(page).last()).toContainText('Grace Hopper')
  await expect(notice(page)).toHaveCount(0)

  // Nothing was put on the board, and the glow leaves again.
  await expect(glows(page)).toHaveCount(0, { timeout: 6000 })
  await expect(
    history(page).getByRole('button', { name: 'Undo' }),
  ).toBeDisabled()
})

function xy(point: { x: number; y: number }): [number, number] {
  return [point.x, point.y]
}

test('a note sorted into a table by one shows in the same cell for the other (#188)', async ({
  page,
  other,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(
    BOARD,
    {
      id: 't',
      type: 'table',
      z: 1,
      version: 1,
      data: {
        x: -340,
        y: -200,
        w: 672,
        h: 224,
        columns: [
          { id: 'c1', name: 'Now' },
          { id: 'c2', name: 'Later' },
        ],
        rows: [],
        color: 'blue',
      },
    },
    note('n', { x: -340, y: 120, w: 144, h: 144, text: 'Shared' }),
  )
  await openBoard(page, BOARD)
  await openBoard(other, BOARD)

  const table = await boxOf(element(page, 't'))
  await drag(page, await centreOf(element(page, 'n')), {
    x: table.x + table.width * 0.7,
    y: table.y + table.height * 0.6,
  })

  const theirs = element(other, 'n')
  const theirTable = await boxOf(element(other, 't'))
  await expect
    .poll(async () => (await boxOf(theirs)).x - theirTable.x)
    .toBeGreaterThan(theirTable.width / 2)
  expect(
    boardServer.elements(BOARD).find((e) => e.id === 'n')?.data?.cell,
  ).toMatchObject({ table: 't', column: 'c2' })
})
