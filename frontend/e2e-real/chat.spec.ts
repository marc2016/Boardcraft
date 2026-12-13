import { expect, test, type Page } from '@playwright/test'

/**
 * The chat of a board against the real server (#241): the owner and a guest
 * on a phone write to each other live, and the chat is kept.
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

const panel = (page: Page) => page.getByRole('complementary', { name: 'Chat' })
const chatButton = (page: Page) => page.locator('[data-slot="chat-button"]')
const shot = (page: Page, name: string) =>
  page.screenshot({
    path: process.env.SHOTS ? `${process.env.SHOTS}/${name}.png` : undefined,
  })

test('the owner and a guest chat live, and the chat is kept', async ({
  browser,
}) => {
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
  await admin.request.get('/api/session')
  await call(admin, 'PUT', '/api/admin/settings', { guestLinks: true })

  const owner = await (
    await browser.newContext({ viewport: { width: 1440, height: 900 } })
  ).newPage()
  await owner.goto('/')
  await owner.request.get('/api/session')
  await call(owner, 'POST', '/api/auth/register', {
    name: `Ada ${RUN}`,
    email: `ada-chat-${RUN}@example.com`,
    password: 'correct horse battery staple',
  })
  await owner.request.get('/api/session')
  const board = await call(owner, 'POST', '/api/boards', {
    name: `Chat board ${RUN}`,
  })
  const link = await call(
    owner,
    'POST',
    `/api/boards/${board.id}/guest-links`,
    {
      role: 'viewer',
      lifetime: '1d',
    },
  )
  await owner.goto(`/b/${board.id}`)
  await expect(canvas(owner)).toBeVisible()

  // A guest on a phone, with a link to view only.
  const guest = await (
    await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    })
  ).newPage()
  await guest.goto(new URL(link.url).pathname)
  await guest.getByLabel('Your name').fill('Kim')
  await guest.getByRole('button', { name: 'Join' }).click()
  await expect(canvas(guest)).toBeVisible()

  // The owner writes.
  await chatButton(owner).click()
  await panel(owner)
    .getByLabel('Write a message')
    .fill('Welcome! Questions go here.')
  await panel(owner).getByLabel('Write a message').press('Enter')
  await expect(panel(owner)).toContainText('Welcome! Questions go here.')

  // The guest sees it counted, opens the chat over the board and answers.
  await expect(guest.locator('[data-slot="chat-unread"]')).toHaveText('1')
  await shot(guest, 'guest-badge')
  await chatButton(guest).click()
  await expect(panel(guest)).toContainText(`Ada ${RUN}`)
  await panel(guest)
    .getByLabel('Write a message')
    .fill('Can you zoom in on the left part?')
  await panel(guest).getByRole('button', { name: 'Send' }).click()
  await expect(panel(owner)).toContainText('Kim (Guest)')
  await expect(panel(owner)).toContainText('Can you zoom in on the left part?')
  await shot(owner, 'owner')
  await shot(guest, 'guest')

  // Kept: opened again, the chat is there.
  await owner.reload()
  await expect(canvas(owner)).toBeVisible()
  await chatButton(owner).click()
  await expect(panel(owner)).toContainText('Can you zoom in on the left part?')
  await expect(panel(owner)).toContainText('Welcome! Questions go here.')
})
