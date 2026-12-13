import { canvas, elements, openBoard } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'

test.describe('arrows with the keyboard', () => {
  test('two notes selected with Tab and Space are connected from the menu', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      'b-sprint',
      note('n1', { x: -300, y: 0 }),
      note('n2', { x: 100, y: 0 }),
    )
    await openBoard(page)
    await canvas(page).focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await page.keyboard.press('Shift+F10')
    const menu = page.getByRole('menu', { name: 'Selection' })
    await menu.getByRole('menuitem', { name: 'Connect with arrows' }).click()

    await expect(elements(page, 'line')).toHaveCount(1)
    await expect
      .poll(() =>
        boardServer
          .elements('b-sprint')
          .filter((e) => e.type === 'line')
          .map((e) => {
            const { from, to } = e.data as {
              from: { element?: string; side?: string }
              to: { element?: string; side?: string }
            }
            return [from.element, from.side, to.element, to.side]
          }),
      )
      .toEqual([['n1', 'right', 'n2', 'left']])

    await page.keyboard.press('ControlOrMeta+z')
    await expect(elements(page, 'line')).toHaveCount(0)
  })

  test('Alt+Shift with an arrow key adds a connected copy', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { x: 0, y: 0, text: 'Start' }))
    await openBoard(page)
    await canvas(page).focus()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Space')
    await page.keyboard.press('Alt+Shift+ArrowRight')

    await expect(elements(page, 'note')).toHaveCount(2)
    await expect(elements(page, 'line')).toHaveCount(1)
    await page.keyboard.type('Next')
    await page.keyboard.press('Escape')
    await expect
      .poll(() =>
        boardServer
          .elements('b-sprint')
          .filter((e) => e.type === 'note')
          .map((e) => e.data?.text)
          .sort(),
      )
      .toEqual(['Next', 'Start'])
  })
})
