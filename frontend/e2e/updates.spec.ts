import type { Page } from '@playwright/test'

import { boxOf, openBoard, tools } from './board'
import { expect, serverInfo, test } from './fixtures'

const OWN = { version: serverInfo.version, commit: serverInfo.commit }
const NEWER = { version: '1.2.4', commit: 'fedcba9876543210' }

const notice = (page: Page) =>
  page.getByText('A new version of Boardcraft is available.')
const reloadButton = (page: Page) =>
  page.getByRole('button', { name: 'Reload now' })

/** Lets the frontend part report the build the test chooses from now on. */
async function deploy(page: Page, build: { version: string; commit: string }) {
  await page.unroute('**/version.json')
  await page.route('**/version.json', (route) =>
    route.fulfill({ json: build, headers: { 'Cache-Control': 'no-cache' } }),
  )
}

/** The person switches to another tab and back. */
async function leaveAndComeBack(page: Page) {
  await page.evaluate(() => {
    for (const state of ['hidden', 'visible']) {
      Object.defineProperty(document, 'visibilityState', {
        value: state,
        configurable: true,
      })
      document.dispatchEvent(new Event('visibilitychange'))
    }
  })
}

test.describe('when a new version is deployed', () => {
  test('the notice appears when the tab comes back, and the button reloads the page', async ({
    page,
  }) => {
    await page.clock.install()
    await deploy(page, OWN)
    await page.goto('/settings')
    await expect(page.getByRole('heading', { name: 'About' })).toBeVisible()
    await expect(notice(page)).toHaveCount(0)

    await deploy(page, NEWER)
    // Right after the check at start, coming back does not ask again.
    await page.clock.fastForward('01:01')
    await leaveAndComeBack(page)
    await expect(notice(page)).toBeVisible()

    // The notice takes room at the top instead of covering the sidebar.
    const bar = await boxOf(page.locator('[data-slot="update-notice"]'))
    const sidebar = await boxOf(page.locator('aside').first())
    expect(sidebar.y).toBeGreaterThanOrEqual(bar.y + bar.height)

    const reloaded = page.waitForEvent('load')
    await reloadButton(page).click()
    await reloaded
    await expect(page).toHaveURL('/settings')
  })

  test('the periodic check finds it while the tab stays open', async ({
    page,
  }) => {
    await page.clock.install()
    await deploy(page, OWN)
    await page.goto('/')
    await expect(notice(page)).toHaveCount(0)

    await deploy(page, NEWER)
    await page.clock.fastForward('10:00')
    await expect(notice(page)).toBeVisible()
  })

  test('on a board the notice covers no toolbar, even one at the top edge', async ({
    page,
  }) => {
    await page.addInitScript(() =>
      localStorage.setItem('boardcraft.board.toolbar-edge', 'top'),
    )
    await deploy(page, NEWER)
    await openBoard(page)
    await expect(notice(page)).toBeVisible()

    const bar = await boxOf(page.locator('[data-slot="update-notice"]'))
    const toolbar = await boxOf(tools(page))
    expect(toolbar.y).toBeGreaterThanOrEqual(bar.y + bar.height)
  })

  test('a closed notice stays closed for the same version', async ({
    page,
  }) => {
    await page.clock.install()
    await deploy(page, NEWER)
    await page.goto('/')
    await page.getByRole('button', { name: 'Close the update notice' }).click()
    await expect(notice(page)).toHaveCount(0)

    await page.clock.fastForward('10:00')
    await expect(notice(page)).toHaveCount(0)
  })
})
