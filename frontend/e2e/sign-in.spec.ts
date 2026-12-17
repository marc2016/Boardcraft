import type { Page } from '@playwright/test'

import {
  colours,
  css,
  expect,
  mainNavigation,
  settled,
  sidebar,
  test,
  expectFocusRing,
} from './fixtures'

const card = (page: Page) => page.locator('[data-slot="card"]')
const logo = (page: Page) => page.locator('[data-slot="logo"]')
const email = (page: Page) => page.getByLabel('Email address')
const password = (page: Page) => page.getByLabel('Password')
const signInButton = (page: Page) =>
  page.getByRole('button', { name: 'Sign in', exact: true })
const accountButton = (page: Page) =>
  page.getByRole('button', { name: 'Ada Lovelace, account' })

test.describe('pages before sign-in', () => {
  test.use({ account: 'none' })

  test('sign-in page: the logo above a floating card in the centre, no sidebar', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(page).toHaveURL('/sign-in')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeVisible()
    await expect(sidebar(page)).toHaveCount(0)
    await expect(mainNavigation(page)).toHaveCount(0)
    await expect(email(page)).toBeVisible()
    await expect(password(page)).toBeVisible()
    await expect(page.getByText('1.2.3')).toBeVisible()

    const viewport = page.viewportSize()!
    const cardBox = (await card(page).boundingBox())!
    const logoBox = (await logo(page).boundingBox())!
    expect(card(page)).toHaveCount(1)
    expect(cardBox.x + cardBox.width / 2).toBeCloseTo(viewport.width / 2, 0)
    expect(logoBox.x + logoBox.width / 2).toBeCloseTo(viewport.width / 2, 0)
    expect(logoBox.y + logoBox.height).toBeLessThanOrEqual(cardBox.y)
    expect(cardBox.y).toBeGreaterThan(0)
    expect(cardBox.y + cardBox.height).toBeLessThan(viewport.height)
    await expect(card(page)).not.toHaveCSS('box-shadow', 'none')
  })

  test('glass look on: the card is translucent like the surfaces of the shell', async ({
    page,
  }) => {
    await page.goto('/sign-in')
    await settled(page)

    await expect(card(page)).toHaveCSS('background-color', colours.glassSurface)
    expect(await css(card(page), 'backdrop-filter')).toContain('blur')
  })

  test.describe('glass look off', () => {
    test.use({ storedGlass: 'off' })

    test('the card is opaque', async ({ page }) => {
      await page.goto('/sign-in')
      await settled(page)

      await expect(card(page)).toHaveCSS('background-color', colours.white)
      expect(await css(card(page), 'backdrop-filter')).toBe('none')
    })
  })

  test('offers registration, and a passkey in a browser that has them', async ({
    page,
  }) => {
    await page.goto('/sign-in')

    // Playwright's WebKit on Linux has no passkeys: there the button is left out.
    const passkeys = await page.evaluate(
      () =>
        typeof window.PublicKeyCredential?.parseRequestOptionsFromJSON ===
        'function',
    )
    await expect(
      page.getByRole('button', { name: 'Sign in with a passkey' }),
    ).toBeVisible({ visible: passkeys })
    await page.getByRole('link', { name: 'Register' }).click()

    await expect(page).toHaveURL('/register')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Register' }),
    ).toBeVisible()
    await expect(sidebar(page)).toHaveCount(0)
    await expect(card(page)).toHaveCount(1)
  })

  test('a page opened without being signed in is shown after signing in', async ({
    page,
  }) => {
    await page.goto('/settings')
    await expect(page).toHaveURL('/sign-in')
    await expect(page.getByRole('heading', { name: 'Settings' })).toHaveCount(0)

    await email(page).fill('ada@example.com')
    await password(page).fill('correct horse battery')
    await signInButton(page).click()

    await expect(page).toHaveURL('/settings')
    await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
    await expect(sidebar(page)).toBeVisible()
    // "Back" does not lead to the sign-in page again.
    await page.goBack()
    await expect(page).not.toHaveURL('/sign-in')
  })

  test('the form can be filled in and sent with the keyboard alone', async ({
    page,
  }) => {
    await page.goto('/sign-in')

    await expect(email(page)).toBeFocused()
    await page.keyboard.type('ada@example.com')
    await page.keyboard.press('Tab')
    await expect(
      page.getByRole('link', { name: 'Forgot password?' }),
    ).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(password(page)).toBeFocused()
    await expectFocusRing(password(page))
    await page.keyboard.type('correct horse battery')
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL('/')
    await expect(sidebar(page)).toBeVisible()
  })

  test('the pages for a forgotten password and for links are reachable', async ({
    page,
  }) => {
    for (const [path, heading] of [
      ['/forgot-password', 'Forgot password'],
      ['/reset-password?token=abc', 'Set a new password'],
    ]) {
      await page.goto(path)
      await expect(
        page.getByRole('heading', { level: 1, name: heading }),
      ).toBeVisible()
      await expect(sidebar(page)).toHaveCount(0)
    }
  })
})

test.describe('signed in', () => {
  for (const path of ['/sign-in', '/register']) {
    test(`${path} shows the start page`, async ({ page }) => {
      await page.goto(path)

      await expect(page).toHaveURL('/')
      await expect(sidebar(page)).toBeVisible()
    })
  }
})

test.describe('account in the sidebar', () => {
  test('shows the initials and the name at the foot of the sidebar', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(accountButton(page)).toBeVisible()
    await expect(accountButton(page)).toContainText('Ada Lovelace')
    const avatar = accountButton(page).locator('[data-slot="avatar"]')
    await expect(avatar).toHaveAttribute('data-initials', 'AL')
    expect(
      await avatar.evaluate(
        (element) => getComputedStyle(element, '::before').content,
      ),
    ).toBe('"AL"')
    const sidebarBox = (await sidebar(page).boundingBox())!
    const accountBox = (await accountButton(page).boundingBox())!
    const navigationBox = (await mainNavigation(page).boundingBox())!
    expect(accountBox.y).toBeGreaterThan(navigationBox.y + navigationBox.height)
    expect(
      sidebarBox.y + sidebarBox.height - (accountBox.y + accountBox.height),
    ).toBeLessThan(24)
  })

  test('the menu is a floating surface and "Sign out" leads to the sign-in page', async ({
    page,
  }) => {
    await page.goto('/settings')

    await accountButton(page).click()
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await settled(page)
    await expect(menu).toHaveCSS('background-color', colours.glassSurface)
    await page.getByRole('menuitem', { name: 'Sign out' }).click()

    await expect(page).toHaveURL('/sign-in')
    await expect(sidebar(page)).toHaveCount(0)
    // A reload still shows the sign-in page: the session is over.
    await page.reload()
    await expect(
      page.getByRole('heading', { level: 1, name: 'Sign in' }),
    ).toBeVisible()
  })

  test('the menu can be opened and used with the keyboard', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(accountButton(page)).toBeVisible()

    await accountButton(page).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('menuitem', { name: 'Sign out' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('menu')).toHaveCount(0)
    await expect(accountButton(page)).toBeFocused()

    await page.keyboard.press('Enter')
    await page.keyboard.press('Enter')

    await expect(page).toHaveURL('/sign-in')
  })

  test.describe('on a narrow screen', () => {
    test.use({ viewport: { width: 390, height: 800 } })

    test('is reached through the opened navigation', async ({ page }) => {
      await page.goto('/')
      await expect(accountButton(page)).toHaveCount(0)

      await page.getByRole('button', { name: 'Open navigation' }).click()
      await accountButton(page).click()
      await page.getByRole('menuitem', { name: 'Sign out' }).click()

      await expect(page).toHaveURL('/sign-in')
    })
  })
})

test.describe('administration entry', () => {
  test('is not listed for a person who is not an administrator', async ({
    page,
  }) => {
    await page.goto('/')

    await expect(mainNavigation(page).getByRole('link')).toHaveText([
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
      'Settings',
    ])
  })

  test.describe('for an administrator', () => {
    test.use({ account: 'administrator' })

    test('is listed and leads to the administration page', async ({ page }) => {
      await page.route('**/api/admin/accounts?*', (route) =>
        route.fulfill({ json: { accounts: [], total: 0, all: 0 } }),
      )
      await page.route('**/api/admin/settings', (route) =>
        route.fulfill({ json: { registrationOpen: true } }),
      )
      await page.goto('/')

      await expect(mainNavigation(page).getByRole('link')).toHaveText([
        'All boards',
        'Recent',
        'Shared with me',
        'Trash',
        'Templates',
        'Settings',
        'Administration',
      ])
      await page.getByRole('link', { name: 'Administration' }).click()

      await expect(page).toHaveURL('/admin')
      await expect(
        page.getByRole('heading', { level: 1, name: 'Administration' }),
      ).toBeVisible()
      await page
        .getByRole('navigation', { name: 'Sections of the administration' })
        .getByRole('link', { name: 'Settings' })
        .click()
      await expect(page).toHaveURL('/admin/settings')
      await expect(
        page.getByRole('switch', { name: 'Open registration' }),
      ).toBeChecked()
    })
  })
})
