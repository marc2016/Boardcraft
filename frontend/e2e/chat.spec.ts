import type { Page } from '@playwright/test'

import { openBoard } from './board'
import { ada, expect, grace, mockBackend, test as base } from './fixtures'

/** The chat of a board (#241). */

const BOARD = 'b-roadmap'

/** A second browser on the same boards, in which Grace, the owner of the board, is signed in. */
const test = base.extend<{ other: Page }>({
  other: async ({ browser, baseURL, boardServer }, provide) => {
    const context = await browser.newContext({
      baseURL,
      viewport: { width: 1440, height: 900 },
    })
    const other = await context.newPage()
    await mockBackend(other, {
      boardServer,
      as: { ...grace, email: 'grace@example.com' },
    })
    await provide(other)
    await context.close()
  },
})

const panel = (page: Page) => page.getByRole('complementary', { name: 'Chat' })
const field = (page: Page) => panel(page).getByLabel('Write a message')
const chatButton = (page: Page) => page.locator('[data-slot="chat-button"]')
const messages = (page: Page) => panel(page).locator('[data-chat-message]')

test('people chat live, see what is new and delete their messages', async ({
  page,
  other,
  boardServer,
}) => {
  await openBoard(page, BOARD)
  await openBoard(other, BOARD)
  boardServer.setRole(BOARD, grace.id, 'owner')

  // Ada opens the chat: it slides in with the field ready.
  await expect(panel(page)).toHaveCount(0)
  await chatButton(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(
    panel(page).getByText('No messages yet. Say hello!'),
  ).toBeVisible()
  await expect(field(page)).toBeFocused()
  await field(page).fill("Let's vote in five minutes")
  await field(page).press('Enter')
  await expect(messages(page)).toHaveCount(1)
  await expect(messages(page)).toContainText('You')
  await expect(field(page)).toHaveValue('')
  expect(boardServer.chat(BOARD).map((message) => message.text)).toEqual([
    "Let's vote in five minutes",
  ])

  // Grace has the chat closed: her button counts the message.
  await expect(
    other.getByRole('button', { name: 'Chat, 1 new message' }),
  ).toBeVisible()
  await expect(other.locator('[data-slot="chat-unread"]')).toHaveText('1')
  await chatButton(other).click()
  await expect(other.locator('[data-slot="chat-unread"]')).toHaveCount(0)
  await expect(messages(other)).toContainText('Ada Lovelace')
  await expect(messages(other)).toContainText("Let's vote in five minutes")

  // Grace answers on two lines, with a link.
  await field(other).fill('Fine.')
  await field(other).press('Shift+Enter')
  await field(other).pressSequentially('See https://example.com/vote')
  await panel(other).getByRole('button', { name: 'Send' }).click()
  await expect(messages(page)).toHaveCount(2)
  await expect(
    panel(page).getByRole('link', { name: 'https://example.com/vote' }),
  ).toHaveAttribute('target', '_blank')

  // Ada cannot delete Grace's message, only her own; Grace owns the board and may delete any.
  await expect(
    panel(page).getByRole('button', { name: 'Delete message by Grace Hopper' }),
  ).toHaveCount(0)
  await panel(other)
    .getByRole('button', { name: 'Delete message by Ada Lovelace' })
    .click()
  await expect(messages(page)).toHaveCount(1)
  await expect(messages(page)).toContainText('Fine.')

  // Escape closes the chat and gives the focus back to its button.
  await field(page).press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(chatButton(page)).toBeFocused()
})

test('the chat is there after a reload', async ({ page }) => {
  await openBoard(page, BOARD)
  await chatButton(page).click()
  await field(page).fill('Remember me')
  await field(page).press('Enter')
  await expect(messages(page)).toHaveCount(1)

  await page.reload()
  await expect(panel(page)).toHaveCount(0)
  await chatButton(page).click()
  await expect(messages(page)).toContainText('Remember me')
  await expect(chatButton(page)).toHaveAttribute('aria-pressed', 'true')
})

test('messages written while away are counted when the board opens again', async ({
  page,
  boardServer,
}) => {
  await page.addInitScript((board) => {
    localStorage.setItem(`boardcraft.board.chat.${board}`, '1000')
  }, BOARD)
  const writer = grace.id
  boardServer.hasChat(
    BOARD,
    { id: 'm1', writer, name: 'Grace Hopper', text: 'Old', at: 500 },
    { id: 'm2', writer, name: 'Grace Hopper', text: 'New', at: 2000 },
    { id: 'm3', writer, name: 'Grace Hopper', text: 'Newer', at: 3000 },
  )
  await openBoard(page, BOARD)
  await expect(page.locator('[data-slot="chat-unread"]')).toHaveText('2')
  await chatButton(page).click()
  await expect(messages(page)).toHaveCount(3)
  // One writer within a few minutes: one name above all three.
  await expect(
    panel(page).getByText('Grace Hopper', { exact: true }),
  ).toHaveCount(1)
})

test('older messages load when scrolling up', async ({ page, boardServer }) => {
  const writer = grace.id
  boardServer.hasChat(
    BOARD,
    ...Array.from({ length: 120 }, (_, index) => ({
      id: `m${String(index).padStart(3, '0')}`,
      writer,
      name: 'Grace Hopper',
      text: `Message ${index}`,
      at: 1000 + index * 1000,
    })),
  )
  await openBoard(page, BOARD)
  await chatButton(page).click()
  await expect(messages(page)).toHaveCount(50)
  await expect(messages(page).last()).toContainText('Message 119')
  const log = panel(page).getByRole('log')
  await log.evaluate((element) => (element.scrollTop = 0))
  await expect(messages(page)).toHaveCount(100)
  await expect(
    panel(page).locator('[data-chat-message="m070"]'),
  ).toBeInViewport()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the chat covers the board', async ({ page }) => {
    await openBoard(page, BOARD)
    await chatButton(page).click()
    const box = await panel(page).boundingBox()
    expect(box).toEqual({ x: 0, y: 0, width: 390, height: 844 })
    await panel(page).getByRole('button', { name: 'Close chat' }).click()
    await expect(panel(page)).toBeHidden()
  })
})

test('the chat speaks German', async ({ page }) => {
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: { ...ada, admin: false, language: 'de' },
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
        videos: true,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
  await openBoard(page, BOARD)
  await page.locator('[data-slot="chat-button"]').click()
  const chat = page.getByRole('complementary', { name: 'Chat' })
  await expect(chat.getByPlaceholder('Nachricht schreiben…')).toBeFocused()
  await expect(
    chat.getByText('Noch keine Nachrichten. Sag Hallo!'),
  ).toBeVisible()
  await chat.getByPlaceholder('Nachricht schreiben…').fill('Hallo zusammen')
  await chat.getByRole('button', { name: 'Senden' }).click()
  await expect(chat.locator('[data-chat-message]')).toContainText('Du')
  // Nothing in the panel is wider than the panel.
  expect(
    await chat.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true)
  await page.screenshot({
    path: process.env.SHOTS ? `${process.env.SHOTS}/de.png` : undefined,
  })
})
