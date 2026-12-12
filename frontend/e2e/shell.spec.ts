import {
  colours,
  css,
  expect,
  expectFocusRing,
  mainContent,
  mainNavigation,
  settled,
  sidebar,
  test,
} from './fixtures'

test.describe('every page is shown inside the shell', () => {
  test('board overview beside the sidebar', async ({ page }) => {
    await page.goto('/')

    const aside = await sidebar(page).boundingBox()
    const main = await mainContent(page).boundingBox()
    expect(aside!.x).toBeLessThan(main!.x)
    expect(aside!.x + aside!.width).toBeLessThanOrEqual(main!.x)
    await expect(
      mainContent(page).getByRole('heading', { name: 'All boards' }),
    ).toBeVisible()
  })

  test('moving between pages replaces only the content, without a page load', async ({
    page,
  }) => {
    await page.goto('/')
    const sidebarElement = await sidebar(page).elementHandle()
    await page.evaluate(() => {
      ;(window as unknown as { stillTheSamePage: boolean }).stillTheSamePage =
        true
    })

    await mainNavigation(page).getByRole('link', { name: 'Settings' }).click()

    await expect(page).toHaveURL('/settings')
    await expect(
      mainContent(page).getByRole('heading', { name: 'Settings', level: 1 }),
    ).toBeVisible()
    await expect(
      mainContent(page).getByRole('heading', { name: 'All boards' }),
    ).toHaveCount(0)
    expect(await sidebarElement!.evaluate((el) => el.isConnected)).toBe(true)
    expect(
      await page.evaluate(
        () =>
          (window as unknown as { stillTheSamePage?: boolean })
            .stillTheSamePage,
      ),
    ).toBe(true)
  })

  test('unknown address: "Page not found" inside the shell with a way back', async ({
    page,
  }) => {
    await page.goto('/nowhere/at-all')

    await expect(mainNavigation(page)).toBeVisible()
    await expect(
      mainContent(page).getByRole('heading', { name: 'Page not found' }),
    ).toBeVisible()

    await mainContent(page)
      .getByRole('link', { name: 'Back to all boards' })
      .click()

    await expect(page).toHaveURL('/')
    await expect(
      mainContent(page).getByRole('heading', { name: 'All boards' }),
    ).toBeVisible()
  })
})

test.describe('logo in the sidebar', () => {
  test('mark and name at the top of the sidebar', async ({ page }) => {
    await page.goto('/settings')

    const logo = sidebar(page).getByRole('link', { name: 'Boardcraft' })
    await expect(logo).toBeVisible()
    await expect(logo.getByText('Boardcraft')).toBeVisible()
    const mark = logo.locator('svg[data-slot="logo-mark"]')
    await expect(mark).toBeVisible()
    await expect(mark.locator('path')).toHaveCount(2)
    expect(await css(mark, 'color')).toBe(colours.primary)

    const logoBox = await logo.boundingBox()
    const navigationBox = await mainNavigation(page).boundingBox()
    expect(logoBox!.y + logoBox!.height).toBeLessThanOrEqual(navigationBox!.y)
  })

  test('activating the logo leads to the board overview', async ({ page }) => {
    await page.goto('/settings')

    await sidebar(page).getByRole('link', { name: 'Boardcraft' }).click()

    await expect(page).toHaveURL('/')
    await expect(
      mainContent(page).getByRole('heading', { name: 'All boards' }),
    ).toBeVisible()
  })
})

test.describe('navigation entries', () => {
  test('lists the board views and "Settings", each with an icon and a label', async ({
    page,
  }) => {
    await page.goto('/')

    const entries = mainNavigation(page).getByRole('link')
    await expect(entries).toHaveText([
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
      'Settings',
    ])
    for (const entry of await entries.all()) {
      await expect(entry.locator('svg[data-slot="icon"]')).toBeVisible()
    }
  })

  test('marks the current entry, visibly and for assistive technology', async ({
    page,
  }) => {
    await page.goto('/settings')
    const home = mainNavigation(page).getByRole('link', { name: 'All boards' })
    const settings = mainNavigation(page).getByRole('link', {
      name: 'Settings',
    })

    await expect(settings).toHaveAttribute('aria-current', 'page')
    await expect(settings).toHaveCSS('background-color', colours.primary)
    await expect(settings).toHaveCSS('color', colours.white)
    await expect(home).not.toHaveAttribute('aria-current')
    await expect(home).not.toHaveCSS('background-color', colours.primary)

    await home.click()

    await expect(home).toHaveAttribute('aria-current', 'page')
    await expect(home).toHaveCSS('background-color', colours.primary)
    await expect(settings).not.toHaveAttribute('aria-current')
  })

  test('the current entry keeps its look under the pointer', async ({
    page,
  }) => {
    await page.goto('/settings')
    const settings = mainNavigation(page).getByRole('link', {
      name: 'Settings',
    })

    await settings.hover()

    await expect(settings).toHaveCSS('background-color', colours.primary)
    await expect(settings).toHaveCSS('color', colours.white)
  })
})

test.describe('shell on a narrow screen', () => {
  test.use({ viewport: { width: 390, height: 800 } })

  const openButton = 'Open navigation'

  test('shows the content first, full width, and a control to open the navigation', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page.getByRole('complementary')).toHaveCount(0)
    await expect(mainNavigation(page)).toHaveCount(0)
    await expect(page.getByRole('button', { name: openButton })).toBeVisible()
    const main = await mainContent(page).boundingBox()
    expect(main!.width).toBeGreaterThanOrEqual(390 - 2 * 16)
    await expect(
      mainContent(page).getByRole('heading', { name: 'All boards' }),
    ).toBeVisible()
  })

  test('opens the sidebar over the content and closes it after a choice', async ({
    page,
  }) => {
    await page.goto('/')

    await page.getByRole('button', { name: openButton }).click()

    const dialog = page.getByRole('dialog', { name: 'Navigation' })
    await expect(dialog).toBeVisible()
    await expect(dialog.getByRole('link', { name: 'Boardcraft' })).toBeVisible()
    await expect(
      dialog.getByRole('navigation', { name: 'Main' }).getByRole('link'),
    ).toHaveText([
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
      'Settings',
    ])
    // It lies over the content instead of pushing it aside.
    await expect
      .poll(async () => (await dialog.boundingBox())!.x)
      .toBeGreaterThanOrEqual(0)
    const dialogBox = await dialog.boundingBox()
    // While the dialog is open the page behind it is hidden from assistive
    // technology, so it is found by its element instead of its role.
    const main = await page.locator('main').boundingBox()
    expect(dialogBox!.x + dialogBox!.width).toBeGreaterThan(main!.x)
    expect(main!.width).toBeGreaterThanOrEqual(390 - 2 * 16)

    await dialog.getByRole('link', { name: 'Settings' }).click()

    await expect(dialog).toHaveCount(0)
    await expect(page).toHaveURL('/settings')
    await expect(
      mainContent(page).getByRole('heading', { name: 'Settings', level: 1 }),
    ).toBeVisible()
  })

  for (const [how, dismiss] of [
    ['the Escape key', (page) => page.keyboard.press('Escape')],
    [
      'the close button',
      (page) => page.getByRole('button', { name: 'Close navigation' }).click(),
    ],
    ['a click beside it', (page) => page.mouse.click(360, 400)],
  ] as const satisfies readonly (readonly [
    string,
    (page: import('@playwright/test').Page) => Promise<void>,
  ])[]) {
    test(`dismissing with ${how} closes it and leaves the page as it was`, async ({
      page,
    }) => {
      await page.goto('/settings')
      await page.getByRole('button', { name: openButton }).click()
      const dialog = page.getByRole('dialog', { name: 'Navigation' })
      await expect(dialog).toBeVisible()
      // Still sliding in, the panel could lie under a click meant for beside it.
      await settled(page)

      await dismiss(page)

      await expect(dialog).toHaveCount(0)
      await expect(page).toHaveURL('/settings')
      await expect(
        mainContent(page).getByRole('heading', { name: 'Settings', level: 1 }),
      ).toBeVisible()
    })
  }

  test('the sidebar returns beside the content when the screen becomes wide', async ({
    page,
  }) => {
    await page.goto('/')
    await page.getByRole('button', { name: openButton }).click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.setViewportSize({ width: 1200, height: 800 })

    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(sidebar(page).getByRole('navigation')).toBeVisible()
    await expect(page.getByRole('button', { name: openButton })).toHaveCount(0)
  })
})

test.describe('shell is usable with a keyboard', () => {
  test.use({ server: 'unreachable' })

  test('Tab reaches the logo, each entry and the page controls, with a visible focus mark', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible()

    const expected = [
      page.getByRole('link', { name: 'Boardcraft', exact: true }),
      page.getByRole('link', { name: 'All boards' }),
      page.getByRole('link', { name: 'Recent' }),
      page.getByRole('link', { name: 'Shared with me' }),
      page.getByRole('link', { name: 'Trash' }),
      page.getByRole('link', { name: 'Templates' }),
      page.getByRole('link', { name: 'Settings' }),
      page.getByRole('button', { name: 'Ada Lovelace, account' }),
      page.getByRole('searchbox', { name: 'Search boards' }),
      page.getByRole('button', { name: 'Import board' }),
      page.getByRole('button', { name: 'New folder' }),
      page.getByRole('button', { name: 'New board' }),
      page.getByRole('button', { name: 'Try again' }),
    ]
    for (const target of expected) {
      await page.keyboard.press('Tab')
      await expect(target).toBeFocused()
      await expectFocusRing(target)
    }
  })

  test('Enter on a focused entry shows its page', async ({ page }) => {
    await page.goto('/')
    await mainNavigation(page).getByRole('link', { name: 'Settings' }).focus()

    await page.keyboard.press('Enter')

    await expect(page).toHaveURL('/settings')
    await expect(
      mainContent(page).getByRole('heading', { name: 'Settings', level: 1 }),
    ).toBeVisible()
  })

  test('exposes the sidebar navigation as navigation and the page as main content', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(
      sidebar(page).getByRole('navigation', { name: 'Main' }),
    ).toBeVisible()
    await expect(page.getByRole('main')).toHaveCount(1)
    await expect(
      page.getByRole('main').getByRole('heading', { name: 'All boards' }),
    ).toBeVisible()
  })
})

test.describe('browser tab', () => {
  test('shows the Boardcraft mark as its icon and "Boardcraft" in the title', async ({
    page,
    request,
  }) => {
    await page.goto('/')

    await expect(page).toHaveTitle(/Boardcraft/)
    const href = await page.locator('link[rel="icon"]').getAttribute('href')
    const icon = await request.get(href!)
    expect(icon.status()).toBe(200)
    expect(icon.headers()['content-type']).toContain('image/svg+xml')
    const svg = await icon.text()
    // The same two notes as the logo in the sidebar, in the accent colour.
    const logoPaths = await page
      .locator('svg[data-slot="logo-mark"] path')
      .evaluateAll((paths) => paths.map((path) => path.getAttribute('d')))
    expect(logoPaths).toHaveLength(2)
    for (const path of logoPaths) expect(svg).toContain(path!)
    expect(svg.toLowerCase()).toContain('#2f5bea')
  })
})
