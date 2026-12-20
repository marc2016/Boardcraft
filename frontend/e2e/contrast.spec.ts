import type { Page } from '@playwright/test'

import {
  boardMenu,
  centreOf,
  clickAt,
  element,
  openBoard,
  selectionBar,
} from './board'
import {
  accountRow,
  chooseAccountAction,
  mockAdministration,
} from './administration'
import { note, pen, shape } from './boardServer'
import {
  boardTile,
  emulateReducedTransparency,
  expect,
  glassSwitch,
  settled,
  test,
} from './fixtures'
import { contrastRatio, measureContrast } from './pixels'

const MINIMUM = 4.5

/** Fails with a list of every text or icon below the minimum. */
async function expectReadable(page: Page, atLeast = 4) {
  // Let transitions and the pop of the current entry come to rest first.
  await settled(page)
  const results = await measureContrast(page)
  expect(results.length).toBeGreaterThanOrEqual(atLeast)
  const tooLow = results
    .filter((result) => result.ratio < MINIMUM)
    .map(
      (result) =>
        `${result.ratio.toFixed(2)}:1 ${result.what} "${result.text}" rgb(${result.colour}) on rgb(${result.against})`,
    )
  expect(tooLow).toEqual([])
}

/** What a browser without backdrop blur shows: the values of the @supports fallback. */
async function withoutBlur(page: Page) {
  await page.addStyleTag({
    content:
      ':root[data-glass="on"] { --surface: rgb(255 255 255 / 0.85) !important; --surface-raised: rgb(255 255 255 / 0.92) !important; --surface-filter: none !important }',
  })
}

/** The same for the dark scheme. */
async function withoutBlurDark(page: Page) {
  await page.addStyleTag({
    content:
      ':root[data-glass="on"] { --surface: rgb(23 29 39 / 0.92) !important; --surface-raised: rgb(27 34 48 / 0.96) !important; --surface-filter: none !important }',
  })
}

/** The glass look at its strongest: the most see-through the slider allows. */
async function fullStrength(page: Page) {
  await page.evaluate(() =>
    document.documentElement.style.setProperty('--glass-strength', '1'),
  )
}

const looks = [
  { name: 'glass on', stored: 'on', scheme: null, prepare: async () => {} },
  { name: 'glass off', stored: 'off', scheme: null, prepare: async () => {} },
  {
    name: 'glass on at full strength',
    stored: 'on',
    scheme: null,
    prepare: fullStrength,
  },
  {
    name: 'glass on without blur',
    stored: 'on',
    scheme: null,
    prepare: withoutBlur,
  },
  {
    name: 'dark, glass on',
    stored: 'on',
    scheme: 'dark',
    prepare: async () => {},
  },
  {
    name: 'dark, glass on at full strength',
    stored: 'on',
    scheme: 'dark',
    prepare: fullStrength,
  },
  {
    name: 'dark, glass off',
    stored: 'off',
    scheme: 'dark',
    prepare: async () => {},
  },
  {
    name: 'dark, glass on without blur',
    stored: 'on',
    scheme: 'dark',
    prepare: withoutBlurDark,
  },
] as const

const screens = [
  { name: 'wide screen', viewport: { width: 1440, height: 900 } },
  { name: 'narrow screen', viewport: { width: 390, height: 800 } },
]

test('the measurement itself knows black on white and grey on grey', () => {
  expect(contrastRatio([0, 0, 0], [255, 255, 255])).toBeCloseTo(21, 5)
  expect(contrastRatio([119, 119, 119], [255, 255, 255])).toBeCloseTo(4.48, 2)
  expect(contrastRatio([128, 128, 128], [128, 128, 128])).toBe(1)
})

for (const screen of screens) {
  for (const look of looks) {
    test.describe(`text and icons are readable: ${screen.name}, ${look.name}`, () => {
      test.use({
        viewport: screen.viewport,
        storedGlass: look.stored,
        storedScheme: look.scheme,
      })
      // Playwright's Firefox and WebKit on Linux say they support backdrop
      // blur but draw none, so the grid shows through the thin glass, which
      // Firefox and Safari themselves blur. The looks "without blur" check
      // what a browser without it gets.
      test.skip(
        ({ browserName }) =>
          browserName !== 'chromium' &&
          look.stored === 'on' &&
          look.prepare !== withoutBlur &&
          look.prepare !== withoutBlurDark,
        "Playwright's Firefox and WebKit draw no backdrop blur",
      )

      test('overview with folders and boards', async ({ page }) => {
        await page.goto('/')
        await expect(boardTile(page, 'Sprint planning')).toBeVisible()
        await look.prepare(page)

        await expectReadable(page)
      })

      test.describe('overview without the server', () => {
        test.use({ server: 'unreachable' })

        test('alert and button', async ({ page }) => {
          await page.goto('/')
          await expect(page.getByRole('alert')).toBeVisible()
          await look.prepare(page)

          await expectReadable(page)
        })
      })

      test.describe('overview without boards', () => {
        test.use({ boards: 'none' })

        test('invitation to create the first board', async ({ page }) => {
          await page.goto('/')
          await expect(
            page.getByRole('heading', { name: 'No boards yet' }),
          ).toBeVisible()
          await look.prepare(page)

          await expectReadable(page)
        })
      })

      test('board menu opened', async ({ page }) => {
        await page.goto('/')
        await look.prepare(page)
        await page
          .getByRole('button', { name: 'Menu of Sprint planning' })
          .click()
        await expect(
          page.getByRole('menuitem', { name: 'Settings' }),
        ).toBeVisible()

        await expectReadable(page)
      })

      test('board settings of the owner, with members and an invite link', async ({
        page,
      }) => {
        await page.goto('/')
        await look.prepare(page)
        await page
          .getByRole('button', { name: 'Menu of Sprint planning' })
          .click()
        await page.getByRole('menuitem', { name: 'Settings' }).click()
        await expect(
          page.getByRole('heading', { name: 'Invite links' }),
        ).toBeVisible()

        await expectReadable(page)
      })

      test('board with elements under the islands, a selection and a flyout', async ({
        page,
        boardServer,
      }) => {
        // Dark and coloured elements right where the islands are: the worst case behind them.
        boardServer.has(
          'b-roadmap',
          shape('dark', {
            x: -900,
            y: -600,
            w: 1800,
            h: 1200,
            color: 'ink',
            fill: true,
            fillOpacity: 100,
          }),
          pen('strokes', {
            points: [-700, -420, 700, -420, 700, 420, -700, 420, -700, -400],
            width: 12,
          }),
          note('n1', { x: -88, y: -88, color: 'purple', text: 'Idea' }),
        )
        await openBoard(page, 'b-roadmap')
        await look.prepare(page)
        await page.getByRole('button', { name: /^Zoom \d+ %/ }).click()
        await clickAt(page, await centreOf(element(page, 'n1')))
        await expect(selectionBar(page)).toBeVisible()

        await expectReadable(page, 8)

        await page.keyboard.press('n')
        await expect(
          page.getByRole('group', { name: 'Colour of the sticky note' }),
        ).toBeVisible()
        await expectReadable(page, 8)
      })

      test('the palette of a shape over the board', async ({
        page,
        boardServer,
      }) => {
        boardServer.has(
          'b-roadmap',
          shape('s1', { x: -88, y: -60, color: 'blue', fill: true }),
          pen('strokes', {
            points: [-700, -420, 700, -420, 700, 420, -700, 420, -700, -400],
            width: 12,
          }),
        )
        await openBoard(page, 'b-roadmap')
        await look.prepare(page)
        await clickAt(page, await centreOf(element(page, 's1')))
        await selectionBar(page).getByRole('button', { name: 'Colour' }).click()
        await expect(
          page.getByRole('dialog', { name: 'Colour of the shape' }),
        ).toBeVisible()

        await expectReadable(page, 4)
      })

      test('the snapping menu and the menu of the selection over the board', async ({
        page,
        boardServer,
      }) => {
        boardServer.has(
          'b-roadmap',
          note('n1', { x: -160, y: -50, text: 'One' }),
          note('n2', { x: -50, y: -20, color: 'pink', text: 'Two' }),
          note('n3', { x: 60, y: -50, color: 'blue', text: 'Three' }),
          pen('strokes', {
            points: [-700, -420, 700, -420, 700, 420, -700, 420, -700, -400],
            width: 12,
          }),
        )
        await openBoard(page, 'b-roadmap')
        await look.prepare(page)
        // On a plain board, the menu also says that the board shows no grid.
        await boardMenu(page).click()
        await page.getByRole('menuitemradio', { name: 'Plain' }).click()
        await page.getByRole('button', { name: 'Snapping' }).click()
        await expect(page.getByText('This board shows no grid.')).toBeVisible()

        await expectReadable(page, 3)

        await page.keyboard.press('Escape')
        await expect(page.getByRole('menu')).toHaveCount(0)
        await page.keyboard.press('ControlOrMeta+a')
        const at = await centreOf(element(page, 'n1'))
        await page.mouse.click(at.x, at.y, { button: 'right' })
        await expect(
          page.getByRole('menuitem', { name: 'Distribute vertically' }),
        ).toBeVisible()

        await expectReadable(page, 12)
      })

      test('menu of a board and the state of the connection', async ({
        page,
        boardServer,
      }) => {
        boardServer.has('b-roadmap', note('n1', { text: 'Idea' }))
        await openBoard(page, 'b-roadmap')
        await look.prepare(page)
        boardServer.offline = true
        await boardServer.cut('b-roadmap')
        await expect(page.getByText('Reconnecting…')).toBeVisible()
        await boardMenu(page).click()
        await expect(
          page.getByRole('menuitem', { name: 'Export as image' }),
        ).toBeVisible()

        await expectReadable(page, 8)
      })

      test('trash with a deleted board', async ({ page }) => {
        await page.goto('/')
        await page
          .getByRole('button', { name: 'Menu of Retrospective' })
          .click()
        await page.getByRole('menuitem', { name: 'Delete' }).click()
        await page.getByRole('button', { name: 'Move to trash' }).click()
        await expect(page.getByRole('dialog')).toHaveCount(0)
        // The mocked backend keeps what the test did while the page is loaded anew.
        await page.goto('/trash')
        await expect(
          page.getByRole('button', { name: 'Restore Retrospective' }),
        ).toBeVisible()
        await look.prepare(page)

        await expectReadable(page)
      })

      test('settings', async ({ page }) => {
        await page.goto('/settings')
        await expect(glassSwitch(page)).toBeVisible()
        await look.prepare(page)

        await expectReadable(page)
      })

      test.describe('before signing in', () => {
        test.use({ account: 'none' })

        test('sign-in page: form on the card, version on the backdrop', async ({
          page,
        }) => {
          await page.goto('/')
          await expect(page.getByText('1.2.3')).toBeVisible()
          await look.prepare(page)

          await expectReadable(page)
        })

        test('registration page with its hints', async ({ page }) => {
          await page.goto('/register')
          await expect(page.getByLabel('Name')).toBeVisible()
          await look.prepare(page)

          await expectReadable(page)
        })
      })

      test('account menu opened', async ({ page }) => {
        await page.goto('/')
        await expect(boardTile(page, 'Sprint planning')).toBeVisible()
        await look.prepare(page)
        if (screen.viewport.width < 768) {
          await page.getByRole('button', { name: 'Open navigation' }).click()
        }
        await page.getByRole('button', { name: /, account$/ }).click()
        await expect(
          page.getByRole('menuitem', { name: 'Sign out' }),
        ).toBeVisible()

        // While the menu is open, it is all there is to read: its entry and the icon.
        await expectReadable(page, 2)
      })

      test.describe('administration', () => {
        test.use({ account: 'administrator' })

        test('accounts with their badges and the menu of one', async ({
          page,
        }) => {
          await mockAdministration(page)
          await page.goto('/admin/accounts')
          await chooseAccountAction(page, 'Grace Hopper', 'Disable account')
          await expect(
            accountRow(page, 'Grace Hopper').getByText('Disabled'),
          ).toBeVisible()
          await look.prepare(page)

          await expectReadable(page)

          await page
            .getByRole('button', { name: 'More actions for Grace Hopper' })
            .click()
          await expect(
            page.getByRole('menuitem', { name: 'Delete account…' }),
          ).toBeVisible()

          await expectReadable(page, 3)
        })

        test('dialog for deleting an account that owns boards', async ({
          page,
        }) => {
          await mockAdministration(page)
          await page.goto('/admin/accounts')
          await look.prepare(page)
          await chooseAccountAction(page, 'Grace Hopper', 'Delete account…')
          await expect(
            page.getByRole('radio', { name: 'Take over the boards' }),
          ).toBeVisible()

          await expectReadable(page)
        })
      })

      test('question before a board is handed over', async ({ page }) => {
        await page.goto('/')
        await look.prepare(page)
        await page
          .getByRole('button', { name: 'Menu of Sprint planning' })
          .click()
        await page.getByRole('menuitem', { name: 'Settings' }).click()
        await page
          .getByRole('button', { name: 'Make Grace Hopper an owner' })
          .click()
        await expect(
          page.getByRole('group', { name: 'Make Grace Hopper an owner?' }),
        ).toBeVisible()

        await expectReadable(page)
      })

      test('page not found: text directly on the backdrop', async ({
        page,
      }) => {
        await page.goto('/no-such-page')
        await expect(
          page.getByRole('heading', { name: 'Page not found' }),
        ).toBeVisible()
        await look.prepare(page)

        await expectReadable(page)
      })

      if (screen.viewport.width < 768) {
        test('navigation opened over the page', async ({ page }) => {
          await page.goto('/')
          await expect(boardTile(page, 'Sprint planning')).toBeVisible()
          await look.prepare(page)
          await page.getByRole('button', { name: 'Open navigation' }).click()
          await expect(page.getByRole('dialog')).toBeVisible()

          await expectReadable(page)
        })
      }
    })
  }
}

test('the note about the system preference is readable', async ({ page }) => {
  await emulateReducedTransparency(page, true)
  await page.goto('/settings')
  await expect(page.getByText(/reduced transparency/i)).toBeVisible()

  await expectReadable(page)
})
