import type { Page } from '@playwright/test'

import {
  boxOf,
  centreOf,
  clickAt,
  drag,
  elements,
  history,
  openBoard,
  overlap,
  selectionBar,
  withoutSnapping,
} from './board'
import { expect, grace, mockBackend, test as base } from './fixtures'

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

const topic = (page: Page, text: string) =>
  elements(page, 'topic').filter({ hasText: text })

test.describe('mind maps', () => {
  test('are typed with the keys, lay themselves out, fold and move for both people', async ({
    page,
    other,
  }) => {
    await withoutSnapping(page)
    await withoutSnapping(other)
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.keyboard.press('m')
    await clickAt(page, { x: 720, y: 450 })
    await page.keyboard.type('Trip')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Food')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Pasta')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Pizza')
    await page.keyboard.press('Escape')
    await clickAt(page, await centreOf(topic(page, 'Trip')))
    await page.keyboard.press('Tab')
    await page.keyboard.type('Route')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Beach with a long name that wraps')
    await page.keyboard.press('Escape')

    await expect(elements(page, 'topic')).toHaveCount(6)
    await expect(page.locator('[data-slot="branch-lines"] path')).toHaveCount(5)
    // No two topics overlap.
    const boxes = await Promise.all(
      (await elements(page, 'topic').all()).map((one) => boxOf(one)),
    )
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(overlap(boxes[i], boxes[j])).toBe(false)
      }
    }
    await page.screenshot({ path: 'test-results/mind-map.png' })

    // Grace sees the same map.
    await expect(elements(other, 'topic')).toHaveCount(6)
    await expect(topic(other, 'Pizza')).toBeVisible()

    // Ada folds Food; Pasta and Pizza are gone for both.
    const fold = page.locator('[data-topic-control="fold"]').first()
    await clickAt(page, await centreOf(fold.locator('circle')))
    await expect(elements(page, 'topic')).toHaveCount(4)
    await expect(elements(other, 'topic')).toHaveCount(4)
    await history(page).getByRole('button', { name: 'Undo' }).click()
    await expect(elements(other, 'topic')).toHaveCount(6)

    // Grace drags the whole map by its centre; the branches come along.
    const pizzaBefore = await centreOf(topic(page, 'Pizza'))
    const centre = await centreOf(topic(other, 'Trip'))
    await drag(other, centre, { x: centre.x - 100, y: centre.y + 60 })
    await expect
      .poll(async () => (await centreOf(topic(page, 'Pizza'))).x)
      .toBeCloseTo(pizzaBefore.x - 100, 0)
    await page.screenshot({ path: 'test-results/mind-map-moved.png' })
  })

  test('mark topics as pros and cons from the bar, with any emoji or icon', async ({
    page,
    other,
    boardServer,
  }) => {
    await withoutSnapping(page)
    await openBoard(page, BOARD)
    await openBoard(other, BOARD)

    await page.keyboard.press('m')
    await clickAt(page, { x: 720, y: 450 })
    await page.keyboard.type('Move')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Cheap')
    await page.keyboard.press('Enter')
    await page.keyboard.type('Loud')
    await page.keyboard.press('Escape')
    await page.keyboard.press('Escape')

    // One click: a pro.
    const cheapWidth = (await boxOf(topic(page, 'Cheap'))).width
    await clickAt(page, await centreOf(topic(page, 'Cheap')))
    await selectionBar(page).getByRole('button', { name: 'Mark' }).click()
    await page.getByRole('menuitem', { name: 'Thumbs up' }).click()
    await expect(
      topic(page, 'Cheap').locator('[data-slot="topic-mark"]'),
    ).toHaveAttribute('data-mark', '👍')
    await expect
      .poll(async () => (await boxOf(topic(page, 'Cheap'))).width)
      .toBeGreaterThan(cheapWidth)
    // Grace sees it, and the server keeps it.
    await expect(
      topic(other, 'Cheap').locator('[data-slot="topic-mark"]'),
    ).toHaveAttribute('data-mark', '👍')
    await expect
      .poll(() =>
        boardServer
          .elements(BOARD)
          .some(
            (element) =>
              element.type === 'topic' &&
              (element.data as { emoji?: string }).emoji === '👍',
          ),
      )
      .toBe(true)

    // Any emoji from the picker: a con.
    await expect(page.getByRole('menu')).toHaveCount(0)
    await clickAt(page, await centreOf(topic(page, 'Loud')))
    await selectionBar(page).getByRole('button', { name: 'Mark' }).click()
    await page.getByRole('menuitem', { name: 'More emoji and icons…' }).click()
    const picker = page.getByRole('dialog', {
      name: 'Mark with an emoji or an icon',
    })
    await expect(picker).toBeVisible()
    await picker.getByRole('combobox', { name: 'Search emoji' }).fill('bicycle')
    await picker
      .getByRole('listbox', { name: 'Emoji' })
      .getByRole('option', { name: 'Bicycle', exact: true })
      .click()
    await expect(picker).toHaveCount(0)
    await expect(
      topic(page, 'Loud').locator('[data-slot="topic-mark"]'),
    ).toHaveAttribute('data-mark', '🚲')

    // Removed again, and undone.
    await expect(page.getByRole('menu')).toHaveCount(0)
    await selectionBar(page).getByRole('button', { name: 'Mark' }).click()
    await page.getByRole('menuitem', { name: 'Remove mark' }).click()
    await expect(
      topic(page, 'Loud').locator('[data-slot="topic-mark"]'),
    ).not.toHaveAttribute('data-mark')
    await history(page).getByRole('button', { name: 'Undo' }).click()
    await expect(
      topic(page, 'Loud').locator('[data-slot="topic-mark"]'),
    ).toHaveAttribute('data-mark', '🚲')
    await page.keyboard.press('Escape')
    await page.screenshot({ path: 'test-results/mind-map-marks.png' })
  })

  test('grow in all four directions, chosen with Alt and the arrow keys, and move between them', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page, BOARD)
    const url = page.url()

    await page.keyboard.press('m')
    await clickAt(page, { x: 720, y: 450 })
    await page.keyboard.type('Trip')
    await page.keyboard.press('Escape')
    const trip = topic(page, 'Trip')
    const add = async (key: string, text: string, children: string[]) => {
      await clickAt(page, await centreOf(trip))
      await page.keyboard.press(`Alt+${key}`)
      await page.keyboard.type(text)
      for (const [index, child] of children.entries()) {
        await page.keyboard.press(index === 0 ? 'Tab' : 'Enter')
        await page.keyboard.type(child)
      }
      await page.keyboard.press('Escape')
    }
    await add('ArrowRight', 'Food', ['Pasta', 'Pizza'])
    await add('ArrowLeft', 'Route', ['Map'])
    await add('ArrowUp', 'Sky', ['Sun', 'Moon', 'Stars'])
    await add('ArrowDown', 'Sea', ['Fish', 'Crab'])
    // Alt and the arrow keys never left the board.
    expect(page.url()).toBe(url)

    await expect(elements(page, 'topic')).toHaveCount(13)
    const middle = await centreOf(trip)
    const tripBox = await boxOf(trip)
    const sky = await boxOf(topic(page, 'Sky'))
    const sea = await boxOf(topic(page, 'Sea'))
    expect(sky.y + sky.height).toBeLessThan(tripBox.y)
    expect(sea.y).toBeGreaterThan(tripBox.y + tripBox.height)
    expect((await centreOf(topic(page, 'Sun'))).y).toBeCloseTo(
      (await centreOf(topic(page, 'Stars'))).y,
      0,
    )
    expect((await centreOf(topic(page, 'Sun'))).x).toBeLessThan(middle.x)
    const boxes = await Promise.all(
      (await elements(page, 'topic').all()).map((one) => boxOf(one)),
    )
    for (let i = 0; i < boxes.length; i++) {
      for (let j = i + 1; j < boxes.length; j++) {
        expect(overlap(boxes[i], boxes[j])).toBe(false)
      }
    }
    await page.screenshot({ path: 'test-results/mind-map-four-directions.png' })

    // Food is dragged from the right to below the centre and takes its branch along.
    const food = await centreOf(topic(page, 'Food'))
    const crab = await boxOf(topic(page, 'Crab'))
    const target = { x: middle.x + 40, y: crab.y + crab.height + 60 }
    await drag(page, food, target)
    await expect
      .poll(async () => (await boxOf(topic(page, 'Food'))).y)
      .toBeGreaterThan(tripBox.y + tripBox.height)
    const foodBox = await boxOf(topic(page, 'Food'))
    expect((await boxOf(topic(page, 'Pasta'))).y).toBeGreaterThan(
      foodBox.y + foodBox.height,
    )
    await page.screenshot({ path: 'test-results/mind-map-moved-below.png' })
  })

  test('grow deeper levels with the buttons of a selected topic, with a mouse', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page, BOARD)

    await page.keyboard.press('m')
    await clickAt(page, { x: 720, y: 450 })
    await page.keyboard.type('Trip')
    await page.keyboard.press('Escape')

    // The centre offers a child on each side and no sibling; a level below it offers one child and a sibling.
    await clickAt(page, await centreOf(topic(page, 'Trip')))
    const child = page.locator('[data-topic-control="child"]')
    await expect(child).toHaveCount(4)
    await expect(page.locator('[data-topic-control="sibling"]')).toHaveCount(0)
    const right = page.locator(
      '[data-topic-control="child"][data-side="right"]',
    )
    await expect(right.locator('title')).toHaveText('Add a subtopic (Tab)')
    await clickAt(page, await centreOf(right.locator('circle')))
    await page.keyboard.type('Food')
    await page.keyboard.press('Escape')

    await clickAt(page, await centreOf(topic(page, 'Food')))
    await expect(page.locator('[data-topic-control="sibling"]')).toHaveCount(1)
    await clickAt(page, await centreOf(child.locator('circle')))
    await page.keyboard.type('Pasta')
    await page.keyboard.press('Escape')

    await clickAt(page, await centreOf(topic(page, 'Pasta')))
    await clickAt(page, await centreOf(child.locator('circle')))
    await page.keyboard.type('Penne')
    await page.keyboard.press('Escape')

    await expect(elements(page, 'topic')).toHaveCount(4)
    await expect(page.locator('[data-slot="branch-lines"] path')).toHaveCount(3)
    const penne = await boxOf(topic(page, 'Penne'))
    const pasta = await boxOf(topic(page, 'Pasta'))
    expect(penne.x).toBeGreaterThan(pasta.x + pasta.width - 1)
    await page.screenshot({ path: 'test-results/mind-map-buttons.png' })
  })

  test('keep a space typed at the end of a topic on its line (#240)', async ({
    page,
  }) => {
    await withoutSnapping(page)
    await openBoard(page, BOARD)

    await page.keyboard.press('m')
    await clickAt(page, { x: 720, y: 450 })
    await page.keyboard.type('Trip')
    await page.keyboard.press('Tab')
    await page.keyboard.type('Food ')

    // Where the caret stands: the text before it laid out as the field lays it out.
    const caret = await page
      .getByRole('textbox')
      .evaluate((field: HTMLTextAreaElement) => {
        const style = getComputedStyle(field)
        const copy = document.createElement('div')
        for (const key of [
          'width',
          'font',
          'lineHeight',
          'whiteSpace',
          'overflowWrap',
          'textAlign',
          'padding',
          'boxSizing',
        ] as const) {
          copy.style[key] = style[key]
        }
        copy.style.position = 'absolute'
        copy.textContent = field.value.slice(0, field.selectionStart)
        const mark = copy.appendChild(document.createElement('span'))
        mark.textContent = '\u200b'
        document.body.append(copy)
        const top = mark.offsetTop
        copy.remove()
        return { top, value: field.value }
      })
    expect(caret).toEqual({ top: 0, value: 'Food ' })

    await page.keyboard.type('trip')
    await page.keyboard.press('Escape')
    await expect(topic(page, 'Food trip')).toHaveCount(1)
  })
})
