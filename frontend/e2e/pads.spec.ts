import {
  centreOf,
  drag,
  element,
  history,
  openBoard,
  withoutSnapping,
} from './board'
import { note, type BoardServer, type StoredElement } from './boardServer'
import { expect, test } from './fixtures'

/** Note pads that tear off new sticky notes (#172). */

const BOARD = 'b-sprint'

function pad(id: string, data: Record<string, unknown> = {}): StoredElement {
  return {
    id,
    type: 'pad',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 176, h: 176, color: 'blue', ...data },
  }
}

const notes = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).filter((element) => element.type === 'note')

test('a drag on the sheet tears off a note, the strip moves the pad, undo takes the note back', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, pad('p'), note('n', { x: 600, y: 0 }))
  await openBoard(page)

  const sheet = await centreOf(element(page, 'p'))
  const target = await centreOf(element(page, 'n'))
  await drag(page, sheet, { x: sheet.x + 300, y: sheet.y + 40 })
  await expect.poll(() => notes(boardServer).length).toBe(2)
  const torn = notes(boardServer).find((element) => element.id !== 'n')!
  expect(torn.data).toMatchObject({ color: 'blue', w: 176, h: 176, text: '' })
  await expect(page.getByRole('textbox')).toBeFocused()
  await page.keyboard.type('Torn off')
  await page.keyboard.press('Escape')
  await page.screenshot({ path: 'test-results/pad.png' })

  // Torn onto a note: it goes onto that note's stack.
  await drag(page, sheet, target)
  await expect.poll(() => notes(boardServer).length).toBe(3)
  await expect(page.locator('[data-slot="stack-count"]')).toHaveText('2')

  // The glued strip moves the pad and makes no note.
  const strip = { x: sheet.x, y: sheet.y - 80 }
  await drag(page, strip, { x: strip.x, y: strip.y + 260 })
  await expect
    .poll(() => boardServer.elements(BOARD).find((e) => e.id === 'p')?.data?.y)
    .toBeGreaterThan(200)
  expect(notes(boardServer)).toHaveLength(3)

  // Undo: the pad goes back, then the last tear is gone.
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect.poll(() => notes(boardServer).length).toBe(2)
})
