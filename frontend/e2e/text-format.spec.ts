import type { Page } from '@playwright/test'

import {
  centreOf,
  clickAt,
  element,
  history,
  openBoard,
  selectionBar,
  textField,
} from './board'
import { note, shape, type BoardServer } from './boardServer'
import { expect, test } from './fixtures'

/** Formatting the text in shapes (#296). */

const BOARD = 'b-sprint'

function stored(boardServer: BoardServer, id: string) {
  return boardServer.elements(BOARD).find((element) => element.id === id)
}

const panel = (page: Page) => page.getByRole('dialog', { name: 'Text format' })

async function openPanel(page: Page) {
  await selectionBar(page).getByRole('button', { name: 'Text format' }).click()
  await expect(panel(page)).toBeVisible()
}

test('the text of a shape is formatted from the selection bar, for everybody and after a reload', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    shape('s1', { x: 0, y: 0, w: 240, h: 140, text: 'Release plan' }),
  )
  await openBoard(page)
  await clickAt(page, await centreOf(element(page, 's1')))
  await openPanel(page)

  await panel(page).getByRole('button', { name: 'Bold' }).click()
  await panel(page).getByRole('button', { name: 'Underline' }).click()
  await panel(page).getByRole('button', { name: 'Align left' }).click()
  await panel(page).getByRole('button', { name: 'Top' }).click()
  await panel(page).getByRole('button', { name: 'Handwriting' }).click()
  await panel(page).getByRole('button', { name: 'Large', exact: true }).click()

  await expect
    .poll(() => stored(boardServer, 's1')?.data)
    .toMatchObject({
      bold: true,
      underline: true,
      align: 'left',
      valign: 'top',
      font: 'hand',
      textSize: 'l',
    })
  await expect(
    panel(page).getByRole('button', { name: 'Bold' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(
    panel(page).getByRole('button', { name: 'Handwriting' }),
  ).toHaveAttribute('aria-pressed', 'true')

  const drawn = element(page, 's1').locator('text')
  await expect(drawn).toHaveAttribute('font-weight', '700')
  await expect(drawn).toHaveAttribute('text-anchor', 'start')
  await expect(drawn).toHaveAttribute('font-family', /Caveat/)
  await expect(drawn).toHaveAttribute('font-size', '24')
  await expect(
    element(page, 's1').locator('[data-slot="text-rule"]'),
  ).toHaveCount(1)

  // The text starts at the top left of the shape.
  const box = (await element(page, 's1').locator('rect').first().boundingBox())!
  const text = (await drawn.boundingBox())!
  expect(text.x - box.x).toBeLessThan(20)
  expect(text.y - box.y).toBeLessThan(24)

  // It is drawn the same way after a reload.
  await page.reload()
  await expect(element(page, 's1').locator('text')).toHaveAttribute(
    'font-family',
    /Caveat/,
  )
  await expect(element(page, 's1').locator('text')).toHaveAttribute(
    'text-anchor',
    'start',
  )
})

test('a choice changes every selected shape in one step for undo, and no note', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    shape('s1', { x: 0, y: 0, text: 'One' }),
    shape('s2', { x: 240, y: 0, text: 'Two' }),
    note('n1', { x: 0, y: 200, text: 'Note' }),
  )
  await openBoard(page)
  await page.keyboard.press('ControlOrMeta+a')
  await openPanel(page)

  await panel(page).getByRole('button', { name: 'Italic' }).click()

  await expect.poll(() => stored(boardServer, 's1')?.data?.italic).toBe(true)
  await expect.poll(() => stored(boardServer, 's2')?.data?.italic).toBe(true)
  expect(stored(boardServer, 'n1')?.data?.italic).toBeUndefined()

  await page.keyboard.press('Escape')
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect
    .poll(() => stored(boardServer, 's1')?.data?.italic)
    .toBeUndefined()
  await expect
    .poll(() => stored(boardServer, 's2')?.data?.italic)
    .toBeUndefined()
})

test('Ctrl+B makes the text bold while it is typed, and typing goes on', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    shape('s1', { x: 0, y: 0, w: 240, h: 140, align: 'right' }),
  )
  await openBoard(page)
  await page.mouse.dblclick(...xy(await centreOf(element(page, 's1'))))
  await expect(textField(page)).toBeFocused()
  await expect(textField(page)).toHaveCSS('text-align', 'right')

  await page.keyboard.type('Bold')
  await page.keyboard.press('ControlOrMeta+b')
  await expect(textField(page)).toBeFocused()
  await page.keyboard.type(' move')

  await expect(textField(page)).toHaveCSS('font-weight', '700')
  await expect
    .poll(() => stored(boardServer, 's1')?.data)
    .toMatchObject({ bold: true, text: 'Bold move' })
})

test('Ctrl+U underlines the selected shapes', async ({ page, boardServer }) => {
  boardServer.has(BOARD, shape('s1', { text: 'Under' }))
  await openBoard(page)
  await clickAt(page, await centreOf(element(page, 's1')))

  await page.keyboard.press('ControlOrMeta+u')

  await expect.poll(() => stored(boardServer, 's1')?.data?.underline).toBe(true)
})

test('locked shapes offer no text format', async ({ page, boardServer }) => {
  boardServer.has(BOARD, shape('s1', { text: 'Fixed', locked: true }))
  await openBoard(page)
  await clickAt(page, await centreOf(element(page, 's1')))

  await expect(selectionBar(page)).toBeVisible()
  await expect(
    selectionBar(page).getByRole('button', { name: 'Text format' }),
  ).toHaveCount(0)
})

function xy(point: { x: number; y: number }): [number, number] {
  return [point.x, point.y]
}
