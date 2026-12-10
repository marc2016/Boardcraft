import { expect, mainContent, serverInfo, test } from './fixtures'

test.describe('start page', () => {
  test('shows the product name and the version the server reports', async ({
    page,
  }) => {
    await page.goto('/')

    const main = mainContent(page)
    await expect(
      main.getByRole('heading', { name: 'Boardcraft' }),
    ).toBeVisible()
    await expect(main.getByText('Connected')).toBeVisible()
    await expect(main.getByText(serverInfo.version)).toBeVisible()
    await expect(main.getByText(serverInfo.commit.slice(0, 7))).toBeVisible()
  })

  test.describe('when the server is not reachable', () => {
    test.use({ server: 'unreachable' })

    test('still renders, says so and offers to try again', async ({ page }) => {
      await page.goto('/')

      await expect(page.getByRole('alert')).toHaveText('Server not reachable')
      await expect(
        mainContent(page).getByRole('heading', { name: 'Boardcraft' }),
      ).toBeVisible()

      await page.unroute('**/api/info')
      await page.route('**/api/info', (route) =>
        route.fulfill({ json: serverInfo }),
      )
      await page.getByRole('button', { name: 'Try again' }).click()

      await expect(page.getByText(serverInfo.version)).toBeVisible()
      await expect(page.getByRole('alert')).toHaveCount(0)
    })
  })
})
