import {
  colours,
  emulateReducedTransparency,
  expect,
  glassAttribute,
  glassSwitch,
  mainContent,
  mainNavigation,
  storedGlassChoice,
  test,
  expectFocusRing,
  ada,
} from './fixtures'

const card = (page: import('@playwright/test').Page) =>
  page.locator('[data-slot="card"]').first()
const overrideNote = /system asks for reduced transparency/i

test.describe('settings page', () => {
  test('is reached from the "Settings" entry and has an "Appearance" section with the glass control', async ({
    page,
  }) => {
    await page.goto('/')

    await mainNavigation(page).getByRole('link', { name: 'Settings' }).click()

    await expect(page).toHaveURL('/settings')
    const appearance = page.getByRole('region', { name: 'Appearance' })
    await expect(appearance).toBeVisible()
    await expect(
      appearance.getByRole('switch', { name: 'Glass look' }),
    ).toBeVisible()
  })

  test('opens directly at its address and after a reload, inside the shell', async ({
    page,
  }) => {
    await page.goto('/settings')
    await expect(
      mainContent(page).getByRole('heading', { name: 'Settings', level: 1 }),
    ).toBeVisible()
    await expect(mainNavigation(page)).toBeVisible()

    await page.reload()

    await expect(page).toHaveURL('/settings')
    await expect(
      mainContent(page).getByRole('heading', { name: 'Settings', level: 1 }),
    ).toBeVisible()
    await expect(mainNavigation(page)).toBeVisible()
  })

  test('first visit: the glass look is on and the control shows it', async ({
    page,
  }) => {
    await page.goto('/settings')

    await expect(glassSwitch(page)).toBeChecked()
    expect(await glassAttribute(page)).toBe('on')
    expect(await storedGlassChoice(page)).toBeNull()
  })

  test.describe('with the glass look stored as off', () => {
    test.use({ storedGlass: 'off' })

    test('the control shows it as off', async ({ page }) => {
      await page.goto('/settings')

      await expect(glassSwitch(page)).not.toBeChecked()
      expect(await glassAttribute(page)).toBe('off')
    })

    test('switching on makes all surfaces translucent at once, without a reload', async ({
      page,
    }) => {
      await page.goto('/settings')
      let loads = 0
      page.on('load', () => loads++)

      await glassSwitch(page).click()

      await expect(glassSwitch(page)).toBeChecked()
      await expect(card(page)).toHaveCSS(
        'background-color',
        colours.glassSurface,
      )
      await expect(page.getByRole('complementary')).toHaveCSS(
        'background-color',
        colours.glassSurface,
      )
      expect(await storedGlassChoice(page)).toBe('on')
      expect(loads).toBe(0)
    })
  })

  test('switching off makes all surfaces opaque at once, without a reload', async ({
    page,
  }) => {
    await page.goto('/settings')
    let loads = 0
    page.on('load', () => loads++)

    await glassSwitch(page).click()

    await expect(glassSwitch(page)).not.toBeChecked()
    await expect(card(page)).toHaveCSS('background-color', colours.white)
    await expect(page.getByRole('complementary')).toHaveCSS(
      'background-color',
      colours.white,
    )
    expect(await storedGlassChoice(page)).toBe('off')
    expect(loads).toBe(0)
  })

  test('the control has two states, a strength, and can be used with the keyboard', async ({
    page,
  }) => {
    await page.goto('/settings')
    const control = glassSwitch(page)

    await control.focus()
    await expectFocusRing(control)
    await page.keyboard.press('Space')
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await page.keyboard.press('Enter')
    await expect(control).toHaveAttribute('aria-checked', 'true')
    // One switch, and one slider for how strong the glass is.
    const appearance = page.getByRole('region', { name: 'Appearance' })
    await expect(appearance.getByRole('switch')).toHaveCount(1)
    await expect(appearance.getByRole('slider')).toHaveCount(1)
    // The colour scheme is a choice of three, not a level.
    await expect(appearance.getByRole('radio')).toHaveCount(3)
    await expect(appearance.getByRole('combobox')).toHaveCount(0)
  })

  test('clicking the label toggles the control', async ({ page }) => {
    await page.goto('/settings')

    await page.getByText('Glass look', { exact: true }).click()

    await expect(glassSwitch(page)).not.toBeChecked()
  })

  test.describe('while the system asks for reduced transparency', () => {
    test.use({ storedGlass: 'on' })

    test('says that the system preference keeps the glass look off', async ({
      page,
    }) => {
      await emulateReducedTransparency(page, true)
      await page.goto('/settings')

      await expect(page.getByText(overrideNote)).toBeVisible()
      await expect(glassSwitch(page)).not.toBeChecked()
      await expect(glassSwitch(page)).toBeDisabled()
      await expect(glassSwitch(page)).toHaveAccessibleDescription(overrideNote)
      await expect(card(page)).toHaveCSS('background-color', colours.white)
      expect(await storedGlassChoice(page)).toBe('on')
    })
  })
})

test.describe('deleting the own account', () => {
  test('says what happens to the boards, asks for the email address and ends on the sign-in page', async ({
    page,
  }) => {
    let confirmedWith: unknown = null
    await page.route('**/api/account/deletion', (route) =>
      route.fulfill({
        json: { handedOver: 1, deleted: 2, lastAdministrator: false },
      }),
    )
    await page.route('**/api/account/delete', async (route) => {
      confirmedWith = route.request().postDataJSON()
      // From now on the session knows nobody.
      await page.route('**/api/session', (session) =>
        session.fulfill({
          json: {
            account: null,
            registrationOpen: true,
            oidc: null,
            emailDelivery: false,
            videos: true,
          },
        }),
      )
      return route.fulfill({ status: 204 })
    })
    await page.goto('/settings')

    const section = page.getByRole('region', { name: 'Delete account' })
    await section.getByRole('button', { name: 'Delete account…' }).click()
    const dialog = page.getByRole('dialog', { name: 'Delete your account?' })
    await expect(dialog).toContainText(
      '1 board you own with other people goes to one of their members',
    )
    await expect(dialog).toContainText(
      '2 boards that only you use or that are in your trash are deleted for good',
    )
    const confirm = dialog.getByRole('button', { name: 'Delete my account' })
    await expect(confirm).toBeDisabled()
    const field = dialog.getByRole('textbox', { name: /to confirm/ })
    await field.fill('someone@example.com')
    await expect(confirm).toBeDisabled()
    await field.fill(ada.email.toUpperCase())
    await confirm.click()

    await expect(page).toHaveURL(/\/sign-in/)
    await expect(page.getByText('Your account has been deleted.')).toBeVisible()
    expect(confirmedWith).toEqual({ email: ada.email.toUpperCase() })
  })

  test('the last administrator is told why not', async ({ page }) => {
    await page.route('**/api/account/deletion', (route) =>
      route.fulfill({
        json: { handedOver: 0, deleted: 0, lastAdministrator: true },
      }),
    )
    await page.goto('/settings')
    await page
      .getByRole('region', { name: 'Delete account' })
      .getByRole('button', { name: 'Delete account…' })
      .click()
    const dialog = page.getByRole('dialog', { name: 'Delete your account?' })
    await expect(dialog).toContainText('You are the last administrator')
    await expect(
      dialog.getByRole('button', { name: 'Delete my account' }),
    ).toHaveCount(0)
  })
})

test.describe('profile picture', () => {
  test('a chosen picture is cropped to a square, saved and shown instead of the initials', async ({
    page,
    browserName,
  }) => {
    test.skip(
      browserName === 'webkit',
      "Playwright's WebKit does not show a request body sent as a Blob",
    )
    let saved: Buffer | null = null
    await page.route('**/api/account/picture', async (route) => {
      saved = route.request().postDataBuffer()
      await route.fulfill({
        json: { ...ada, picture: '/api/accounts/a-ada/picture?v=1' },
      })
    })
    await page.route('**/api/accounts/a-ada/picture?v=1', (route) =>
      route.fulfill({ body: saved!, contentType: 'image/jpeg' }),
    )
    await page.goto('/settings')
    const profile = page.getByRole('region', { name: 'Profile' })

    const chooser = page.waitForEvent('filechooser')
    await profile.getByRole('button', { name: 'Choose picture' }).click()
    await (await chooser).setFiles('../docs/screenshots/board.png')
    const dialog = page.getByRole('dialog', { name: 'Profile picture' })
    const section = dialog.getByRole('img', { name: 'Section of the picture' })
    await expect(section.locator('img')).toBeVisible()
    await section.focus()
    await page.keyboard.press('+')
    await page.keyboard.press('ArrowLeft')
    await dialog.getByRole('button', { name: 'Save picture' }).click()

    await expect(dialog).toBeHidden()
    expect(saved).not.toBeNull()
    const size = await page.evaluate(
      async (bytes) => {
        const bitmap = await createImageBitmap(
          new Blob([new Uint8Array(bytes)], { type: 'image/jpeg' }),
        )
        return [bitmap.width, bitmap.height]
      },
      [...saved!],
    )
    expect(size).toEqual([512, 512])
    await expect(
      page.locator('[data-slot="avatar"] [data-slot="avatar-picture"]'),
    ).toBeVisible()
    await expect(
      profile.getByRole('button', { name: 'Change picture' }),
    ).toBeFocused()
  })
})
