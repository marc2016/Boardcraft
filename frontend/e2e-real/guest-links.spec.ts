import { expect, test, type Page } from '@playwright/test'

/**
 * Guest links against the real server (#13): an owner lets somebody without an
 * account onto a board, both edit it live, and revoking the link ends it.
 */

const RUN = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`

async function csrf(page: Page) {
  const cookies = await page.context().cookies()
  return cookies.find((cookie) => cookie.name === 'XSRF-TOKEN')?.value ?? ''
}

async function call(
  page: Page,
  method: 'POST' | 'PUT' | 'DELETE',
  path: string,
  data?: object,
) {
  const answer = await page.request.fetch(path, {
    method,
    headers: { 'X-XSRF-TOKEN': await csrf(page) },
    data,
  })
  expect(answer.ok(), await answer.text()).toBe(true)
  return answer.status() === 204 ? null : answer.json()
}

const canvas = (page: Page) => page.getByRole('application', { name: 'Board' })
const notes = (page: Page) => page.locator('[data-element][data-type="note"]')

test('a guest without an account joins through a link, edits live and is taken off when it is revoked', async ({
  browser,
}) => {
  // An administrator switches guest links on: the account the smoke test made first, or the first
  // account of a fresh instance, which administers it.
  const admin = await (await browser.newContext()).newPage()
  await admin.goto('/')
  await admin.request.get('/api/session')
  const credentials = {
    email: process.env.BOARDCRAFT_REAL_ADMIN_EMAIL ?? 'smoke@example.com',
    password:
      process.env.BOARDCRAFT_REAL_ADMIN_PASSWORD ?? 'correct horse battery',
  }
  const signIn = await admin.request.post('/api/auth/sign-in', {
    headers: { 'X-XSRF-TOKEN': await csrf(admin) },
    data: credentials,
  })
  if (!signIn.ok()) {
    await call(admin, 'POST', '/api/auth/register', {
      ...credentials,
      name: 'Smoke Test',
    })
  }
  // Signing in renews the CSRF token; the next answer carries the new one.
  await admin.request.get('/api/session')
  await call(admin, 'PUT', '/api/admin/settings', { guestLinks: true })

  const owner = await (
    await browser.newContext({ viewport: { width: 1440, height: 900 } })
  ).newPage()
  await owner.goto('/')
  await owner.request.get('/api/session')
  await call(owner, 'POST', '/api/auth/register', {
    name: `Ada ${RUN}`,
    email: `ada-${RUN}@example.com`,
    password: 'correct horse battery staple',
  })
  await owner.request.get('/api/session')
  const board = await call(owner, 'POST', '/api/boards', {
    name: `Guest board ${RUN}`,
  })
  await owner.goto(`/b/${board.id}`)
  await expect(canvas(owner)).toBeVisible()

  // The owner creates the link in the board settings.
  await owner.getByRole('button', { name: 'Share' }).click()
  const dialog = owner.getByRole('dialog', { name: 'Board settings' })
  await dialog
    .getByRole('button', { name: 'Create guest link to edit' })
    .click()
  const url = await dialog.getByLabel('Guest link to edit').inputValue()
  expect(url).toContain('/guest/')
  await owner.keyboard.press('Escape')

  // Somebody without an account, on a phone.
  const guest = await (
    await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    })
  ).newPage()
  await guest.goto(new URL(url).pathname)
  await expect(
    guest.getByText(`You are invited to “Guest board ${RUN}” as a guest.`),
  ).toBeVisible()
  await guest.getByLabel('Your name').fill('Kim')
  await guest.getByRole('button', { name: 'Join' }).click()
  await expect(canvas(guest)).toBeVisible()
  await expect(guest.getByRole('button', { name: 'Share' })).toHaveCount(0)

  // The owner sees the guest, tagged.
  await expect(
    owner.getByRole('list', { name: 'People on this board' }),
  ).toContainText('Kim (Guest)')

  // The owner adds a note; the guest sees it and changes it.
  await owner
    .getByRole('toolbar', { name: 'Tools' })
    .getByRole('button', { name: /^Sticky note/ })
    .click()
  const box = (await canvas(owner).boundingBox())!
  await owner.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await owner.keyboard.type('From Ada')
  await owner.keyboard.press('Escape')
  await expect(notes(guest)).toContainText('From Ada')

  // The guest reacts to the note, and the owner sees it with the guest's name (#308).
  await notes(guest).first().tap()
  await guest
    .getByRole('toolbar', { name: 'Selection' })
    .getByRole('button', { name: 'React' })
    .tap()
  await guest.getByRole('menuitem', { name: 'Thumbs up' }).tap()
  await expect(guest.locator('[data-slot="reaction"]')).toHaveAttribute(
    'aria-label',
    'Thumbs up: 1, You',
  )
  await expect(owner.locator('[data-slot="reaction"]')).toHaveAttribute(
    'aria-label',
    'Thumbs up: 1, Kim',
  )
  await owner.screenshot({
    path: process.env.SHOTS ? `${process.env.SHOTS}/owner.png` : undefined,
  })
  await guest.screenshot({
    path: process.env.SHOTS ? `${process.env.SHOTS}/guest.png` : undefined,
  })

  // Revoking ends the guest's access at once.
  await owner.getByRole('button', { name: 'Share' }).click()
  await owner
    .getByRole('dialog', { name: 'Board settings' })
    .getByRole('button', { name: 'Revoke guest link to edit' })
    .click()
  await expect(
    guest.getByText('Your access to this board has ended.'),
  ).toBeVisible()
  if (process.env.SHOTS) {
    await guest.screenshot({ path: `${process.env.SHOTS}/ended.png` })
  }
})
