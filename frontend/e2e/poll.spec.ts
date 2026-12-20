import { boxOf, element, openBoard, withoutSnapping } from './board'
import { type BoardServer, type StoredElement } from './boardServer'
import { ada, expect, test } from './fixtures'

/** Polls (#386): everybody votes on a question, the result shows live. */

const BOARD = 'b-sprint'

function poll(id: string, data: Record<string, unknown> = {}): StoredElement {
  return {
    id,
    type: 'poll',
    z: 1,
    version: 1,
    data: {
      x: -180,
      y: -150,
      w: 360,
      h: 300,
      question: 'Where do we go for the team day?',
      options: [
        { id: 'lake', text: 'To the lake' },
        { id: 'hills', text: 'Into the hills' },
        { id: 'city', text: 'A city tour' },
      ],
      votes: OTHERS,
      ...data,
    },
  }
}

/** Votes of others, as they would lie on a poll after a while. */
const OTHERS = ['lake', 'lake', 'hills', 'lake', 'city', 'hills'].map(
  (choice, index) => ({ key: String(index).repeat(32), choices: [choice] }),
)

const stored = (boardServer: BoardServer) =>
  boardServer.elements(BOARD).find((one) => one.id === 'p')?.data

async function rowOf(page: import('@playwright/test').Page, option: string) {
  const box = await boxOf(
    page.locator(`[data-poll-option="${option}"] [data-poll-row]`).first(),
  )
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 }
}

test('everybody votes with a tap and sees the result live', async ({
  page,
  boardServer,
}) => {
  await withoutSnapping(page)
  boardServer.has(BOARD, poll('p'))
  await openBoard(page)

  const hills = await rowOf(page, 'hills')
  await page.mouse.click(hills.x, hills.y)
  await expect
    .poll(() => ((stored(boardServer)?.votes ?? []) as unknown[]).length)
    .toBe(OTHERS.length + 1)
  expect(boardServer.hiddenCursors(BOARD)).toBeGreaterThanOrEqual(1)
  await expect(page.locator('[data-poll-option="hills"]')).toHaveAttribute(
    'data-chosen',
    '',
  )
  await expect(page.locator('[data-poll-option="hills"]')).toHaveAttribute(
    'data-count',
    '3',
  )
  await expect(page.locator('[data-poll-status]')).toHaveText('7 votes')
  await page.mouse.move(10, 300)
  await page.screenshot({ path: 'test-results/poll.png' })

  // A tap on another answer moves the vote.
  const lake = await rowOf(page, 'lake')
  await page.mouse.click(lake.x, lake.y)
  await expect(page.locator('[data-poll-option="lake"]')).toHaveAttribute(
    'data-count',
    '4',
  )
  await expect(page.locator('[data-poll-status]')).toHaveText('7 votes')

  // The settings, by the strip: hide the result.
  const box = await boxOf(element(page, 'p'))
  await page.mouse.click(box.x + box.width / 2, box.y + 8)
  await page.getByRole('button', { name: 'Poll settings' }).click()
  await page.getByRole('switch', { name: 'Hide the result' }).click()
  await expect.poll(() => stored(boardServer)?.hidden).toBe(true)
  await expect(page.locator('[data-poll-bar]')).toHaveCount(0)
  await page.screenshot({ path: 'test-results/poll-settings.png' })
})

test('a poll is placed with its tool', async ({ page, boardServer }) => {
  await withoutSnapping(page)
  await openBoard(page)
  await page
    .getByRole('toolbar', { name: 'Tools' })
    .getByRole('button', { name: 'Poll' })
    .click()
  await page.mouse.click(600, 400)
  await expect
    .poll(
      () =>
        boardServer.elements(BOARD).find((one) => one.type === 'poll')?.data
          ?.question,
    )
    .toBe('Question?')
  await expect(page.locator('[data-type="poll"]')).toHaveCount(1)
})

test('a poll in German', async ({ page, boardServer }) => {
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
  boardServer.has(
    BOARD,
    poll('p', {
      question: 'Wohin geht es beim Teamtag?',
      options: [
        { id: 'lake', text: 'An den See' },
        { id: 'hills', text: 'In die Berge' },
        { id: 'city', text: 'Stadtführung' },
      ],
      named: true,
      multi: true,
      votes: OTHERS.map((vote, index) => ({
        ...vote,
        name: [
          'Ada Lovelace',
          'Bob Brown',
          'Cleo Park',
          'Dan Lee',
          'Eva Roth',
          'Finn Maas',
        ][index],
      })),
    }),
  )
  await openBoard(page)
  await expect(page.locator('[data-poll-status]')).toHaveText('6 Stimmen')
  await page.mouse.move(10, 300)
  await page.screenshot({ path: 'test-results/poll-de.png' })
  const box = await boxOf(element(page, 'p'))
  await page.mouse.click(box.x + box.width / 2, box.y + 8)
  await page.getByRole('button', { name: 'Umfrage-Einstellungen' }).click()
  await expect(
    page.getByRole('switch', { name: 'Mehrere Antworten pro Person' }),
  ).toBeChecked()
  await page.waitForTimeout(500)
  await page.screenshot({ path: 'test-results/poll-settings-de.png' })
})
