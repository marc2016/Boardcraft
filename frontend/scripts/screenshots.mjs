// Retakes the pictures and the short videos of the app that the README and the
// product website show. Run it with `npm run screenshots` after the look of the
// app has changed.
//
// It serves the built app and opens it in Chromium. The server's answers are
// mocked: a build from source with one person signed in and a handful of boards, so
// no backend is needed. The boards hold the scenes of `scenes.mjs`; their preview
// pictures on the tiles are the ones the app itself makes when a board is left.

import { mkdir, rm } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'
import { preview } from 'vite'

import {
  inboxScene,
  padScene,
  scenes,
  tableScene,
  timeLapse,
} from './scenes.mjs'

const readme = fileURLToPath(
  new URL('../../docs/screenshots/', import.meta.url),
)
const website = fileURLToPath(new URL('../../website/assets/', import.meta.url))

const wide = { width: 1280, height: 800 }
const phone = { width: 390, height: 780 }
const video = { width: 960, height: 600 }

const shots = [
  {
    file: `${readme}board.png`,
    viewport: wide,
    path: '/b/b-sprint',
    people: true,
  },
  {
    file: `${readme}board-editing.png`,
    viewport: wide,
    path: '/b/b-sprint',
    editing: true,
  },
  {
    file: `${readme}phone-board.png`,
    viewport: phone,
    path: '/b/b-sprint',
    people: true,
  },
  { file: `${readme}boards.png`, viewport: wide, path: '/' },
  {
    file: `${readme}board-settings.png`,
    viewport: wide,
    path: '/',
    boardSettings: 'Sprint planning',
  },
  {
    file: `${readme}sign-in.png`,
    viewport: wide,
    path: '/sign-in',
    anonymous: true,
  },
  { file: `${readme}settings-glass.png`, viewport: wide, path: '/settings' },
  {
    file: `${readme}settings-plain.png`,
    viewport: wide,
    path: '/settings',
    glass: false,
  },
  { file: `${readme}phone-boards.png`, viewport: phone, path: '/' },
  {
    file: `${readme}phone-navigation.png`,
    viewport: phone,
    path: '/',
    navigation: true,
  },
  {
    file: `${website}app-board-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-sprint',
    people: true,
  },
  {
    file: `${website}app-boards-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
  },
  {
    file: `${website}app-workshop-wide.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-kickoff',
    people: true,
  },
  {
    file: `${website}app-boards-dark.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
    scheme: 'dark',
    language: 'de',
  },
  {
    file: `${website}app-boards-phone.png`,
    viewport: { width: 390, height: 720 },
    path: '/',
    glass: false,
  },
  {
    file: `${website}app-sharing.png`,
    viewport: { width: 1200, height: 720 },
    path: '/',
    boardSettings: 'Sprint planning',
  },
  {
    file: `${website}app-sign-in.png`,
    viewport: { width: 1200, height: 720 },
    path: '/sign-in',
    anonymous: true,
  },
  {
    file: `${website}app-comments.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-kickoff',
    people: true,
    act: async (page) => {
      await page.getByRole('button', { name: '1 comment' }).click()
      await page.getByText('Who prepares the demo board?').waitFor()
    },
  },
  {
    file: `${website}app-picker.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-sprint',
    act: async (page) => {
      await page.keyboard.press('i')
      await page
        .getByRole('listbox', { name: 'Emoji' })
        .getByRole('option')
        .first()
        .waitFor()
      await page.waitForTimeout(800)
    },
  },
  {
    file: `${website}app-inbox.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-offer',
    scene: inboxScene,
  },
  {
    file: `${website}app-table.png`,
    viewport: { width: 1200, height: 720 },
    path: '/b/b-offer',
    scene: tableScene,
  },
  {
    file: `${website}app-assistants.png`,
    viewport: { width: 1200, height: 720 },
    path: '/settings',
    act: async (page) => {
      await page.getByText('Claude', { exact: true }).waitFor()
      await page
        .getByRole('heading', { name: 'Assistants', exact: true })
        .evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
    },
  },
  {
    file: `${website}app-connect.png`,
    viewport: { width: 1200, height: 720 },
    path: '/connect/r-claude',
    act: async (page) => {
      await page.getByRole('button', { name: 'Allow' }).waitFor()
    },
  },
  {
    file: `${website}app-guest-phone.png`,
    viewport: { width: 390, height: 720 },
    path: '/g/open-token',
    anonymous: true,
    guest: true,
    act: async (page) => {
      await page.getByText('What should the launch party have?').waitFor()
      await page.getByRole('textbox').fill('Sam')
      await page.getByRole('button', { name: 'Continue' }).click()
      await page.getByPlaceholder('Write a note…').fill('A karaoke corner')
    },
  },
  {
    file: `${website}app-settings.png`,
    viewport: { width: 1200, height: 720 },
    path: '/settings',
    act: async (page) => {
      await page.getByText(passkeys[0].name).waitFor()
      await page
        .getByRole('heading', { name: 'Appearance', exact: true })
        .evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
    },
  },
  // Short videos: each starts once the page is ready and shows one feature.
  {
    file: `${website}video-mind-map.webm`,
    viewport: video,
    path: '/b/b-offer',
    record: async (page) => {
      await page.keyboard.press('m')
      await page.mouse.click(480, 330)
      await page.keyboard.type('Launch 2027', { delay: 70 })
      await page.keyboard.press('Tab')
      await page.keyboard.type('Product', { delay: 70 })
      await page.keyboard.press('Tab')
      await page.keyboard.type('Mobile app', { delay: 70 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Templates', { delay: 70 })
      await page.keyboard.press('Escape')
      await page.getByText('Launch 2027', { exact: true }).click()
      await page.keyboard.press('Tab')
      await page.keyboard.type('Marketing', { delay: 70 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Team', { delay: 70 })
      await page.keyboard.press('Enter')
      await page.keyboard.type('Budget', { delay: 70 })
      await page.keyboard.press('Escape')
      await page.mouse.click(60, 560)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-together.webm`,
    viewport: video,
    path: '/b/b-retro',
    people: true,
    record: async (page, live) => {
      // Grace walks over to the empty column and writes a note; Alan likes it.
      const path = [
        [700, 120],
        [600, 180],
        [520, 260],
        [470, 330],
        [440, 380],
      ]
      for (const [x, y] of path) {
        for (let step = 0; step < 8; step++) {
          live.cursorOf('c2', x, y, step / 8)
          await page.waitForTimeout(40)
        }
      }
      live.add('c2', {
        id: 'e-live',
        type: 'note',
        z: 100,
        version: 1,
        data: { x: 460, y: 392, w: 176, h: 176, color: 'blue', text: '' },
      })
      for (const text of [
        'R',
        'Re',
        'Rel',
        'Rele',
        'Releas',
        'Release',
        'Release ',
        'Release on',
        'Release on time',
      ]) {
        await page.waitForTimeout(140)
        live.add('c2', {
          id: 'e-live',
          type: 'note',
          z: 100,
          version: 1,
          data: { x: 460, y: 392, w: 176, h: 176, color: 'blue', text },
        })
      }
      await page.waitForTimeout(500)
      for (let step = 0; step < 16; step++) {
        live.cursorOf('c3', 520 + step * 2, 470 + step, 1)
        await page.waitForTimeout(40)
      }
      live.react('e-live', 'heart', [{ accountId: 'a3', name: 'Alan Turing' }])
      await page.waitForTimeout(900)
      // Live reactions rise on every screen; Ada answers with applause.
      live.say({ type: 'live', by: 'c2', emoji: '🎉' })
      await page.waitForTimeout(300)
      live.say({ type: 'live', by: 'c3', emoji: '👍' })
      await page.getByRole('button', { name: 'Send a reaction' }).click()
      await page.getByRole('button', { name: 'Applause' }).click()
      await page.waitForTimeout(250)
      await page.getByRole('button', { name: 'Applause' }).click()
      await page.waitForTimeout(2500)
    },
  },
  {
    file: `${website}video-note-pad.webm`,
    viewport: video,
    path: '/b/b-offer',
    scene: padScene,
    record: async (page) => {
      const pad = await page
        .locator(`[data-element="${padScene.marks.pad}"]`)
        .boundingBox()
      const sheet = { x: pad.x + pad.width / 2, y: pad.y + pad.height / 2 }
      const tear = async (to, text) => {
        await page.mouse.move(sheet.x, sheet.y)
        await page.mouse.down()
        await page.mouse.move(to.x, to.y, { steps: 20 })
        await page.mouse.up()
        await page.keyboard.type(text, { delay: 60 })
        await page.keyboard.press('Escape')
        await page.waitForTimeout(300)
      }
      await tear({ x: sheet.x + 260, y: sheet.y - 60 }, 'Book the room')
      await tear({ x: sheet.x + 470, y: sheet.y - 60 }, 'Order pizza')
      // Torn onto a note, the new note goes onto its stack.
      await tear({ x: sheet.x + 470, y: sheet.y - 60 }, 'Vegan pizza too')
      await page.mouse.click(60, 560)
      await page.waitForTimeout(1500)
    },
  },
  {
    file: `${website}video-time-machine.webm`,
    viewport: video,
    path: '/b/b-sprint',
    history: true,
    record: async (page) => {
      await page.getByRole('button', { name: /, board menu$/ }).click()
      await page.getByRole('menuitem', { name: 'History' }).click()
      const machine = page.getByRole('group', { name: 'Time machine' })
      await machine.waitFor()
      await machine.getByRole('slider', { name: 'Step' }).focus()
      await page.keyboard.press('Home')
      await page.waitForTimeout(600)
      await machine.getByRole('button', { name: 'Play' }).click()
      await page
        .getByTestId('history-step')
        .getByText(`Step ${timeLapse.steps.length} of`)
        .waitFor({ timeout: 30000 })
      await page.waitForTimeout(1500)
    },
  },
]

const account = {
  id: '0b6f8a0e-0000-4000-8000-000000000001',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  admin: false,
  hasPassword: true,
  oidcConnected: false,
}
const passkeys = [
  {
    id: 'cGFzc2tleQ',
    name: 'Passkey on Mac',
    createdAt: '2026-11-02T09:30:00Z',
    lastUsedAt: '2026-12-01T18:00:00Z',
  },
]

/** The assistants connected to Ada's account, for the settings. */
const assistants = {
  enabled: true,
  address: 'https://boards.example.com/mcp',
  apps: [
    {
      id: 'app-claude',
      name: 'Claude',
      checked: true,
      scopes: ['boards:read', 'boards:write'],
      createdAt: '2026-12-10T10:00:00Z',
      lastUsedAt: '2026-12-12T16:30:00Z',
    },
  ],
  tokens: [
    {
      id: 't-script',
      name: 'Weekly report script',
      scope: 'boards:read',
      createdAt: '2026-12-11T09:00:00Z',
      expiresAt: '2027-03-11T09:00:00Z',
      lastUsedAt: '2026-12-12T07:00:00Z',
    },
  ],
}

const ada = { id: account.id, name: account.name }
const grace = {
  id: '0b6f8a0e-0000-4000-8000-000000000002',
  name: 'Grace Hopper',
}
const board = (id, name, changes = {}) => ({
  id,
  name,
  role: 'owner',
  owner: ada,
  folderId: null,
  memberCount: 2,
  createdAt: '2026-12-01T09:00:00Z',
  lastEditedAt: '2026-12-10T17:45:00Z',
  lastEditedBy: ada,
  lastOpenedByMeAt: null,
  background: 'grid',
  // Set once the app has made the picture of the board.
  previewVersion: null,
  ...changes,
})
const overview = {
  folders: [
    { id: 'f-clients', name: 'Clients' },
    { id: 'f-workshops', name: 'Workshops' },
  ],
  boards: [
    board('b-sprint', 'Sprint planning'),
    board('b-roadmap', 'Roadmap 2027', {
      role: 'editor',
      owner: grace,
      lastEditedBy: grace,
      lastEditedAt: '2026-12-09T11:20:00Z',
    }),
    board('b-retro', 'Retrospective', {
      memberCount: 1,
      lastEditedAt: '2026-12-07T15:00:00Z',
    }),
    board('b-budget', 'Budget review', {
      role: 'viewer',
      owner: grace,
      lastEditedBy: grace,
      lastEditedAt: '2026-12-03T10:00:00Z',
    }),
    board('b-journey', 'Customer journey', {
      lastEditedAt: '2026-12-02T16:10:00Z',
    }),
    board('b-offer', 'Offer for Lovelace Ltd', {
      folderId: 'f-clients',
      lastEditedAt: '2026-12-02T10:00:00Z',
    }),
    board('b-kickoff', 'Kick-off', {
      folderId: 'f-workshops',
      lastEditedAt: '2026-11-28T10:00:00Z',
    }),
  ],
}
const alan = {
  id: '0b6f8a0e-0000-4000-8000-000000000003',
  name: 'Alan Turing',
}
const detailsOf = (found) => ({
  ...found,
  lastOpenedAt: '2026-12-11T08:30:00Z',
  lastOpenedBy: grace,
  history: true,
  historyAvailable: true,
  members: [
    { ...ada, email: account.email, role: 'owner' },
    { ...grace, email: 'grace@example.com', role: 'editor' },
    { ...alan, email: 'alan@example.com', role: 'viewer' },
  ],
  inviteLinks: [
    {
      id: 'l-editor',
      role: 'editor',
      url: 'https://boards.example.com/join/k3Jx0cQ2mZ8tR5vN1yB7wD4hF6sA9pLe',
      createdAt: '2026-12-08T12:00:00Z',
    },
  ],
})

/** The preview pictures the app uploaded, by board. */
const previews = new Map()

/**
 * Answers for one page. `people` puts two other people on the board, with their
 * pointers and a selection. `live` gets the means to move them while a video runs.
 */
async function mock(page, shot = {}, live = {}) {
  await page.route('**/api/info', (route) =>
    route.fulfill({
      json: { name: 'Boardcraft', version: '0.0.0-dev', commit: 'unknown' },
    }),
  )
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: shot.anonymous
          ? null
          : { ...account, language: shot.language ?? null },
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=pictures; Path=/; SameSite=Lax' },
    }),
  )
  await page.route('**/api/account/passkeys', (route) =>
    route.fulfill({ json: passkeys }),
  )
  await page.route('**/api/account/assistants', (route) =>
    route.fulfill({ json: assistants }),
  )
  await page.route('**/api/oauth/requests/r-claude', (route) =>
    route.fulfill({
      json: {
        id: 'r-claude',
        clientName: 'Claude',
        clientChecked: true,
        clientId: 'https://claude.ai/oauth/client.json',
        returnsTo: 'https://claude.ai',
        scopes: ['boards:read', 'boards:write'],
      },
    }),
  )
  if (shot.guest) {
    await page.route('**/api/guest/inboxes/open-token', (route) =>
      route.fulfill({
        json: {
          board: 'Kick-off',
          label: 'What should the launch party have?',
        },
      }),
    )
  }
  if (shot.history) {
    // The board as it grew, one element a step, by Ada and Grace in turn.
    await page.route(
      /\/api\/boards\/[^/]+\/history(\/steps)?(\?.*)?$/,
      (route) => {
        const url = new URL(route.request().url())
        const { steps } = timeLapse
        if (!url.pathname.endsWith('/steps')) {
          return route.fulfill({
            json: {
              first: 0,
              firstAt: timeLapse.at(0),
              last: steps.length,
              lastAt: timeLapse.at(steps.length),
              people: { [ada.id]: ada.name, [grace.id]: grace.name },
            },
          })
        }
        return route.fulfill({
          json: {
            frame: { seq: 0, at: timeLapse.at(0), elements: [] },
            steps: steps.map((element, index) => ({
              seq: index + 1,
              kind: 'change',
              by: index % 3 === 2 ? grace.id : ada.id,
              at: timeLapse.at(index + 1),
              elements: [element],
            })),
          },
        })
      },
    )
  }
  await page.route(/\/api\/boards(\/.*)?$/, (route) => {
    const request = route.request()
    const [, , , id, part] = new URL(request.url()).pathname.split('/')
    const found = overview.boards.find((candidate) => candidate.id === id)
    if (id === undefined) {
      return route.fulfill({ json: overview })
    }
    if (part === 'preview') {
      if (request.method() === 'PUT') {
        previews.set(id, request.postDataBuffer())
        found.previewVersion = 1
        return route.fulfill({ status: 204 })
      }
      return previews.has(id)
        ? route.fulfill({ contentType: 'image/png', body: previews.get(id) })
        : route.fulfill({ status: 404 })
    }
    if (part === 'history') {
      return route.fallback()
    }
    if (part === 'opened') {
      return route.fulfill({ status: 204 })
    }
    // In the pictures every board can be edited, so that the app makes its preview.
    return route.fulfill({
      json: detailsOf(shot.previews ? { ...found, role: 'owner' } : found),
    })
  })
  await page.routeWebSocket(/\/ws\/boards\//, (socket) => {
    const id = new URL(socket.url()).pathname.split('/').pop()
    const found = overview.boards.find((candidate) => candidate.id === id)
    const scene = shot.scene ?? scenes[id] ?? { elements: [] }
    const say = (message) => socket.send(JSON.stringify(message))
    // What a video makes the others do on the board.
    const at = new Map()
    live.cursorOf = (id, x, y, part) => {
      const from = at.get(id) ?? { x, y }
      const point = {
        x: from.x + (x - from.x) * part,
        y: from.y + (y - from.y) * part,
      }
      if (part >= 1) at.set(id, point)
      say({ type: 'cursor', id, ...point })
    }
    live.say = say
    live.add = (by, added) => say({ type: 'elements', by, elements: [added] })
    live.react = (element, emoji, people) =>
      say({
        type: 'reactions',
        by: 'c3',
        reactions: [{ element, emoji, people }],
      })
    const others = shot.people
      ? [
          { id: 'c2', accountId: grace.id, name: grace.name, color: 6 },
          { id: 'c3', accountId: alan.id, name: alan.name, color: 2 },
        ]
      : []
    say({
      type: 'init',
      you: { id: 'c1', accountId: account.id, name: account.name, color: 0 },
      role: shot.previews ? 'owner' : found.role,
      board: { name: found.name, background: 'grid' },
      elements: scene.elements,
      people: others,
      ...scene.init,
    })
    if (shot.people) {
      at.set('c2', scene.marks.graceAt)
      at.set('c3', scene.marks.alanAt)
      say({ type: 'cursor', id: 'c2', ...scene.marks.graceAt })
      say({ type: 'cursor', id: 'c3', ...scene.marks.alanAt })
      say({ type: 'selection', id: 'c2', ids: [scene.marks.selectedByGrace] })
    }
    socket.onMessage((data) => {
      const message = JSON.parse(String(data))
      if (message.type === 'put') {
        say({
          type: 'elements',
          by: 'c1',
          seq: message.seq,
          elements: message.elements.map((element) => ({
            ...element,
            version: 2,
          })),
        })
      } else if (message.type === 'ping') {
        say({ type: 'pong' })
      }
    })
  })
}

/**
 * Draws a pointer into a video, since a headless browser shows none, and the
 * name of Tab, Enter and Escape for a moment when they are pressed.
 */
function pointerAndKeys() {
  addEventListener('DOMContentLoaded', () => {
    const pointer = document.createElement('div')
    pointer.innerHTML =
      '<svg width="22" height="22" viewBox="0 0 24 24"><path d="M5 2l14 11.5-6.2.6 3.7 7.4-2.7 1.3-3.6-7.5L5 19.6z" fill="#111827" stroke="#fff" stroke-width="1.5"/></svg>'
    Object.assign(pointer.style, {
      position: 'fixed',
      left: '-40px',
      top: '-40px',
      zIndex: 2147483647,
      pointerEvents: 'none',
      transition: 'transform 80ms',
    })
    const key = document.createElement('div')
    Object.assign(key.style, {
      position: 'fixed',
      right: '24px',
      bottom: '24px',
      zIndex: 2147483647,
      pointerEvents: 'none',
      font: '600 18px Inter, system-ui, sans-serif',
      color: '#111827',
      background: '#fff',
      border: '1px solid #d1d5db',
      borderBottomWidth: '3px',
      borderRadius: '8px',
      padding: '6px 14px',
      opacity: '0',
      transition: 'opacity 150ms',
    })
    document.body.append(pointer, key)
    addEventListener(
      'pointermove',
      (event) => {
        pointer.style.left = `${event.clientX - 4}px`
        pointer.style.top = `${event.clientY - 2}px`
      },
      true,
    )
    addEventListener(
      'pointerdown',
      () => (pointer.style.transform = 'scale(0.85)'),
      true,
    )
    addEventListener('pointerup', () => (pointer.style.transform = ''), true)
    let hide
    addEventListener(
      'keydown',
      (event) => {
        const name = { Tab: 'Tab', Enter: 'Enter', Escape: 'Esc' }[event.key]
        if (!name) return
        key.textContent = name
        key.style.opacity = '1'
        clearTimeout(hide)
        hide = setTimeout(() => (key.style.opacity = '0'), 700)
      },
      true,
    )
  })
}

const loaded = async (page) => {
  await page.getByRole('application', { name: 'Board' }).waitFor()
  await page.getByText('Loading board…').waitFor({ state: 'detached' })
  await page.evaluate(() => document.fonts.ready)
}

const server = await preview({
  preview: { port: 4174, strictPort: true },
  logLevel: 'silent',
})
const browser = await chromium.launch()

try {
  await mkdir(readme, { recursive: true })

  // First the preview pictures: every board is opened, touched and left, as a
  // person would, and the app uploads the picture it makes.
  for (const id of Object.keys(scenes)) {
    const context = await browser.newContext({
      baseURL: 'http://localhost:4174',
      viewport: wide,
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await mock(page, { previews: true })
    await page.goto(`/b/${id}`)
    await loaded(page)
    await page.keyboard.press('ControlOrMeta+a')
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('ArrowLeft')
    const stored = page.waitForResponse(
      (response) =>
        response.url().endsWith('/preview') &&
        response.request().method() === 'PUT',
    )
    await page.getByRole('link', { name: 'All boards' }).click()
    await stored
    await context.close()
    console.log(`made the preview of ${id}`)
  }
  // `npm run screenshots -- mind-map` retakes only the files whose name holds a word.
  const only = process.argv.slice(2)
  for (const shot of shots.filter(
    (candidate) =>
      only.length === 0 || only.some((word) => candidate.file.includes(word)),
  )) {
    const context = await browser.newContext({
      baseURL: 'http://localhost:4174',
      viewport: shot.viewport,
      // Videos at the size they are shown, pictures sharp on dense screens.
      deviceScaleFactor: shot.record ? 1 : 2,
      // Nothing is caught halfway through an animation; videos show the motion.
      reducedMotion: shot.record ? 'no-preference' : 'reduce',
    })
    const page = await context.newPage()
    const live = {}
    page.on('pageerror', (error) => console.log(`page error: ${error.message}`))
    if (shot.scheme) {
      await page.addInitScript((scheme) => {
        localStorage.setItem('boardcraft.appearance.scheme', scheme)
      }, shot.scheme)
    }
    if (shot.record) {
      await page.addInitScript(pointerAndKeys)
    }
    await mock(page, shot, live)
    await page.goto(shot.path)
    await page.evaluate(() => document.fonts.ready)
    if (shot.glass === false) {
      await page.goto('/settings')
      await page.getByRole('switch', { name: 'Glass look' }).click()
      await page.goto(shot.path)
    }
    if (shot.path === '/') {
      await page.getByText('Sprint planning').waitFor()
      // The pictures on the tiles are loaded when they come into view.
      await page.waitForFunction(() =>
        [...document.querySelectorAll('[data-slot="board-preview"] img')].every(
          (image) => image.complete && image.naturalWidth > 0,
        ),
      )
    }
    if (shot.path.startsWith('/b/')) {
      await loaded(page)
    }
    if (shot.editing) {
      // An element selected with its bar, and the tool for sticky notes with its colours.
      const mine = page.locator(
        `[data-element="${scenes['b-sprint'].marks.mine}"]`,
      )
      await mine.click()
      await page.keyboard.press('n')
      await page
        .getByRole('group', { name: 'Colour of the sticky note' })
        .waitFor()
    }
    if (shot.boardSettings) {
      await page
        .getByRole('button', { name: `Menu of ${shot.boardSettings}` })
        .click()
      await page.getByRole('menuitem', { name: 'Settings' }).click()
      await page.getByText('Alan Turing').waitFor()
    }
    if (shot.path === '/settings') {
      await page.getByText(passkeys[0].name).waitFor()
    }
    if (shot.path === '/sign-in') {
      await page.getByText('0.0.0-dev').waitFor()
    }
    if (shot.navigation) {
      await page.getByRole('button', { name: 'Open navigation' }).click()
      await page.getByRole('dialog').waitFor()
    }
    if (shot.act) {
      await shot.act(page)
    }
    if (shot.record) {
      await rm(shot.file, { force: true })
      await page.screencast.start({
        path: shot.file,
        size: shot.viewport,
        quality: 90,
      })
      await page.waitForTimeout(400)
      await shot.record(page, live)
      await page.screencast.stop()
    } else {
      await page.screenshot({ path: shot.file })
    }
    await context.close()
    console.log(`wrote ${shot.file}`)
  }
} finally {
  await browser.close()
  await server.close()
}
