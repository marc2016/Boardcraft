import type { Locator, Page } from '@playwright/test'

import { expect } from './fixtures'

/** What the tests of the board screen share: where things are and how to draw. */

export type Point = { x: number; y: number }

export const canvas = (page: Page) =>
  page.getByRole('application', { name: 'Board' })
export const tools = (page: Page) =>
  page.getByRole('toolbar', { name: 'Tools' })
export const tool = (page: Page, name: string) =>
  tools(page).getByRole('button', { name, exact: true })
export const history = (page: Page) =>
  page.getByRole('toolbar', { name: 'History and zoom' })
export const selectionBar = (page: Page) =>
  page.getByRole('toolbar', { name: 'Selection' })
export const people = (page: Page) =>
  page.getByRole('list', { name: 'People on this board' })
export const boardMenu = (page: Page) =>
  page.getByRole('button', { name: /, board menu$/ })
export const textField = (page: Page) =>
  page.getByRole('textbox', { name: 'Text' })

/** Every element on the board, or those of one type. */
export const elements = (page: Page, type?: string) =>
  page.locator(type ? `[data-element][data-type="${type}"]` : '[data-element]')
export const element = (page: Page, id: string) =>
  page.locator(`[data-element="${id}"]`)

export async function openBoard(page: Page, id = 'b-sprint') {
  await page.goto(`/b/${id}`)
  await expect(canvas(page)).toBeVisible()
  await expect(page.getByText('Loading board…')).toHaveCount(0)
}

/** Leaves snapping out on this page, also after a reload, for tests of where exactly the pointer puts things. */
export async function withoutSnapping(page: Page) {
  await page.addInitScript(() => {
    localStorage.setItem('boardcraft.board.snap-grid', 'off')
    localStorage.setItem('boardcraft.board.snap-elements', 'off')
  })
}

/** The middle of the window: where the origin of an empty board lies. */
export function middle(page: Page): Point {
  const { width, height } = page.viewportSize()!
  return { x: width / 2, y: height / 2 }
}

/**
 * Where a locator is on the page. Firefox measures a group around a nested
 * `<svg>` with a viewBox too large (it scales the drawing twice), as in icons,
 * emoji and pads; there a group is measured as the union of its parts, and a
 * nested `<svg>` by its own box (#3).
 */
export async function boxOf(locator: Locator) {
  const firefox =
    locator.page().context().browser()?.browserType().name() === 'firefox'
  const tag = firefox
    ? await locator.evaluate((node) => node.tagName.toLowerCase())
    : null
  const box =
    tag === 'g'
      ? await locator.evaluate((group) => {
          type Box = {
            left: number
            top: number
            right: number
            bottom: number
          }
          const parts = (node: Element): Box[] => {
            if (node.tagName.toLowerCase() !== 'g') {
              const r = node.getBoundingClientRect()
              return r.width === 0 && r.height === 0 ? [] : [r]
            }
            return [...node.children].flatMap(parts)
          }
          const all = parts(group)
          if (all.length === 0) {
            return null
          }
          const left = Math.min(...all.map((b) => b.left))
          const top = Math.min(...all.map((b) => b.top))
          return {
            x: left,
            y: top,
            width: Math.max(...all.map((b) => b.right)) - left,
            height: Math.max(...all.map((b) => b.bottom)) - top,
          }
        })
      : await locator.boundingBox()
  if (box === null) {
    throw new Error('The element is not on the page.')
  }
  return box
}

export async function centreOf(locator: Locator): Promise<Point> {
  const box = await boxOf(locator)
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

export async function clickAt(page: Page, point: Point) {
  await page.mouse.click(point.x, point.y)
}

/** Presses at one point and lets go at another, with moves in between as a hand makes them. */
export async function drag(page: Page, from: Point, to: Point) {
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move((from.x + to.x) / 2, (from.y + to.y) / 2, { steps: 4 })
  await page.mouse.move(to.x, to.y, { steps: 4 })
  await page.mouse.up()
}

export function contains(
  box: { x: number; y: number; width: number; height: number },
  point: Point,
) {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.width &&
    point.y >= box.y &&
    point.y <= box.y + box.height
  )
}

export function overlap(
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) {
  return (
    a.x < b.x + b.width &&
    b.x < a.x + a.width &&
    a.y < b.y + b.height &&
    b.y < a.y + a.height
  )
}

/** The marker of a docking point of an element. */
export const marker = (page: Page, id: string, side: string) =>
  page.locator(`[data-marker="${side}"][data-marker-of="${id}"]`)

/** The points a line is drawn through, in board coordinates, from its path. */
/** Opens a popover of the bar at the selection ("Head at the start", "Head at the end" or "Line"), presses a choice in it and closes it. */
export async function chooseInBar(page: Page, popover: string, choice: string) {
  await selectionBar(page)
    .getByRole('button', { name: popover, exact: true })
    .click()
  await page
    .getByRole('dialog')
    .getByRole('button', { name: choice, exact: true })
    .click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

export async function pathPoints(line: Locator): Promise<Point[]> {
  // The first path is the line; heads other than the arrow follow as paths of their own.
  const d = (await line.locator('path').first().getAttribute('d')) ?? ''
  return [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((match) => ({
    x: Number(match[1]),
    y: Number(match[2]),
  }))
}

/** Whether every segment of a path runs horizontally or vertically. */
export function isOrthogonal(points: Point[]): boolean {
  return points.every(
    (point, index) =>
      index === 0 ||
      Math.abs(point.x - points[index - 1].x) < 0.01 ||
      Math.abs(point.y - points[index - 1].y) < 0.01,
  )
}

/** The tip of the arrowhead at the end of a line, in board coordinates. */
export async function arrowTip(line: Locator): Promise<Point> {
  const points = (await line.locator('polygon').first().getAttribute('points'))!
  const [x, y] = points.split(' ')[0].split(',').map(Number)
  return { x, y }
}
