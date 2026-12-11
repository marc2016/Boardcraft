// Retakes the pictures of the app that the README and the product website show.
// Run it with `npm run screenshots` after the look of the app has changed.
//
// It serves the built app and opens it in Chromium. The server's answers are
// mocked: a build from source with one person signed in and a handful of boards, so
// no backend is needed. The boards hold the scenes of `scenes.mjs`; their preview
// pictures on the tiles are the ones the app itself makes when a board is left.

import { mkdir } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

import { chromium } from '@playwright/test'
import { preview } from 'vite'

import { scenes } from './scenes.mjs'

const readme = fileURLToPath(
  new URL('../../docs/screenshots/', import.meta.url),
)
const website = fileURLToPath(new URL('../../website/assets/', import.meta.url))

const wide = { width: 1280, height: 800 }
const phone = { width: 390, height: 780 }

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
    file: `${website}app-boards-phone.png`,
    viewport: { width: 390, height: 720 },
    path: '/',
    glass: false,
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
 * pointers and a selection.
 */
async function mock(page, shot = {}) {
  await page.route('**/api/info', (route) =>
    route.fulfill({
      json: { name: 'Boardcraft', version: '0.0.0-dev', commit: 'unknown' },
    }),
  )
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: shot.anonymous ? null : account,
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
    const scene = scenes[id] ?? { elements: [] }
    const say = (message) => socket.send(JSON.stringify(message))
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
    })
    if (shot.people) {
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
  for (const shot of shots) {
    const context = await browser.newContext({
      baseURL: 'http://localhost:4174',
      viewport: shot.viewport,
      deviceScaleFactor: 2,
      // Nothing is caught halfway through an animation.
      reducedMotion: 'reduce',
    })
    const page = await context.newPage()
    await mock(page, shot)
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
    await page.screenshot({ path: shot.file })
    await context.close()
    console.log(`wrote ${shot.file}`)
  }
} finally {
  await browser.close()
  await server.close()
}
