import type { Page, Route } from '@playwright/test'

import { expect, test } from './fixtures'

/** The page behind the QR code of a note inbox, on an emulated phone or tablet. */

async function serveInbox(
  page: Page,
  answer: (route: Route) => Promise<void> = (route) =>
    route.fulfill({ status: 204 }),
) {
  const sent: unknown[] = []
  await page.route('**/api/guest/inboxes/open-token', (route) =>
    route.fulfill({
      json: { board: 'Retro week 50', label: 'What went well?' },
    }),
  )
  await page.route('**/api/guest/inboxes/open-token/notes', async (route) => {
    sent.push(route.request().postDataJSON())
    await answer(route)
  })
  await page.route('**/api/guest/inboxes/gone', (route) =>
    route.fulfill({
      status: 404,
      json: { code: 'closed', message: 'This inbox is closed.' },
    }),
  )
  return sent
}

test.use({ account: 'none' })

test('a guest names themselves once and sends notes', async ({ page }) => {
  const sent = await serveInbox(page)
  await page.goto('/g/open-token')
  await expect(page.getByText('Retro week 50')).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'What went well?' }),
  ).toBeVisible()

  await page.getByLabel(/Your name/).fill('Lena')
  await page.getByRole('button', { name: 'Continue' }).tap()
  await expect(page.getByText('Sending as Lena.')).toBeVisible()

  await page.getByRole('button', { name: 'Pink' }).tap()
  const note = page.getByLabel('Your note')
  await note.fill('More breaks')
  await expect(page.getByText('11/500')).toBeVisible()
  await page.getByRole('button', { name: 'Send' }).tap()

  await expect(page.getByText('1 note sent')).toBeVisible()
  await expect(note).toHaveValue('')
  expect(sent).toEqual([
    expect.objectContaining({
      text: 'More breaks',
      color: 'pink',
      name: 'Lena',
    }),
  ])
  // An empty note is not sent.
  await expect(page.getByRole('button', { name: 'Send' })).toBeDisabled()

  // The name is remembered on the device.
  await page.reload()
  await expect(page.getByText('Sending as Lena.')).toBeVisible()
  const width = await page.evaluate(() => document.documentElement.scrollWidth)
  expect(width).toBeLessThanOrEqual(page.viewportSize()!.width)
})

test('a note that is refused stays on the phone', async ({ page }) => {
  let answer = 'too_fast'
  await serveInbox(page, (route) =>
    route.fulfill(
      answer === 'too_fast'
        ? {
            status: 429,
            json: { code: 'too_fast', message: '', retryAfterSeconds: 12 },
          }
        : { status: 404, json: { code: 'closed', message: '' } },
    ),
  )
  await page.goto('/g/open-token')
  await page.getByRole('button', { name: 'Skip' }).tap()
  await expect(page.getByText('Sending without a name.')).toBeVisible()
  const note = page.getByLabel('Your note')
  await note.fill('Daily too long')

  await page.getByRole('button', { name: 'Send' }).tap()
  await expect(page.getByRole('alert')).toHaveText(
    'Not so fast: wait 12 seconds and send again.',
  )
  await expect(note).toHaveValue('Daily too long')

  answer = 'closed'
  await page.getByRole('button', { name: 'Send' }).tap()
  await expect(page.getByRole('alert')).toContainText('This inbox is closed')
  await expect(note).toHaveValue('Daily too long')
})

test('a closed or unknown link says only that the inbox is closed', async ({
  page,
}) => {
  await serveInbox(page)
  await page.goto('/g/gone')
  await expect(
    page.getByRole('heading', { name: 'This inbox is closed' }),
  ).toBeVisible()
  await expect(page.getByText('Retro week 50')).toHaveCount(0)
})
