import { expect, test, type Browser, type Page } from '@playwright/test'

/**
 * The web app against the real server: an account, a board, a sticky note
 * that is stored and seen live by a second person. Nothing is mocked.
 */

/** A name that no other run has used, so that the tests can run again on the same database. */
const RUN = `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`

/** Registers an account through the API of the page, which signs the browser in. */
async function register(page: Page, who: string) {
  await page.goto('/')
  const session = await page.request.get('/api/session')
  expect(session.ok()).toBe(true)
  const cookies = await page.context().cookies()
  const token = cookies.find((cookie) => cookie.name === 'XSRF-TOKEN')?.value
  expect(token, 'the server hands out a CSRF token').toBeTruthy()
  const answer = await page.request.post('/api/auth/register', {
    headers: { 'X-XSRF-TOKEN': token! },
    data: {
      name: `${who} ${RUN}`,
      email: `${who.toLowerCase()}-${RUN}@example.com`,
      password: 'correct horse battery staple',
    },
  })
  expect(answer.status(), await answer.text()).toBe(201)
  await page.goto('/')
}

async function signedIn(browser: Browser, who: string) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  })
  const page = await context.newPage()
  await register(page, who)
  return page
}

const canvas = (page: Page) => page.getByRole('application', { name: 'Board' })
const notes = (page: Page) => page.locator('[data-element][data-type="note"]')

test('a board is created, a note is stored, and a second person sees it live', async ({
  browser,
}) => {
  const ada = await signedIn(browser, 'Ada')

  // A board from the overview.
  await ada.getByRole('button', { name: 'New board' }).click()
  await ada.getByLabel('Name').fill(`Real board ${RUN}`)
  await ada.getByRole('button', { name: 'Create board' }).click()
  await ada
    .getByRole('list', { name: 'Boards' })
    .getByRole('link', { name: new RegExp(`Real board ${RUN}`) })
    .click()
  await expect(canvas(ada)).toBeVisible()
  await expect(ada.getByText('Loading board…')).toHaveCount(0)
  const address = new URL(ada.url()).pathname

  // A sticky note with text.
  await ada
    .getByRole('toolbar', { name: 'Tools' })
    .getByRole('button', { name: /^Sticky note/ })
    .click()
  const box = (await canvas(ada).boundingBox())!
  await ada.mouse.click(box.x + box.width / 2, box.y + box.height / 2)
  await expect(notes(ada)).toHaveCount(1)
  await ada.keyboard.type('Stored for real')
  await ada.keyboard.press('Escape')
  await expect(notes(ada)).toContainText('Stored for real')

  // Kept by the server.
  await expect
    .poll(async () => {
      await ada.reload()
      await expect(canvas(ada)).toBeVisible()
      return notes(ada).count()
    })
    .toBe(1)
  await expect(notes(ada)).toContainText('Stored for real')

  // An invite link brings in a second person.
  const boardId = address.split('/').at(-1)!
  const cookies = await ada.context().cookies()
  const token = cookies.find((cookie) => cookie.name === 'XSRF-TOKEN')!.value
  const link = await ada.request.post(`/api/boards/${boardId}/invite-links`, {
    headers: { 'X-XSRF-TOKEN': token },
    data: { role: 'editor' },
  })
  expect(link.ok(), await link.text()).toBe(true)
  const url = new URL((await link.json()).url as string)

  const grace = await signedIn(browser, 'Grace')
  await grace.goto(url.pathname)
  await grace.getByRole('button', { name: /^Join/ }).click()
  await expect(canvas(grace)).toBeVisible()
  await expect(notes(grace)).toContainText('Stored for real')
  await expect(
    grace.getByRole('list', { name: 'People on this board' }),
  ).toContainText(`Ada ${RUN}`)

  // What one person types, the other sees at once.
  await notes(ada).first().dblclick()
  await ada.keyboard.press('ControlOrMeta+a')
  await ada.keyboard.type('Changed live')
  await ada.keyboard.press('Escape')
  await expect(notes(grace)).toContainText('Changed live')

  await ada.context().close()
  await grace.context().close()
})
