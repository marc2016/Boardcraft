import { ada, expect, test } from './fixtures'

/** Answers the session with Ada in German, on an instance that offers the import from Miro. */
async function miroOffered(page: import('@playwright/test').Page) {
  // Hidden for now (#282) unless the device asks for it.
  await page.addInitScript(() =>
    localStorage.setItem('boardcraft.miro.shown', 'on'),
  )
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: { ...ada, admin: false, language: 'de' },
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
        videos: true,
        miroImport: true,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
  await page.route('**/api/miro', (route) =>
    route.fulfill({ json: { enabled: true, oauth: true, connected: false } }),
  )
}

test.describe('import from Miro', () => {
  test('the dialog fits in German, with connecting and the token', async ({
    page,
  }) => {
    await miroOffered(page)
    await page.route('**/api/miro/imports', (route) =>
      route.fulfill({
        status: 201,
        json: {
          id: 'job-1',
          state: 'DONE',
          phase: 'SAVING',
          done: 0,
          total: 0,
          board: 'b-miro',
          name: 'Workshop',
          imported: 42,
          skipped: { document: 2, embed: 1 },
          error: null,
        },
      }),
    )

    await page.goto('/')
    await page.getByRole('button', { name: 'Aus Miro importieren' }).click()
    const dialog = page.getByRole('dialog', {
      name: 'Board aus Miro importieren',
    })
    await expect(
      dialog.getByRole('button', { name: 'Mit Miro verbinden' }),
    ).toBeVisible()
    await dialog
      .getByRole('button', { name: 'Stattdessen einen Miro-Token verwenden' })
      .click()
    await dialog
      .getByLabel('Link des Miro-Boards')
      .fill('https://miro.com/app/board/uXjVWorkshop=/')
    await dialog.getByLabel('Miro-Zugriffstoken').fill('token')
    if (process.env.MIRO_SCREENSHOTS) {
      await page.screenshot({
        path: `${process.env.MIRO_SCREENSHOTS}/dialog-de.png`,
      })
    }
    // Nothing sticks out of the dialog, not even long German words.
    const box = (await dialog.boundingBox())!
    for (const button of await dialog.getByRole('button').all()) {
      const inner = (await button.boundingBox())!
      expect(inner.x + inner.width).toBeLessThanOrEqual(box.x + box.width + 1)
    }

    await dialog.getByRole('button', { name: 'Importieren' }).click()

    await expect(
      dialog.getByText('„Workshop“ wurde mit 42 Elementen importiert.'),
    ).toBeVisible()
    await expect(dialog.getByText('Dokumente: 2')).toBeVisible()
    if (process.env.MIRO_SCREENSHOTS) {
      await page.screenshot({
        path: `${process.env.MIRO_SCREENSHOTS}/done-de.png`,
      })
    }
  })
})
