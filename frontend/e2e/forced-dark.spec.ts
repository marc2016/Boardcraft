import type { Locator, Page } from '@playwright/test'

import { boardMenu, element, openBoard, selectionBar } from './board'
import { note } from './boardServer'
import { expect, test } from './fixtures'
import { distinctColours } from './pixels'

/*
 * Some browsers darken pages by force (Chrome's auto dark mode, Samsung
 * Internet). The app is light only, so it opts out (#109). The darkening
 * happens while painting, so only the pixels show it, not computed styles.
 * Launch options need a worker of their own: hence a file of its own.
 */
test.skip(
  ({ browserName }) => browserName !== 'chromium',
  'Forced darkening is a setting of Chromium',
)

test.use({
  colorScheme: 'dark',
  launchOptions: { args: ['--blink-settings=forceDarkModeEnabled=true'] },
})

/** A few pixels inside the left edge of a floating bar, where no icon or text is. */
async function edgeOf(locator: Locator) {
  const box = await locator.boundingBox()
  if (box === null) throw new Error('The bar is not on the page.')
  return { x: box.x + 3, y: box.y + box.height / 2 - 2, width: 4, height: 4 }
}

async function expectLight(page: Page, locator: Locator) {
  for (const [r, g, b] of await distinctColours(page, await edgeOf(locator))) {
    expect(Math.min(r, g, b)).toBeGreaterThan(200)
  }
}

test('leaves the board and the selection bar light while a note is selected and after', async ({
  page,
  boardServer,
}) => {
  boardServer.has('b-sprint', note('n1', { text: 'Hi' }))
  await openBoard(page)
  const menu = page.locator('.surface', { has: boardMenu(page) }).first()
  await expectLight(page, menu)

  await element(page, 'n1').click({ force: true })
  await expect(selectionBar(page)).toBeVisible()
  await expectLight(page, menu)
  await expectLight(page, selectionBar(page))

  await page.keyboard.press('Escape')
  await expect(selectionBar(page)).toHaveCount(0)
  await expectLight(page, menu)
})
