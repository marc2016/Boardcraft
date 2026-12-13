import { ada, expect, test } from './fixtures'
import { note } from './boardServer'

/** Answers the session with Ada, who chose a language. */
async function adaSpeaks(
  page: import('@playwright/test').Page,
  language: string,
) {
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: { ...ada, admin: false, language },
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
        videos: true,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
}

test.describe('language', () => {
  test('the language kept with the account is shown, and the page says so', async ({
    page,
  }) => {
    await adaSpeaks(page, 'de')

    await page.goto('/settings')

    await expect(
      page.getByRole('heading', { level: 1, name: 'Einstellungen' }),
    ).toBeVisible()
    await expect(
      page
        .getByRole('navigation', { name: 'Hauptnavigation' })
        .getByRole('link', { name: 'Alle Boards' }),
    ).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'de')
  })

  test('the overview, trash and templates speak the chosen language too', async ({
    page,
  }) => {
    await adaSpeaks(page, 'de')

    await page.goto('/')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Alle Boards' }),
    ).toBeVisible()
    await expect(
      page.getByRole('button', { name: 'Neues Board' }),
    ).toBeVisible()

    await page.goto('/trash')
    await expect(
      page.getByRole('heading', { level: 1, name: 'Papierkorb' }),
    ).toBeVisible()

    await page.goto('/templates')
    await expect(
      page.getByRole('searchbox', { name: 'Vorlagen durchsuchen' }),
    ).toBeVisible()
  })

  test.describe('without a choice', () => {
    test.use({ account: 'none', locale: 'fr-FR' })

    test("the browser's language decides", async ({ page }) => {
      await page.goto('/sign-in')

      await expect(
        page.getByRole('heading', { name: 'Se connecter' }),
      ).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', 'fr')
    })
  })

  test.describe('in a language Boardcraft does not have', () => {
    test.use({ account: 'none', locale: 'ja-JP' })

    test('English is shown', async ({ page }) => {
      await page.goto('/sign-in')

      await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    })
  })
})

test.describe('language on a board', () => {
  test('the board screen speaks the chosen language', async ({
    page,
    boardServer,
  }) => {
    boardServer.has('b-sprint', note('n1', { text: 'Hallo' }))
    await adaSpeaks(page, 'de')

    await page.goto('/b/b-sprint')
    const tools = page.getByRole('toolbar', { name: 'Werkzeuge' })
    await expect(
      tools.getByRole('button', { name: 'Haftnotiz', exact: true }),
    ).toBeVisible()
    await expect(
      page.getByRole('toolbar', { name: 'Verlauf und Zoom' }),
    ).toBeVisible()
    await expect(
      page.getByRole('list', { name: 'Personen auf diesem Board' }),
    ).toBeVisible()

    await page.locator('[data-element="n1"]').click()
    const bar = page.getByRole('toolbar', { name: 'Auswahl' })
    await expect(bar.getByRole('button', { name: 'Farbe' })).toBeVisible()
    await expect(
      page.getByText('Haftnotiz in Gelb „Hallo“').first(),
    ).toBeAttached()
  })

  test('the emoji and icon picker names emoji and categories in the chosen language', async ({
    page,
  }) => {
    await adaSpeaks(page, 'de')
    await page.goto('/b/b-sprint')
    await page
      .getByRole('button', { name: 'Emoji und Symbole' })
      .first()
      .click()
    const picker = page.getByRole('group', {
      name: 'Emoji und Symbole',
      exact: true,
    })
    await picker.getByRole('combobox', { name: 'Emoji suchen' }).fill('Rakete')
    await expect(
      picker
        .getByRole('listbox', { name: 'Emoji' })
        .getByRole('option', { name: 'Rakete', exact: true }),
    ).toBeVisible()
    await expect(
      picker.getByRole('combobox', { name: 'Kategorie' }).locator('option', {
        hasText: 'Flaggen',
      }),
    ).toHaveCount(1)

    await picker.getByRole('tab', { name: 'Symbole' }).click()
    await expect(
      picker.getByRole('combobox', { name: 'Kategorie' }).locator('option', {
        hasText: 'Wetter',
      }),
    ).toHaveCount(1)
  })
})
