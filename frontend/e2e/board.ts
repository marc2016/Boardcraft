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

/** The middle of the window: where the origin of an empty board lies. */
export function middle(page: Page): Point {
  const { width, height } = page.viewportSize()!
  return { x: width / 2, y: height / 2 }
}

export async function boxOf(locator: Locator) {
  const box = await locator.boundingBox()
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
