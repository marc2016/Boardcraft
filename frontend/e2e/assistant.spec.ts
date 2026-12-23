import type { Page, Route } from '@playwright/test'

import { centreOf, element, elements, history, openBoard } from './board'
import { note, pen } from './boardServer'
import { ada, expect, test } from './fixtures'

/** The AI assistant on a board (#143). The provider is never asked: the server's answers are made up here. */

const BOARD = 'b-roadmap'
const ASSISTANT = `**/api/boards/${BOARD}/assistant`

const panel = (page: Page) =>
  page.getByRole('complementary', { name: 'AI assistant' })
const field = (page: Page) => panel(page).getByLabel('Describe what you want')
const button = (page: Page) => page.locator('[data-slot="assistant-button"]')
const turns = (page: Page) => panel(page).locator('[data-assistant-turn]')

/** What the server sends while a request runs, as one stream of events. */
function stream(...events: [name: string, data: object][]) {
  return {
    contentType: 'text/event-stream',
    body: events
      .map(([name, data]) => `event:${name}\ndata:${JSON.stringify(data)}\n\n`)
      .join(':\n\n'),
  }
}

interface Ask {
  request: string
  text: string
  selection: string[]
  view: { x: number; y: number; w: number; h: number }
  lastChanged?: string[]
  history?: { role: string; text: string }[]
  images?: string[]
  kind?: string
  grants?: string[]
  continues?: boolean
}

/**
 * A board with an assistant. `answer` plays the server for each request;
 * returns the requests that were sent.
 */
async function withAssistant(
  page: Page,
  answer: (route: Route, ask: Ask) => Promise<void> | void,
  availability: object = {},
) {
  const asked: Ask[] = []
  await page.route(ASSISTANT, async (route) => {
    if (route.request().method() === 'GET') {
      return route.fulfill({
        json: {
          available: true,
          write: true,
          setUp: false,
          provider: 'Anthropic',
          address: null,
          ...availability,
        },
      })
    }
    const ask = route.request().postDataJSON() as Ask
    asked.push(ask)
    await answer(route, ask)
  })
  return asked
}

/** Opens the panel and takes note of where the content goes. */
async function openAssistant(page: Page) {
  await openBoard(page, BOARD)
  await button(page).click()
  await expect(panel(page)).toBeVisible()
  await panel(page).getByRole('button', { name: 'Understood' }).click()
}

test('a request changes the board in one step that undo takes back', async ({
  page,
  boardServer,
}) => {
  const asked = await withAssistant(page, (route, ask) => {
    boardServer.assistantChange(BOARD, ask.request, [
      note(`${ask.request}-1`, { x: 0, y: 0, text: 'Went well' }),
      note(`${ask.request}-2`, { x: 200, y: 0, text: 'To improve' }),
    ])
    return route.fulfill(
      stream(
        ['step', { tool: 'read_board', count: 0, kinds: {}, failed: false }],
        [
          'step',
          {
            tool: 'create_elements',
            count: 1,
            kinds: { note: 1 },
            failed: false,
          },
        ],
        [
          'step',
          {
            tool: 'create_elements',
            count: 1,
            kinds: { note: 1 },
            failed: false,
          },
        ],
        ['text', { delta: 'Two columns ' }],
        ['text', { delta: 'are ready.' }],
        ['done', { request: ask.request, stopped: false, usage: {} }],
      ),
    )
  })
  await openBoard(page, BOARD)
  const before = await elements(page).count()

  // The panel says once where the content goes; until then nothing is sent.
  await expect(panel(page)).toHaveCount(0)
  await button(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(
    panel(page).getByText(
      'Your requests, the pictures you attach and the content of this board, with its chat, its comments and the names of the people on it are sent to Anthropic, which answers them.',
    ),
  ).toBeVisible()
  await field(page).fill('Make a retro with two columns')
  await expect(panel(page).getByRole('button', { name: 'Send' })).toBeDisabled()
  await panel(page).getByRole('button', { name: 'Understood' }).click()
  await expect(panel(page).getByText('are sent to Anthropic')).toHaveCount(0)

  await field(page).press('Enter')
  await expect(turns(page)).toHaveCount(2)
  await expect(turns(page).first()).toContainText(
    'Make a retro with two columns',
  )
  await expect(turns(page).last()).toContainText('Looked at the board')
  await expect(turns(page).last()).toContainText('Created 2 elements')
  await expect(turns(page).last()).toContainText('Two columns are ready.')
  await expect(field(page)).toHaveValue('')
  await expect(elements(page)).toHaveCount(before + 2)

  // The request carries its id, what is in sight and nothing of an earlier conversation.
  expect(asked).toHaveLength(1)
  expect(asked[0].request).toMatch(/^[0-9a-f-]{36}$/)
  expect(asked[0].text).toBe('Make a retro with two columns')
  expect(asked[0].view.w).toBeGreaterThan(0)
  expect(asked[0].view.h).toBeGreaterThan(0)
  expect(asked[0].history).toEqual([])
  expect(asked[0].lastChanged).toEqual([])

  // Everything the request made is one step of the history.
  await expect(
    history(page).getByRole('button', { name: 'Undo' }),
  ).toBeEnabled()
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(elements(page)).toHaveCount(before)
  await expect.poll(() => boardServer.elements(BOARD).length).toBe(before)
  await history(page).getByRole('button', { name: 'Redo' }).click()
  await expect(elements(page)).toHaveCount(before + 2)

  // The next request tells what was said and what the one before changed.
  await field(page).fill('Make them blue')
  await panel(page).getByRole('button', { name: 'Send' }).click()
  await expect(turns(page)).toHaveCount(4)
  expect(asked[1].history).toEqual([
    { role: 'user', text: 'Make a retro with two columns' },
    { role: 'assistant', text: 'Two columns are ready.' },
  ])
  expect(asked[1].lastChanged?.sort()).toEqual(
    [`${asked[0].request}-1`, `${asked[0].request}-2`].sort(),
  )

  // The conversation stays in the tab over a reload and goes with "New conversation".
  await page.reload()
  await button(page).click()
  await expect(turns(page)).toHaveCount(4)
  await panel(page).getByRole('button', { name: 'New conversation' }).click()
  await expect(turns(page)).toHaveCount(0)
})

test('a drawing arrives as grouped pen strokes and is told as one step', async ({
  page,
  boardServer,
}) => {
  await withAssistant(page, (route, ask) => {
    // Two strokes of one drawing, as draw_with_pen stores them (#419).
    boardServer.assistantChange(
      BOARD,
      ask.request,
      [
        [0, 400, 30, 380, 60, 400, 90, 420, 120, 400],
        [40, 440, 80, 440],
      ].map((points, at) =>
        pen(`${ask.request}-${at}`, {
          points,
          color: 'orange',
          highlight: false,
          group: `${ask.request}-drawing`,
        }),
      ),
    )
    return route.fulfill(
      stream(
        [
          'step',
          { tool: 'draw_with_pen', count: 2, kinds: { pen: 2 }, failed: false },
        ],
        ['text', { delta: 'Here is your lion.' }],
        ['done', { request: ask.request, stopped: false, usage: {} }],
      ),
    )
  })
  await openAssistant(page)
  const strokes = page.locator('[data-type="pen"]')
  const before = await strokes.count()

  await field(page).fill('Draw a lion')
  await field(page).press('Enter')
  await expect(turns(page).last()).toContainText('Drew 2 strokes with the pen')
  await expect(strokes).toHaveCount(before + 2)

  // One undo takes the whole drawing back.
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(strokes).toHaveCount(before)
})

test('a filled stroke shows its area, and looking and labelling are steps', async ({
  page,
  boardServer,
}) => {
  await withAssistant(page, (route, ask) => {
    // A filled square with its name, as draw_with_pen stores them (#426).
    boardServer.assistantChange(BOARD, ask.request, [
      pen(`${ask.request}-area`, {
        points: [0, 400, 200, 400, 200, 560, 0, 560, 0, 400],
        color: 'grey',
        width: 2,
        highlight: false,
        fill: 'yellow',
        fillOpacity: 40,
        group: `${ask.request}-drawing`,
      }),
    ])
    return route.fulfill(
      stream(
        [
          'step',
          {
            tool: 'draw_with_pen',
            count: 1,
            kinds: { pen: 1, text: 1 },
            failed: false,
          },
        ],
        ['step', { tool: 'look_at_board', count: 0, kinds: {}, failed: false }],
        ['step', { tool: 'label_drawing', count: 2, kinds: {}, failed: false }],
        ['text', { delta: 'Here is the room.' }],
        ['done', { request: ask.request, stopped: false, usage: {} }],
      ),
    )
  })
  await openAssistant(page)
  await field(page).fill('Draw a room')
  await field(page).press('Enter')

  await expect(turns(page).last()).toContainText('Drew 1 stroke with the pen')
  await expect(turns(page).last()).toContainText('Looked at the board')
  await expect(turns(page).last()).toContainText(
    'Added 2 labels to the drawing',
  )
  // The area is filled in the yellow of shapes below the line.
  const stroke = page.locator('[data-type="pen"][data-fill="yellow"]')
  await expect(stroke).toHaveCount(1)
  const area = stroke.locator('path').first()
  await expect(area).toHaveAttribute('fill', '#facc15')
  await expect(area).toHaveAttribute('fill-opacity', '0.4')
  await expect(stroke.locator('path').last()).toHaveAttribute('fill', 'none')
})

test('the assistant asks back with options, and an answer is the next request', async ({
  page,
}) => {
  const asked = await withAssistant(page, (route, ask) => {
    if (ask.text === 'sort my ideas' || ask.text === 'and the other ones?') {
      return route.fulfill(
        stream(
          [
            'question',
            {
              question: 'Which layout?',
              options: [
                { label: 'Grid', description: 'Rows and columns' },
                { label: 'Mind map' },
              ],
              recommended: 1,
              multiple: false,
            },
          ],
          ['done', { request: ask.request, stopped: false }],
        ),
      )
    }
    return route.fulfill(
      stream(
        ['text', { delta: 'Done.' }],
        ['done', { request: ask.request, stopped: false }],
      ),
    )
  })
  await openAssistant(page)
  await field(page).fill('sort my ideas')
  await field(page).press('Enter')

  const card = panel(page).getByRole('group', { name: 'Which layout?' })
  await expect(card).toBeVisible()
  await expect(card.getByRole('button', { name: /Mind map/ })).toContainText(
    'Recommended',
  )
  await expect(card).toContainText('Rows and columns')

  // Tapping an option sends it as the next request, with the question before it.
  await card.getByRole('button', { name: /Mind map/ }).click()
  await expect(panel(page).getByText('Done.')).toBeVisible()
  expect(asked[1].text).toBe('Mind map')
  expect(asked[1].history?.at(-1)?.text).toContain(
    'You asked: Which layout? Options: Grid | Mind map',
  )
  await expect(panel(page).getByText('You answered: Mind map')).toBeVisible()

  // An own answer is typed into the card.
  await field(page).fill('and the other ones?')
  await field(page).press('Enter')
  const again = panel(page).getByRole('group', { name: 'Which layout?' }).last()
  await again.getByLabel('Your own answer').fill('Three columns')
  await again.getByRole('button', { name: 'Send' }).click()
  await expect(
    panel(page).getByText('You answered: Three columns'),
  ).toBeVisible()
  expect(asked[3].text).toBe('Three columns')

  // A question left open is skipped by the next request.
  await field(page).fill('sort my ideas')
  await field(page).press('Enter')
  await expect(
    panel(page).getByRole('group', { name: 'Which layout?' }),
  ).toHaveCount(1)
  await field(page).fill('never mind')
  await field(page).press('Enter')
  await expect(
    panel(page).getByText('Skipped: you asked something else.'),
  ).toBeVisible()
})

test('a larger deletion waits for a yes', async ({ page, boardServer }) => {
  boardServer.has(BOARD, note('old-1'), note('old-2', { x: 300 }))
  const confirmed: unknown[] = []
  await page.route(`${ASSISTANT}/confirm`, (route) => {
    const body = route.request().postDataJSON() as {
      request: string
      ids: string[]
    }
    confirmed.push(body)
    boardServer.assistantChange(BOARD, body.request, [], body.ids)
    return route.fulfill({ json: { deleted: body.ids.length } })
  })
  await withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        [
          'confirm',
          { count: 2, token: 'signed-token', ids: ['old-1', 'old-2'] },
        ],
        ['text', { delta: 'I would delete both old notes.' }],
        ['done', { request: ask.request, stopped: false, usage: {} }],
      ),
    ),
  )
  await openAssistant(page)
  const before = await elements(page).count()
  await field(page).fill('Remove the old notes')
  await field(page).press('Enter')

  await expect(
    panel(page).getByText(
      'The assistant wants to delete 2 elements. Delete them?',
    ),
  ).toBeVisible()
  await expect(elements(page)).toHaveCount(before)
  await panel(page).getByRole('button', { name: 'Delete' }).click()
  await expect(panel(page).getByText('2 elements were deleted.')).toBeVisible()
  await expect(elements(page)).toHaveCount(before - 2)
  expect(confirmed).toEqual([
    {
      request: expect.any(String),
      token: 'signed-token',
      ids: ['old-1', 'old-2'],
    },
  ])

  // The deletion is a step of the history too.
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(elements(page)).toHaveCount(before)
})

test('refusals and failures are said in words', async ({ page }) => {
  let turn = 0
  await withAssistant(page, (route, ask) => {
    turn += 1
    if (turn === 1) {
      return route.fulfill({
        status: 429,
        json: { code: 'limit_reached', message: 'Limit reached.' },
      })
    }
    if (turn === 2) {
      return route.fulfill(
        stream(
          [
            'step',
            { tool: 'update_elements', count: 0, kinds: {}, failed: true },
          ],
          ['error', { code: 'provider_busy' }],
        ),
      )
    }
    return route.fulfill(
      stream(['done', { request: ask.request, stopped: true, usage: {} }]),
    )
  })
  await openAssistant(page)

  await field(page).fill('Tidy up')
  await field(page).press('Enter')
  await expect(
    panel(page).getByText(
      'You have used up your requests to the assistant for today.',
    ),
  ).toBeVisible()

  await field(page).fill('Tidy up again')
  await field(page).press('Enter')
  await expect(panel(page).getByText('A step did not work')).toBeVisible()
  await expect(
    panel(page).getByText(
      'The AI provider is busy or cannot be reached. Try again in a moment.',
    ),
  ).toBeVisible()

  await field(page).fill('And once more')
  await field(page).press('Enter')
  await expect(panel(page).getByText('Stopped.')).toBeVisible()
})

test('a request that runs can be stopped', async ({ page }) => {
  let release: () => void = () => undefined
  await withAssistant(page, async (route) => {
    // The server does not answer until the test lets it.
    await new Promise<void>((resolve) => {
      release = resolve
    })
    await route.abort().catch(() => undefined)
  })
  await openAssistant(page)
  await field(page).fill('Sort everything')
  await field(page).press('Enter')
  await expect(panel(page).getByText('Working…')).toBeVisible()
  await expect(panel(page).getByRole('button', { name: 'Send' })).toHaveCount(0)
  await panel(page).getByRole('button', { name: 'Stop' }).click()
  await expect(panel(page).getByText('Stopped.')).toBeVisible()
  await expect(panel(page).getByRole('button', { name: 'Send' })).toBeVisible()
  release()
})

test('an owner without a key is led to the board settings', async ({
  page,
}) => {
  await withAssistant(page, (route) => route.abort(), {
    available: false,
    setUp: true,
    provider: null,
  })
  await page.route(`${ASSISTANT}/settings`, (route) =>
    route.fulfill({
      json: {
        enabled: true,
        personLimit: 200,
        boardLimit: 1000,
        usedToday: 0,
        key: null,
        canChange: true,
        boardKeys: true,
        encryption: true,
        serverKey: false,
      },
    }),
  )
  await openBoard(page, BOARD)
  await button(page).click()
  await expect(
    panel(page).getByText(
      'The assistant needs an API key. Store one for this board in its settings.',
    ),
  ).toBeVisible()
  await expect(field(page)).toHaveCount(0)
  await panel(page).getByRole('button', { name: 'Open board settings' }).click()
  const settings = page.getByRole('dialog', { name: 'Board settings' })
  await expect(
    settings.getByRole('heading', { name: 'AI assistant' }),
  ).toBeVisible()
})

test('a viewer asks but the panel says that nothing changes', async ({
  page,
}) => {
  await withAssistant(page, (route) => route.abort(), { write: false })
  await openBoard(page, BOARD)
  await button(page).click()
  await expect(
    panel(page).getByText('You can only read here', { exact: false }),
  ).toBeVisible()
})

test('a board without an assistant has no button', async ({ page }) => {
  await withAssistant(page, (route) => route.abort(), {
    available: false,
    setUp: false,
    provider: null,
  })
  await openBoard(page, BOARD)
  await expect(page.locator('[data-slot="chat-button"]')).toBeVisible()
  await expect(button(page)).toHaveCount(0)
})

test('one panel at a time at the right edge', async ({ page }) => {
  await withAssistant(page, (route) => route.abort())
  await openBoard(page, BOARD)
  await button(page).click()
  await expect(panel(page)).toBeVisible()
  await page.locator('[data-slot="chat-button"]').click()
  await expect(page.getByRole('complementary', { name: 'Chat' })).toBeVisible()
  await expect(panel(page)).toBeHidden()
  await button(page).click()
  await expect(panel(page)).toBeVisible()
  await expect(page.getByRole('complementary', { name: 'Chat' })).toBeHidden()
  await field(page).press('Escape')
  await expect(panel(page)).toBeHidden()
  await expect(button(page)).toBeFocused()
})

test.describe('on a phone', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the assistant covers the board', async ({ page }) => {
    await withAssistant(page, (route, ask) =>
      route.fulfill(
        stream(
          ['text', { delta: 'There are no notes yet.' }],
          ['done', { request: ask.request, stopped: false, usage: {} }],
        ),
      ),
    )
    await openAssistant(page)
    expect(await panel(page).boundingBox()).toEqual({
      x: 0,
      y: 0,
      width: 390,
      height: 844,
    })
    await field(page).fill('Summarise the notes')
    await panel(page).getByRole('button', { name: 'Send' }).click()
    await expect(turns(page).last()).toContainText('There are no notes yet.')
    await panel(page).getByRole('button', { name: 'Close assistant' }).click()
    await expect(panel(page)).toBeHidden()
  })
})

test('pictures go with a request and are shown with the turn', async ({
  page,
}) => {
  const asked = await withAssistant(
    page,
    (route, ask) =>
      route.fulfill(
        stream(
          ['text', { delta: 'Six points.' }],
          ['done', { request: ask.request, stopped: false, usage: {} }],
        ),
      ),
    { images: true },
  )
  await openAssistant(page)
  // A picture of 2000 by 1000 pixels, drawn in the page.
  const png = await page.evaluate(async () => {
    const canvas = document.createElement('canvas')
    canvas.width = 2000
    canvas.height = 1000
    const context = canvas.getContext('2d')!
    context.fillStyle = '#c33'
    context.fillRect(0, 0, 2000, 1000)
    const blob = await new Promise<Blob>((done) =>
      canvas.toBlob((made) => done(made!), 'image/png'),
    )
    return [...new Uint8Array(await blob.arrayBuffer())]
  })
  const file = (name: string) => ({
    name,
    mimeType: 'image/png',
    buffer: Buffer.from(png),
  })
  const picker = panel(page).locator('[data-slot="assistant-picker"]')
  await picker.setInputFiles([file('one.png'), file('two.png')])
  const attached = panel(page).locator('[data-slot="assistant-attached"] img')
  await expect(attached).toHaveCount(2)
  await panel(page).getByRole('button', { name: 'Remove picture 2' }).click()
  await expect(attached).toHaveCount(1)
  // Four is the most.
  await picker.setInputFiles([
    file('a.png'),
    file('b.png'),
    file('c.png'),
    file('d.png'),
  ])
  await expect(attached).toHaveCount(4)
  await expect(
    panel(page).getByText('At most four pictures per request.'),
  ).toBeVisible()

  await panel(page).getByRole('textbox').fill('turn this into sticky notes')
  await panel(page).getByRole('button', { name: 'Send' }).click()
  await expect(panel(page).getByText('Six points.')).toBeVisible()
  expect(asked[0].images).toHaveLength(4)
  // Scaled to 1568 pixels on the longest side before it left the browser.
  const size = await page.evaluate(async (data) => {
    const image = new Image()
    image.src = `data:image/jpeg;base64,${data}`
    await image.decode()
    return [image.naturalWidth, image.naturalHeight]
  }, asked[0].images![0])
  expect(size).toEqual([1568, 784])
  await expect(
    panel(page).locator('[data-assistant-turn="user"] img'),
  ).toHaveCount(4)
  await expect(attached).toHaveCount(0)

  // A later request does not send them again, and says that there were some.
  await panel(page).getByRole('textbox').fill('make them blue')
  await panel(page).getByRole('button', { name: 'Send' }).click()
  await expect.poll(() => asked.length).toBe(2)
  expect(asked[1].images).toBeUndefined()
  expect(asked[1].history?.[0].text).toContain('[4 pictures]')
})

test('a model that reads no pictures offers no button for them', async ({
  page,
}) => {
  await withAssistant(page, (route) => route.abort())
  await openAssistant(page)
  await expect(
    panel(page).getByRole('button', { name: 'Attach pictures' }),
  ).toHaveCount(0)
})

test('the assistant speaks German', async ({ page }) => {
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
  await withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        [
          'step',
          { tool: 'create_elements', count: 12, kinds: {}, failed: false },
        ],
        ['confirm', { count: 25, token: 'signed-token', ids: ['a'] }],
        ['text', { delta: 'Die Retro steht.' }],
        ['done', { request: ask.request, stopped: false, usage: {} }],
      ),
    ),
  )
  await openBoard(page, BOARD)
  await button(page).click()
  const assistant = page.getByRole('complementary', { name: 'KI-Assistent' })
  await expect(
    assistant.getByText(
      'Deine Anfragen, angehängte Bilder und der Inhalt dieses Boards samt Chat, Kommentaren und den Namen der Personen darauf werden an Anthropic gesendet und dort beantwortet.',
    ),
  ).toBeVisible()
  await assistant.getByRole('button', { name: 'Verstanden' }).click()
  await assistant
    .getByPlaceholder('Beschreibe, was du auf dem Board möchtest…')
    .fill('Lege eine Retro mit drei Spalten an')
  await assistant.getByRole('button', { name: 'Senden' }).click()
  await expect(assistant.getByText('12 Elemente erstellt')).toBeVisible()
  await expect(
    assistant.getByText('Der Assistent möchte 25 Elemente löschen. Löschen?'),
  ).toBeVisible()
  // Nothing in the panel is wider than the panel.
  expect(
    await assistant.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true)
  await page.screenshot({
    path: process.env.SHOTS
      ? `${process.env.SHOTS}/assistant-de.png`
      : undefined,
  })
})

test('a kept conversation is there again in a new tab and can be cleared', async ({
  page,
}) => {
  // The server's memory of the conversation, shared by both tabs.
  let kept: object[] = []
  const serve = async (tab: Page) => {
    const asked = await withAssistant(
      tab,
      async (route, ask) => {
        kept = [
          ...kept,
          { id: `${ask.request}-ask`, role: 'user', text: ask.text },
          {
            id: ask.request,
            role: 'assistant',
            text: 'Three risks stand out.',
            steps: [],
            state: 'done',
          },
        ]
        await route.fulfill(
          stream(
            ['text', { delta: 'Three risks stand out.' }],
            ['done', { request: ask.request, stopped: false }],
          ),
        )
      },
      { kept: true },
    )
    await tab.route(`${ASSISTANT}/conversation`, (route) => {
      if (route.request().method() === 'DELETE') {
        kept = []
        return route.fulfill({ status: 204 })
      }
      return route.fulfill({ json: { kept: true, turns: kept } })
    })
    return asked
  }
  const asked = await serve(page)
  await openBoard(page, BOARD)
  await button(page).click()
  // The note says how long the conversation is kept and who sees it.
  await expect(panel(page)).toContainText(
    'Your conversation is kept for you for 30 days.',
  )
  await panel(page).getByRole('button', { name: 'Understood' }).click()
  await field(page).fill('what are the risks?')
  await field(page).press('Enter')
  await expect(turns(page)).toHaveCount(2)
  // What was said before is the server's to know.
  expect(asked[0].history).toBeUndefined()
  expect(asked[0].lastChanged).toBeUndefined()

  // A new tab starts without anything of its own and reads the conversation from the server.
  await page.evaluate(() => sessionStorage.clear())
  await openBoard(page, BOARD)
  await button(page).click()
  const other = page
  await expect(turns(other)).toHaveCount(2)
  await expect(turns(other).nth(0)).toContainText('what are the risks?')
  await expect(turns(other).nth(1)).toContainText('Three risks stand out.')

  // Clearing asks once, since what the server keeps is gone for good.
  await panel(other).getByRole('button', { name: 'New conversation' }).click()
  await expect(panel(other)).toContainText('Delete this conversation for good?')
  await expect(turns(other)).toHaveCount(2)
  await panel(other).getByRole('button', { name: 'Delete' }).click()
  await expect(turns(other)).toHaveCount(0)
  expect(kept).toEqual([])
})

test('every turn shows when it was said, days are marked, answers read as Markdown', async ({
  page,
}) => {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000)
  yesterday.setHours(9, 30, 0, 0)
  const kept = [
    {
      id: 'old-ask',
      role: 'user',
      text: 'what is open?',
      at: yesterday.toISOString(),
    },
    {
      id: 'old',
      role: 'assistant',
      text: 'Two things:\n\n- **Budget** review\n- Hiring plan',
      steps: [],
      state: 'done',
      at: new Date(yesterday.getTime() + 60_000).toISOString(),
    },
  ]
  await withAssistant(
    page,
    (route, ask) =>
      route.fulfill(
        stream(
          ['text', { delta: 'Done, *one* note added.' }],
          ['done', { request: ask.request, stopped: false }],
        ),
      ),
    { kept: true },
  )
  await page.route(`${ASSISTANT}/conversation`, (route) =>
    route.fulfill({ json: { kept: true, turns: kept } }),
  )
  await openBoard(page, BOARD)
  await button(page).click()
  await panel(page).getByRole('button', { name: 'Understood' }).click()
  await expect(turns(page)).toHaveCount(2)
  // The kept turns are under "Yesterday", each with its time.
  const days = panel(page).locator('[data-slot="assistant-day"]')
  await expect(days).toHaveText(['Yesterday'])
  await expect(
    turns(page).nth(0).locator('[data-slot="assistant-time"]'),
  ).toHaveAttribute('datetime', yesterday.toISOString())
  // Markdown in an answer shows as a list with bold text.
  await expect(turns(page).nth(1).locator('li')).toHaveCount(2)
  await expect(turns(page).nth(1).locator('strong')).toHaveText('Budget')

  // A new request today starts a new day.
  await field(page).fill('add a note')
  await field(page).press('Enter')
  await expect(turns(page)).toHaveCount(4)
  await expect(days).toHaveText(['Yesterday', 'Today'])
  await expect(turns(page).nth(3).locator('em')).toHaveText('one')
  await expect(
    turns(page).nth(2).locator('[data-slot="assistant-time"]'),
  ).toHaveCount(1)
  await expect(
    turns(page).nth(3).locator('[data-slot="assistant-time"]'),
  ).toHaveCount(1)
})

const FAR = '11111111-1111-4111-8111-111111111111'
const GONE = '22222222-2222-4222-8222-222222222222'

/** An answer about a note far outside the view, and about one that is not on the board. */
function pointing(page: Page) {
  return withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        [
          'text',
          {
            delta: `Still open: [[${FAR}|the pricing page]] and [[${GONE}|the old plan]].`,
          },
        ],
        ['done', { request: ask.request, stopped: false }],
      ),
    ),
  )
}

test('an answer leads to the elements it is about', async ({
  page,
  boardServer,
}) => {
  boardServer.has(
    BOARD,
    note('near'),
    note(FAR, { x: 9000, y: 7000, text: 'Pricing page' }),
  )
  await pointing(page)
  await openAssistant(page)
  await field(page).fill('what is still open?')
  await field(page).press('Enter')

  const answer = turns(page).nth(1)
  await expect(answer).toContainText(
    'Still open: the pricing page and the old plan.',
  )
  // What is not on the board is plain words.
  const pointers = answer.locator('[data-slot="assistant-pointer"]')
  await expect(pointers).toHaveText(['the pricing page'])
  // The board opens with everything in sight, the note far from the middle.
  const width = page.viewportSize()!.width
  expect(
    Math.abs((await centreOf(element(page, FAR))).x - width / 2),
  ).toBeGreaterThan(200)

  await pointers.first().click()

  await expect
    .poll(async () =>
      Math.abs((await centreOf(element(page, FAR))).x - width / 2),
    )
    .toBeLessThan(20)
  await expect(page.locator('[data-highlight-glow]')).toHaveAttribute(
    'data-highlight-ids',
    FAR,
  )
  // Nothing is selected and the panel stays where there is room for it.
  await expect(page.locator('[data-selected]')).toHaveCount(0)
  await expect(panel(page)).toBeVisible()
})

test.describe('on a phone, pointers', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('give way to the board and leave a way back', async ({
    page,
    boardServer,
  }) => {
    boardServer.has(
      BOARD,
      note(FAR, { x: 9000, y: 7000, text: 'Pricing page' }),
    )
    await pointing(page)
    await openAssistant(page)
    await field(page).fill('what is still open?')
    await field(page).press('Enter')
    await turns(page).nth(1).locator('[data-slot="assistant-pointer"]').click()

    await expect(panel(page)).toBeHidden()
    await expect(element(page, FAR)).toBeInViewport()
    const back = page.getByRole('button', {
      name: 'Back to the assistant’s answer',
    })
    await back.click()
    await expect(panel(page)).toBeVisible()
    await expect(turns(page)).toHaveCount(2)
    await expect(page.locator('[data-slot="assistant-waiting"]')).toHaveCount(0)
  })
})

/** A summary with what the panel formats, and what it must show as typed. */
const SUMMARY = [
  '## Results',
  '',
  'The board is about the **roadmap**.',
  '',
  '- Pricing page',
  '- *Onboarding*',
  '- Mobile app',
  '',
  '<img src=x onerror=alert(1)>',
].join('\n')

function summarising(page: Page, availability: object = {}) {
  return withAssistant(
    page,
    (route, ask) =>
      route.fulfill(
        stream(
          ['text', { delta: SUMMARY }],
          ['done', { request: ask.request, stopped: false }],
        ),
      ),
    availability,
  )
}

test('a summary takes one tap, reads well and goes onto the board', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n1', { text: 'Pricing page' }))
  const asked = await summarising(page)
  await openAssistant(page)
  const suggestions = panel(page).getByRole('group', { name: 'Suggestions' })
  // Without votes on the board there is nothing to ask about them.
  await expect(suggestions.getByRole('button')).toHaveText([
    'Summarise the results',
    'What is still open?',
    'Find the themes',
    'Derive next steps',
    'Results document (PDF)',
  ])

  await suggestions
    .getByRole('button', { name: 'Summarise the results' })
    .click()

  // The tap is the person's turn in words; what shapes the answer is the server's.
  await expect(turns(page).nth(0)).toContainText(
    'Summarise the results of this board.',
  )
  expect(asked[0]).toMatchObject({
    text: 'Summarise the results of this board.',
    kind: 'summary',
  })
  const answer = turns(page).nth(1)
  await expect(answer.getByRole('heading', { name: 'Results' })).toBeVisible()
  await expect(answer.getByRole('listitem')).toHaveText([
    'Pricing page',
    'Onboarding',
    'Mobile app',
  ])
  await expect(answer.locator('strong')).toHaveText('roadmap')
  // Nothing of an answer is taken for HTML.
  await expect(answer).toContainText('<img src=x onerror=alert(1)>')
  await expect(answer.locator('img')).toHaveCount(0)

  await expect(elements(page, 'text')).toHaveCount(0)
  await answer.getByRole('button', { name: 'Put on the board' }).click()

  // The model is not asked again: the answer becomes a text of the person's own.
  expect(asked).toHaveLength(1)
  await expect(elements(page, 'text')).toHaveCount(1)
  await expect(elements(page, 'text')).toContainText('• Pricing page')
  await expect(elements(page, 'text')).toContainText('Results')
  await expect(elements(page, 'text')).not.toContainText('**')
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(elements(page, 'text')).toHaveCount(0)
})

test('with a selection the suggestion is about the selection', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n1', { text: 'Pricing page' }))
  const asked = await summarising(page)
  await openAssistant(page)
  await element(page, 'n1').click()

  const suggestions = panel(page).getByRole('group', { name: 'Suggestions' })
  await expect(suggestions.getByRole('button')).toHaveText([
    'Summarise the selection',
    'Find the themes',
  ])
  await suggestions.getByRole('button').first().click()
  await expect(turns(page)).toHaveCount(2)
  expect(asked[0]).toMatchObject({ kind: 'selection', selection: ['n1'] })
})

test('a viewer can copy an answer but not put it on the board', async ({
  page,
}) => {
  await summarising(page, { write: false })
  await openAssistant(page)
  await panel(page).getByRole('button', { name: 'What is still open?' }).click()

  const answer = turns(page).nth(1)
  await expect(answer.getByRole('button', { name: 'Copy' })).toBeVisible()
  await expect(
    answer.getByRole('button', { name: 'Put on the board' }),
  ).toHaveCount(0)
})

test('next steps become a to-do list with a second tap', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n1', { text: 'Pricing page is unclear' }), {
    id: 'm1',
    type: 'mood',
    z: 2,
    version: 1,
    data: { x: 400, y: 0, w: 360, h: 122, votes: [{ key: 'k1', value: 70 }] },
  })
  const asked = await withAssistant(page, (route, ask) => {
    if (ask.kind === 'next_steps_list') {
      boardServer.assistantChange(BOARD, ask.request, [
        {
          id: `${ask.request}-list`,
          type: 'todo',
          z: 5,
          version: 1,
          data: {
            x: 800,
            y: 0,
            w: 280,
            color: 'yellow',
            title: 'Next steps',
            hideDone: false,
            entries: [
              { id: 'e1', text: 'Rewrite the pricing page', done: false },
            ],
          },
        },
      ])
    }
    return route.fulfill(
      stream(
        [
          'text',
          {
            delta:
              ask.kind === 'next_steps'
                ? '1. Rewrite the pricing page'
                : 'The to-do list is on the board.',
          },
        ],
        ['done', { request: ask.request, stopped: false }],
      ),
    )
  })
  await openAssistant(page)
  const suggestions = panel(page).getByRole('group', { name: 'Suggestions' })
  // A slider on a mood meter is a vote.
  await expect(
    suggestions.getByRole('button', { name: 'What do the votes say?' }),
  ).toBeVisible()

  await suggestions.getByRole('button', { name: 'Derive next steps' }).click()
  await expect(turns(page).nth(1)).toContainText('Rewrite the pricing page')
  const followUp = panel(page).locator('[data-slot="assistant-follow-up"]')
  await expect(followUp).toHaveText('Create as to-do list')
  await followUp.click()

  await expect(turns(page)).toHaveCount(4)
  expect(asked.map((ask) => ask.kind)).toEqual([
    'next_steps',
    'next_steps_list',
  ])
  await expect(turns(page).nth(2)).toContainText(
    'Create a to-do list from these next steps.',
  )
  await expect(elements(page, 'todo')).toHaveCount(1)
  // The offer was for the answer it followed; the newest answer has none.
  await expect(followUp).toHaveCount(0)
  await history(page).getByRole('button', { name: 'Undo' }).click()
  await expect(elements(page, 'todo')).toHaveCount(0)
})

test('a viewer gets conclusions but nothing that builds on the board', async ({
  page,
}) => {
  const asked = await withAssistant(
    page,
    (route, ask) =>
      route.fulfill(
        stream(
          ['text', { delta: '- Theme one' }],
          ['done', { request: ask.request, stopped: false }],
        ),
      ),
    { write: false },
  )
  await openAssistant(page)
  await panel(page).getByRole('button', { name: 'Find the themes' }).click()

  await expect(turns(page).nth(1)).toContainText('Theme one')
  expect(asked[0].kind).toBe('themes')
  await expect(
    panel(page).locator('[data-slot="assistant-follow-up"]'),
  ).toHaveCount(0)
})

test('another board is read only after the person allows it', async ({
  page,
}) => {
  const asked = await withAssistant(page, (route, ask) =>
    route.fulfill(
      (ask.grants ?? []).includes('signed-retro')
        ? stream(
            ['text', { delta: 'Two points are still open there.' }],
            ['done', { request: ask.request, stopped: false }],
          )
        : stream(
            [
              'grant',
              {
                board: 'b-retro',
                name: 'Retro week 50',
                mode: 'read',
                token: 'signed-retro',
              },
            ],
            ['done', { request: ask.request, stopped: false }],
          ),
    ),
  )
  await openAssistant(page)
  await field(page).fill('take the open points from the retro')
  await field(page).press('Enter')

  // The question names the board and where its content would go.
  const question = panel(page).locator('[data-slot="assistant-grant"]')
  await expect(question).toContainText(
    'Let the assistant read “Retro week 50”? Its content is sent to Anthropic.',
  )
  expect(asked).toHaveLength(1)
  expect(asked[0].grants).toBeUndefined()

  await question.getByRole('button', { name: 'Allow' }).click()

  // The request goes on by itself, as the same turn of the person.
  await expect(turns(page).last()).toContainText(
    'Two points are still open there.',
  )
  expect(asked[1]).toMatchObject({
    text: 'take the open points from the retro',
    grants: ['signed-retro'],
    continues: true,
  })
  await expect(panel(page).locator('[data-assistant-turn="user"]')).toHaveCount(
    1,
  )
  await expect(question).toHaveCount(0)

  // The board stays allowed for what follows in this conversation.
  await field(page).fill('and the decisions?')
  await field(page).press('Enter')
  await expect(panel(page).locator('[data-assistant-turn="user"]')).toHaveCount(
    2,
  )
  expect(asked[2].grants).toEqual(['signed-retro'])
  expect(asked[2].continues).toBeUndefined()
})

test('a board that is not allowed is left alone', async ({ page }) => {
  const asked = await withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        [
          'grant',
          {
            board: 'b-team',
            name: 'Team B',
            mode: 'write',
            token: 'signed-team',
          },
        ],
        ['done', { request: ask.request, stopped: false }],
      ),
    ),
  )
  await openAssistant(page)
  await field(page).fill('copy this to the board of team B')
  await field(page).press('Enter')
  const question = panel(page).locator('[data-slot="assistant-grant"]')
  await expect(question).toContainText(
    'Let the assistant read “Team B” and add copies to it?',
  )

  await question.getByRole('button', { name: 'Not now' }).click()

  await expect(panel(page)).toContainText('“Team B” was left alone.')
  await expect(question).toHaveCount(0)
  expect(asked).toHaveLength(1)
})

test('a new board made from a selection is offered to open', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n1', { text: 'Pricing page' }))
  const asked = await withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        ['step', { tool: 'create_board', count: 1, kinds: {}, failed: false }],
        [
          'step',
          {
            tool: 'copy_to_board',
            count: 1,
            kinds: { note: 1 },
            failed: false,
          },
        ],
        ['text', { delta: 'The board Launch has a copy of the note.' }],
        [
          'board',
          {
            id: 'b-launch',
            name: 'Launch',
            did: 'copied_to',
            token: 'signed-launch',
          },
        ],
        ['done', { request: ask.request, stopped: false }],
      ),
    ),
  )
  await openAssistant(page)
  await element(page, 'n1').click()
  await field(page).fill("make a new board 'Launch' with this")
  await field(page).press('Enter')

  const answer = turns(page).nth(1)
  await expect(answer).toContainText('Created a board')
  await expect(answer).toContainText('Copied 1 element to another board')
  const link = answer.getByRole('link', { name: 'Open board “Launch”' })
  await expect(link).toHaveAttribute('href', '/b/b-launch')
  await expect(answer).toContainText(
    'Copies on another board are not taken back by undo here.',
  )
  // The original stays, and the new board is allowed for what follows.
  await expect(elements(page, 'note')).toHaveCount(1)
  await field(page).fill('add the other notes too')
  await field(page).press('Enter')
  await expect(turns(page)).toHaveCount(4)
  expect(asked[1].grants).toEqual(['signed-launch'])
})

// ---- Spoken requests (#329) ---------------------------------------------------------------

/**
 * A microphone that hums, in place of a real one: the recording, its decoding
 * and the WAV file are the browser's own. Counts how often it was asked for,
 * and tells when its track was let go.
 */
async function withMicrophone(page: Page, allowed = true) {
  await page.addInitScript((allowed) => {
    const tracks: MediaStreamTrack[] = []
    const state = {
      asked: 0,
      // Read from the tracks themselves: whether they were let go.
      get live() {
        return tracks.filter((track) => track.readyState === 'live').length
      },
    }
    ;(window as unknown as { microphone: typeof state }).microphone = state
    // On the prototype: WebKit does not take it on the object itself.
    MediaDevices.prototype.getUserMedia = () => {
      state.asked++
      if (!allowed) {
        return Promise.reject(new DOMException('Denied', 'NotAllowedError'))
      }
      const context = new AudioContext()
      const hum = context.createOscillator()
      const out = context.createMediaStreamDestination()
      hum.connect(out)
      hum.start()
      tracks.push(...out.stream.getAudioTracks())
      return Promise.resolve(out.stream)
    }
  }, allowed)
}

const microphone = (page: Page) =>
  page.evaluate(() => {
    const { asked, live } = (
      window as unknown as { microphone: { asked: number; live: number } }
    ).microphone
    return { asked, live }
  })
const voice = (page: Page) =>
  panel(page).locator('[data-slot="assistant-voice"]')

/**
 * Recording needs an audio context that runs. Without a sound device, as on
 * the machines that run these tests, Playwright's Firefox never starts one,
 * and its WebKit now and then freezes the page when one starts. So the tests
 * that record run in Chromium; what the other two do with a microphone is
 * tried on real devices (#374).
 */
function needsSound(browserName: string) {
  test.skip(
    browserName !== 'chromium',
    'only Chromium runs an audio context reliably without a sound device',
  )
}

/** Plays the server that writes down a recording; returns what it was sent. */
async function hearing(page: Page, text: string) {
  const heard: { type: string; riff: string; bytes: number; url: string }[] = []
  await page.route(`${ASSISTANT}/transcription*`, async (route) => {
    const body = route.request().postDataBuffer() ?? Buffer.alloc(0)
    heard.push({
      type: route.request().headers()['content-type'] ?? '',
      riff:
        body.subarray(0, 4).toString('latin1') +
        body.subarray(8, 12).toString('latin1'),
      bytes: body.length,
      url: route.request().url(),
    })
    await route.fulfill({ json: { text } })
  })
  return heard
}

test('a spoken request is written into the field and sent by hand', async ({
  page,
  browserName,
}) => {
  needsSound(browserName)
  await withMicrophone(page)
  const asked = await withAssistant(
    page,
    (route) =>
      route.fulfill(stream(['text', { delta: 'Done.' }], ['done', {}])),
    { voice: true },
  )
  const heard = await hearing(page, 'Add a note Welcome')
  await openBoard(page, BOARD)
  await button(page).click()
  // Where recordings go is part of the note that is read first.
  await expect(panel(page)).toContainText(
    'What you speak is sent as a recording',
  )
  await panel(page).getByRole('button', { name: 'Understood' }).click()

  await panel(page).getByRole('button', { name: 'Speak your request' }).click()
  await expect(
    panel(page).locator('[data-slot="assistant-voice-status"]'),
  ).toContainText('Recording 0:0', { timeout: 15_000 })
  await page.waitForTimeout(700)
  await panel(page).getByRole('button', { name: 'Finish recording' }).click()

  await expect(field(page)).toHaveValue('Add a note Welcome')
  expect(asked).toHaveLength(0)
  expect(heard).toHaveLength(1)
  expect(heard[0].type).toBe('audio/wav')
  expect(heard[0].riff).toBe('RIFFWAVE')
  // More than the header, and far less than the two minutes that are allowed.
  expect(heard[0].bytes).toBeGreaterThan(44 + 3200)
  expect(heard[0].bytes).toBeLessThan(400_000)
  expect(heard[0].url).toContain('language=en')
  // The microphone is let go when the recording ends.
  expect(await microphone(page)).toEqual({ asked: 1, live: 0 })

  await panel(page).getByRole('button', { name: 'Send', exact: true }).click()
  await expect(turns(page).last()).toContainText('Done.')
  expect(asked[0].text).toBe('Add a note Welcome')
})

test('with “Send right away” a spoken request goes straight to the assistant', async ({
  page,
  browserName,
}) => {
  needsSound(browserName)
  await withMicrophone(page)
  const asked = await withAssistant(
    page,
    (route) =>
      route.fulfill(stream(['text', { delta: 'Done.' }], ['done', {}])),
    { voice: true },
  )
  await hearing(page, 'Sort the notes')
  await openAssistant(page)

  await voice(page).click()
  await panel(page).getByLabel('Send right away').check()
  await page.waitForTimeout(400)
  await voice(page).click()

  await expect(turns(page).last()).toContainText('Done.')
  expect(asked.map((ask) => ask.text)).toEqual(['Sort the notes'])
  await expect(field(page)).toHaveValue('')
  // Remembered on the device for the next recording.
  expect(
    await page.evaluate(() =>
      localStorage.getItem('boardcraft.assistant.voiceSend'),
    ),
  ).toBe('yes')
})

test('a recording can be discarded, and silence or a refused microphone is said', async ({
  page,
  browserName,
}) => {
  needsSound(browserName)
  await withMicrophone(page)
  await withAssistant(page, (route) => route.fulfill(stream(['done', {}])), {
    voice: true,
  })
  const heard = await hearing(page, '')
  await openAssistant(page)

  await voice(page).click()
  await panel(page).getByRole('button', { name: 'Discard recording' }).click()
  await expect(voice(page)).toHaveAttribute('data-state', 'idle')
  expect(heard).toHaveLength(0)
  await expect.poll(async () => (await microphone(page)).live).toBe(0)

  await voice(page).click()
  await page.waitForTimeout(400)
  await voice(page).click()
  await expect(panel(page)).toContainText('Nothing was understood')
  await expect(field(page)).toHaveValue('')

  // Closing the panel while recording lets the microphone go.
  await voice(page).click()
  await expect(voice(page)).toHaveAttribute('data-state', 'recording', {
    timeout: 15_000,
  })
  await panel(page).getByRole('button', { name: 'Close assistant' }).click()
  await expect.poll(async () => (await microphone(page)).live).toBe(0)
  expect(heard).toHaveLength(1)
})

test('a refused microphone is said, and no microphone is offered without a speech service', async ({
  page,
}) => {
  await withMicrophone(page, false)
  await withAssistant(page, (route) => route.fulfill(stream(['done', {}])), {
    voice: true,
  })
  await openAssistant(page)
  await voice(page).click()
  await expect(panel(page)).toContainText(
    'The browser does not let Boardcraft use the microphone',
  )
  await expect(voice(page)).toHaveAttribute('data-state', 'idle')

  await page.unroute(ASSISTANT)
  await withAssistant(page, (route) => route.fulfill(stream(['done', {}])))
  await page.reload()
  await button(page).click()
  await expect(panel(page)).toContainText('Understood')
  await expect(panel(page)).not.toContainText('What you speak')
  await panel(page).getByRole('button', { name: 'Understood' }).click()
  await expect(voice(page)).toHaveCount(0)
})

test.describe('on a phone, speaking', () => {
  test.use({ viewport: { width: 390, height: 844 } })

  test('the recording row fits in German', async ({ page, browserName }) => {
    needsSound(browserName)
    await page.route('**/api/session', (route) =>
      route.fulfill({
        json: {
          account: { ...ada, admin: false, language: 'de' },
          registrationOpen: true,
          oidc: null,
          emailDelivery: false,
          videos: true,
        },
      }),
    )
    await withMicrophone(page)
    await withAssistant(page, (route) => route.fulfill(stream(['done', {}])), {
      voice: true,
    })
    await openBoard(page, BOARD)
    await page.locator('[data-slot="assistant-button"]').click()
    const german = page.locator('#board-assistant')
    await german.getByRole('button', { name: 'Verstanden' }).click()
    await german.locator('[data-slot="assistant-voice"]').click()
    await expect(
      german.locator('[data-slot="assistant-voice-status"]'),
    ).toContainText('Aufnahme 0:0', { timeout: 15_000 })
    await expect(german.getByLabel('Sofort senden')).toBeVisible()
    // Nothing is pushed out of the panel to the side.
    expect(
      await german.evaluate((node) => node.scrollWidth <= node.clientWidth),
    ).toBe(true)
  })
})

/** The cards of an empty panel (#362). */
const starters = (page: Page) =>
  panel(page).locator('[data-slot="assistant-starters"] [data-starter]')

test('an empty panel offers cards that fit the board', async ({
  page,
  boardServer,
}) => {
  const asked = await withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        ['text', { delta: 'The retrospective is on the board.' }],
        ['done', { request: ask.request, stopped: false }],
      ),
    ),
  )
  await openAssistant(page)
  // An empty board gets cards to build something.
  await expect(starters(page)).toHaveCount(4)
  expect(
    await starters(page).evaluateAll((cards) =>
      cards.map((card) => card.getAttribute('data-starter')),
    ),
  ).toEqual(['abilities', 'retro', 'brainstorm', 'mindMap'])

  // "What can you do?" is answered without asking the model.
  await starters(page).filter({ hasText: 'What can you do?' }).click()
  const abilities = panel(page).locator('[data-slot="assistant-abilities"]')
  await expect(abilities).toContainText('What the assistant can do')
  await expect(abilities.locator('[data-ability]')).toHaveCount(7)
  await abilities
    .getByRole('button', { name: 'Tidy up the board by colour.' })
    .click()
  await expect(field(page)).toHaveValue('Tidy up the board by colour.')
  await expect(field(page)).toBeFocused()
  expect(asked).toHaveLength(0)

  // A card to finish puts the start of a request into the field.
  await field(page).fill('')
  await starters(page).filter({ hasText: 'Brainstorm ideas' }).click()
  await expect(field(page)).toHaveValue(
    'Brainstorm ten ideas as sticky notes on the topic: ',
  )
  expect(asked).toHaveLength(0)

  // A card to send sends its request at once.
  await field(page).fill('')
  await starters(page).filter({ hasText: 'Build a retrospective' }).click()
  await expect(turns(page)).toHaveCount(2)
  expect(asked[0].text).toContain('Build a retrospective')
  await expect(starters(page)).toHaveCount(0)

  // In a conversation the cards come back from the header.
  const again = panel(page).getByRole('button', { name: 'Show suggestions' })
  await again.click()
  await expect(starters(page)).toHaveCount(4)
  await panel(page)
    .getByRole('button', { name: 'Back to the conversation' })
    .click()
  await expect(turns(page)).toHaveCount(2)

  // A full board gets tidying and a summary on a note, a selection its own cards.
  boardServer.has(BOARD, note('n1', { text: 'Pricing page' }))
  await page.evaluate(() => sessionStorage.clear())
  await openBoard(page, BOARD)
  await button(page).click()
  await expect(starters(page)).toHaveCount(3)
  await expect(starters(page).nth(1)).toContainText('Tidy up the board')
  await expect(starters(page).nth(2)).toContainText(
    'Summarise on a sticky note',
  )
  await element(page, 'n1').click()
  await expect(starters(page).nth(1)).toContainText('Sort the selection')
})

test('a viewer gets only the overview card', async ({ page, boardServer }) => {
  boardServer.has(BOARD, note('n1', { text: 'Pricing page' }))
  await withAssistant(page, (route) => route.abort(), { write: false })
  await openAssistant(page)
  await expect(starters(page)).toHaveCount(1)
  await expect(starters(page)).toContainText('What can you do?')
})

test('the cards fit in German', async ({ page }) => {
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
  await withAssistant(page, (route) => route.abort())
  await openBoard(page, BOARD)
  await button(page).click()
  const assistant = page.getByRole('complementary', { name: 'KI-Assistent' })
  await assistant.getByRole('button', { name: 'Verstanden' }).click()
  await expect(assistant.locator('[data-starter]').first()).toContainText(
    'Was kannst du?',
  )
  await page.screenshot({
    path: process.env.SHOTS
      ? `${process.env.SHOTS}/assistant-starters-de.png`
      : undefined,
  })
  await assistant.locator('[data-starter]').first().click()
  await expect(assistant).toContainText('Was der Assistent kann')
  // Nothing in the panel is wider than the panel.
  expect(
    await assistant.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true)
  await page.screenshot({
    path: process.env.SHOTS
      ? `${process.env.SHOTS}/assistant-abilities-de.png`
      : undefined,
  })
})

test('a results document is written by the assistant and saved as PDF', async ({
  page,
  boardServer,
}) => {
  boardServer.has(BOARD, note('n1', { text: 'Pricing page' }))
  await page.addInitScript(() => {
    // Counts the print dialogs instead of opening one.
    ;(window as unknown as { printed: number }).printed = 0
    HTMLIFrameElement.prototype.addEventListener = new Proxy(
      HTMLIFrameElement.prototype.addEventListener,
      {
        apply(target, frame: HTMLIFrameElement, args) {
          if (args[0] === 'load') {
            const listener = args[1] as () => void
            args[1] = () => {
              frame.contentWindow!.print = () => {
                ;(window as unknown as { printed: number }).printed++
              }
              listener()
            }
          }
          return Reflect.apply(target, frame, args)
        },
      },
    )
  })
  const asked = await withAssistant(page, (route, ask) =>
    route.fulfill(
      stream(
        [
          'text',
          {
            delta:
              '# Roadmap results\n## Summary\nThe team wants a **clearer** [[n1|pricing page]].\n## Next steps\n1. Rewrite it',
          },
        ],
        ['done', { request: ask.request, stopped: false }],
      ),
    ),
  )
  await openBoard(page, BOARD)
  // The board's menu opens the panel with the request, which goes once the note is read.
  await page.locator('#board-menu-button').click()
  await page.getByRole('menuitem', { name: 'Results document (PDF)…' }).click()
  await expect(panel(page)).toBeVisible()
  expect(asked).toHaveLength(0)
  await panel(page).getByRole('button', { name: 'Understood' }).click()
  await expect(turns(page)).toHaveCount(2)
  expect(asked[0]).toMatchObject({
    text: 'Write a results document of this board.',
    kind: 'document',
  })
  const answer = turns(page).nth(1)
  await expect(
    answer.getByRole('heading', { name: 'Roadmap results' }),
  ).toBeVisible()

  await answer.getByLabel('With a picture of the board').click()
  await answer.getByRole('button', { name: 'Save as PDF' }).click()
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { printed: number }).printed),
    )
    .toBe(1)
  const html = await page
    .locator('iframe[aria-hidden="true"]')
    .getAttribute('srcdoc')
  expect(html).toContain('<h1>Roadmap results</h1>')
  expect(html).toContain('<h2>Next steps</h2>')
  expect(html).toContain('<strong>clearer</strong> pricing page')
  expect(html).toContain('@page{size:210mm 297mm;margin:20mm}')
  const printed = page.frameLocator('iframe[aria-hidden="true"]')
  await expect(printed.locator('.appendix svg')).toHaveCount(1)
  await expect(printed.locator('.appendix')).toContainText('Pricing page')
  // Only one request went: the document is not asked for again.
  expect(asked).toHaveLength(1)
})
