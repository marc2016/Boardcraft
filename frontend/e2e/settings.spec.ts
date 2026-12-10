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

  test('the control has exactly two states and can be used with the keyboard', async ({
    page,
  }) => {
    await page.goto('/settings')
    const control = glassSwitch(page)

    await control.focus()
    await expect(control).not.toHaveCSS('box-shadow', 'none')
    await page.keyboard.press('Space')
    await expect(control).toHaveAttribute('aria-checked', 'false')
    await page.keyboard.press('Enter')
    await expect(control).toHaveAttribute('aria-checked', 'true')
    // One switch and nothing else to set a level with.
    const appearance = page.getByRole('region', { name: 'Appearance' })
    await expect(appearance.getByRole('switch')).toHaveCount(1)
    await expect(appearance.getByRole('slider')).toHaveCount(0)
    await expect(appearance.getByRole('radio')).toHaveCount(0)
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
