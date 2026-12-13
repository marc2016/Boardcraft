import {
  test as base,
  expect,
  type CDPSession,
  type Locator,
  type Page,
} from '@playwright/test'

import type { Board, Folder } from '../src/lib/api'
import { answerBoardPage, answerFolders } from '../src/test/overviewAnswers'
import { BoardServer, type Background, type Role } from './boardServer'

export const GLASS_STORAGE_KEY = 'boardcraft.appearance.glass'

/** The token values from `src/index.css` that the tests look for. */
export const colours = {
  background: 'rgb(238, 241, 245)',
  foreground: 'rgb(17, 24, 39)',
  primary: 'rgb(47, 91, 234)',
  white: 'rgb(255, 255, 255)',
  glassSurface: 'rgba(255, 255, 255, 0.4)',
}

export const serverInfo = {
  name: 'Boardcraft',
  version: '1.2.3',
  commit: 'abcdef1234567890',
}

export const ada = {
  id: '0b6f8a0e-0000-4000-8000-000000000001',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  admin: false,
  hasPassword: true,
  oidcConnected: false,
  picture: null as string | null,
}

export const grace = {
  id: '0b6f8a0e-0000-4000-8000-000000000002',
  name: 'Grace Hopper',
}

const adaAsPerson = { id: ada.id, name: ada.name }

function board(id: string, name: string, changes: object = {}) {
  return {
    id,
    name,
    role: 'owner' as Role,
    owner: adaAsPerson,
    background: 'grid' as Background,
    previewVersion: null as number | null,
    folderId: null as string | null,
    memberCount: 2,
    createdAt: '2026-12-01T09:00:00Z',
    lastEditedAt: '2026-12-10T17:45:00Z',
    lastEditedBy: adaAsPerson,
    lastOpenedByMeAt: null as string | null,
    templateId: null as string | null,
    viaFolder: null as string | null,
    ...changes,
  }
}

/** The boards the mocked backend starts with: own ones, shared ones, one in a folder. */
function sampleBoards() {
  return [
    board('b-sprint', 'Sprint planning', {
      lastOpenedByMeAt: '2026-12-11T08:00:00Z',
    }),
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
    board('b-offer', 'Offer for Lovelace Ltd', {
      folderId: 'f-clients',
      lastEditedAt: '2026-12-02T10:00:00Z',
    }),
  ]
}

/** Answers everything under `/api/boards` and `/api/folders` from a list the test can change. */
async function mockBoards(
  page: Page,
  which: Options['boards'],
  person: { id: string; name: string },
  boardServer: BoardServer,
) {
  const withBoards = which !== 'none'
  let boards = withBoards ? sampleBoards() : []
  const previews = new Map<string, Buffer>()
  let folders: {
    id: string
    name: string
    parentId: string | null
    owner?: { id: string; name: string } | null
    sharedWith?: number
    role?: string
  }[] = withBoards ? [{ id: 'f-clients', name: 'Clients', parentId: null }] : []
  if (which === 'shared-folder' || which === 'editable-shared-folder') {
    // Grace shared her folder "Workshops" with Ada, who is a viewer (or an editor) of its board through it.
    const role = which === 'shared-folder' ? 'viewer' : 'editor'
    folders = [
      ...folders,
      {
        id: 'f-workshops',
        name: 'Workshops',
        parentId: null,
        owner: grace,
        role,
      },
      {
        id: 'f-day-one',
        name: 'Day one',
        parentId: 'f-workshops',
        owner: grace,
        role,
      },
    ]
    boards = [
      ...boards,
      board('b-kickoff', 'Kickoff', {
        role,
        owner: grace,
        folderId: 'f-workshops',
        viaFolder: 'f-workshops',
        lastEditedBy: grace,
      }),
    ]
  }
  // Who each of Ada's folders is shared with, by folder.
  const folderMembers = new Map<
    string,
    { id: string; name: string; email: string; role: string }[]
  >()
  // Invite links of Ada's folders, by folder.
  const folderLinks = new Map<
    string,
    { id: string; role: string; url: string; createdAt: string }[]
  >()
  // Boards Grace was made an owner of as well.
  const coOwned = new Set<string>()
  let trash: {
    id: string
    name: string
    deletedAt: string
    purgeAt: string
  }[] = []
  let links = [
    {
      id: 'l-editor',
      role: 'editor',
      url: 'http://localhost:8080/join/k3Jx0cQ2mZ8tR5vN1yB7wD4hF6sA9pLe',
      createdAt: '2026-12-08T12:00:00Z',
    },
  ]

  await page.route(
    /\/api\/(boards|folders)(\/[^?]*)?(\?.*)?$/,
    async (route) => {
      const request = route.request()
      const method = request.method()
      const [, kind, id, part] = new URL(request.url()).pathname
        .split('/')
        .slice(1)
      const found = boards.find((candidate) => candidate.id === id)
      if (part === 'preview') {
        if (method === 'PUT' && found) {
          previews.set(id, request.postDataBuffer()!)
          found.previewVersion = (found.previewVersion ?? 0) + 1
          return route.fulfill({ status: 204 })
        }
        const picture = previews.get(id)
        return picture
          ? route.fulfill({ contentType: 'image/png', body: picture })
          : route.fulfill({ status: 404 })
      }
      const body = (request.postDataJSON() ?? {}) as Record<string, string>

      if (kind === 'folders' && part === 'invite-links') {
        const own = folderLinks.get(id) ?? []
        if (method === 'POST') {
          const created = {
            id: `fl-${own.length + 1}`,
            role: body.role,
            url: `http://localhost:8080/join/folder-${id}-${own.length + 1}`,
            createdAt: '2026-12-13T12:00:00Z',
          }
          folderLinks.set(id, [...own, created])
          return route.fulfill({ status: 201, json: created })
        }
        if (method === 'DELETE') {
          const linkId = new URL(request.url()).pathname.split('/')[5]
          folderLinks.set(
            id,
            own.filter((link) => link.id !== linkId),
          )
          return route.fulfill({ status: 204 })
        }
        return route.fulfill({ json: own })
      }
      if (kind === 'folders' && part === 'member-candidates') {
        return route.fulfill({ json: [] })
      }
      if (kind === 'folders' && part === 'members') {
        const shared = folderMembers.get(id) ?? []
        const memberId = new URL(request.url()).pathname.split('/')[5]
        if (method === 'POST') {
          const added = {
            ...grace,
            email: body.email,
            role: body.role,
          }
          folderMembers.set(id, [...shared, added])
          return route.fulfill({ status: 201, json: added })
        }
        if (method === 'PATCH') {
          const changed = shared.map((member) =>
            member.id === memberId ? { ...member, role: body.role } : member,
          )
          folderMembers.set(id, changed)
          return route.fulfill({
            json: changed.find((member) => member.id === memberId),
          })
        }
        if (method === 'DELETE') {
          if (memberId === person.id) {
            folders = folders.filter((folder) => folder.id !== id)
            boards = boards.filter((entry) => entry.viaFolder !== id)
          }
          folderMembers.set(
            id,
            shared.filter((member) => member.id !== memberId),
          )
          return route.fulfill({ status: 204 })
        }
        return route.fulfill({
          json: [
            { ...adaAsPerson, email: ada.email, role: 'owner' },
            ...shared,
          ],
        })
      }
      if (kind === 'folders' && id === undefined && method === 'GET') {
        return route.fulfill({
          json: answerFolders(
            boards as unknown as Board[],
            folders.map((folder) => ({
              ...folder,
              sharedWith: folderMembers.get(folder.id)?.length ?? 0,
            })) as Folder[],
          ),
        })
      }
      if (kind === 'folders') {
        if (method === 'POST') {
          const folder = {
            id: `f-${folders.length + 1}`,
            name: body.name,
            parentId: body.parentId ?? null,
          }
          folders = [...folders, folder]
          return route.fulfill({ status: 201, json: folder })
        }
        if (method === 'DELETE') {
          const gone = folders.find((folder) => folder.id === id)
          const up = gone?.parentId ?? null
          folders = folders
            .filter((folder) => folder.id !== id)
            .map((folder) =>
              folder.parentId === id ? { ...folder, parentId: up } : folder,
            )
          boards.forEach((entry) => {
            if (entry.folderId === id) entry.folderId = up
          })
          return route.fulfill({ status: 204 })
        }
        const folder = folders.find((candidate) => candidate.id === id)!
        if (part === 'parent') {
          folder.parentId = body.parentId ?? null
          return route.fulfill({ json: folder })
        }
        folder.name = body.name
        return route.fulfill({ json: folder })
      }
      if (id === undefined) {
        if (method === 'POST') {
          const created = board(`b-${boards.length + 1}`, body.name, {
            memberCount: 1,
            folderId: body.folderId ?? null,
            lastEditedAt: '2026-12-11T12:00:00Z',
          })
          boards = [created, ...boards]
          return route.fulfill({ status: 201, json: created })
        }
        const search = new URL(request.url()).searchParams
        if (search.has('view')) {
          return route.fulfill({
            json: answerBoardPage(boards as unknown as Board[], search),
          })
        }
        return route.fulfill({
          json: {
            boards,
            folders: folders.map((folder) => ({
              ...folder,
              sharedWith: folderMembers.get(folder.id)?.length ?? 0,
            })),
          },
        })
      }
      if (id === 'trash') {
        if (method === 'DELETE') {
          trash = trash.filter((entry) => entry.id !== part)
          return route.fulfill({ status: 204 })
        }
        return route.fulfill({ json: trash })
      }
      if (part === 'restore') {
        trash = trash.filter((entry) => entry.id !== id)
        const restored = board(id, 'Restored board')
        boards = [restored, ...boards]
        return route.fulfill({ json: restored })
      }
      if (!found) {
        return route.fulfill({
          status: 404,
          json: {
            code: 'not_found',
            message: 'There is nothing at this address.',
          },
        })
      }
      if (part === 'opened') {
        found.lastOpenedByMeAt = '2026-12-11T12:00:00Z'
        return route.fulfill({ status: 204 })
      }
      if (part === 'folder') {
        found.folderId = body.folderId ?? null
        return route.fulfill({ json: found })
      }
      if (part === 'owner') {
        // Grace is made an owner as well; Ada stays owner.
        coOwned.add(found.id)
      }
      if (part === 'invite-links') {
        if (method === 'DELETE') {
          links = []
          return route.fulfill({ status: 204 })
        }
        links = [{ ...links[0], role: body.role }]
        return route.fulfill({ json: links[0] })
      }
      if (method === 'PATCH') {
        found.name = body.name ?? found.name
        found.background = (body.background as Background) ?? found.background
        boardServer.boardChanged(id, found.name, found.background)
        return route.fulfill({ json: found })
      }
      if (method === 'DELETE') {
        boards = boards.filter((entry) => entry !== found)
        trash = [
          {
            id: found.id,
            name: found.name,
            deletedAt: '2026-12-11T12:00:00Z',
            purgeAt: '2027-01-10T12:00:00Z',
          },
          ...trash,
        ]
        return route.fulfill({ status: 204 })
      }
      const owner = found.role === 'owner'
      return route.fulfill({
        json: {
          ...found,
          lastOpenedAt: '2026-12-11T08:30:00Z',
          lastOpenedBy: grace,
          members: [
            {
              ...found.owner,
              email: owner ? ada.email : null,
              role: 'owner',
            },
            owner
              ? {
                  ...grace,
                  email: 'grace@example.com',
                  role: coOwned.has(found.id) ? 'owner' : 'editor',
                }
              : {
                  ...adaAsPerson,
                  email: null,
                  role: found.role,
                  viaFolder: found.viaFolder
                    ? { id: found.viaFolder, name: 'Workshops' }
                    : null,
                },
          ],
          inviteLinks: owner ? links : null,
        },
      })
    },
  )
  await boardServer.attach(page, person, (id) =>
    boards.find((candidate) => candidate.id === id),
  )
}

type Options = {
  /** Whether the mocked backend answers about its version and the boards, or not at all. */
  server: 'connected' | 'unreachable'
  /** Who is signed in when the test starts: an ordinary person, an administrator or nobody. */
  account: 'user' | 'administrator' | 'none'
  /**
   * Whether the signed-in person has boards and a folder, or nothing yet; with
   * "shared-folder" also a folder Grace shared with them as a viewer, holding one
   * board and the folder "Day one"; "editable-shared-folder" the same as an editor.
   */
  boards: 'some' | 'none' | 'shared-folder' | 'editable-shared-folder'
  /** An appearance choice already stored in the browser before the first visit. */
  storedGlass: 'on' | 'off' | null
  /** The colour scheme stored on the device, or null for the default (light). */
  storedScheme: 'light' | 'dark' | 'system' | null
  /** The live connections of the boards. A second page that is given it shares the boards. */
  boardServer: BoardServer
}

/**
 * Puts mocked answers in the place of the backend for one page. The mock
 * remembers who is signed in, so that a test can sign in and out.
 */
export async function mockBackend(
  page: Page,
  {
    server = 'connected',
    account = 'user',
    boards = 'some',
    boardServer = new BoardServer(),
    as = ada,
  }: Partial<Options> & {
    /** Who is signed in, when it is somebody else than Ada. */
    as?: { id: string; name: string; email?: string }
  } = {},
) {
  const person = { ...ada, ...as, admin: account === 'administrator' }
  if (server === 'connected') {
    await mockBoards(page, boards, person, boardServer)
  } else {
    await page.route(/\/api\/(boards|folders)(\/[^?]*)?(\?.*)?$/, (route) =>
      route.abort('connectionrefused'),
    )
  }
  await page.route('**/api/info', (route) =>
    server === 'connected'
      ? route.fulfill({ json: serverInfo })
      : route.abort('connectionrefused'),
  )
  let signedIn = account !== 'none'
  await page.route('**/api/session', (route) =>
    route.fulfill({
      json: {
        account: signedIn ? person : null,
        registrationOpen: true,
        oidc: null,
        emailDelivery: false,
        videos: true,
      },
      headers: { 'Set-Cookie': 'XSRF-TOKEN=e2e-token; Path=/; SameSite=Lax' },
    }),
  )
  await page.route('**/api/auth/sign-in', (route) => {
    signedIn = true
    return route.fulfill({ json: { account: person } })
  })
  await page.route('**/api/auth/sign-out', (route) => {
    signedIn = false
    return route.fulfill({ status: 204 })
  })
  await page.route('**/api/account/passkeys', (route) =>
    route.fulfill({ json: [] }),
  )
}

export const test = base.extend<Options>({
  server: ['connected', { option: true }],
  storedGlass: [null, { option: true }],
  storedScheme: [null, { option: true }],
  account: ['user', { option: true }],
  boards: ['some', { option: true }],
  // eslint-disable-next-line no-empty-pattern
  boardServer: async ({}, provide) => {
    await provide(new BoardServer())
  },

  page: async (
    { page, server, storedGlass, storedScheme, account, boards, boardServer },
    provide,
  ) => {
    await mockBackend(page, { server, account, boards, boardServer })
    if (storedScheme) {
      await page.addInitScript(
        ([key, value]) => localStorage.setItem(key, value),
        ['boardcraft.appearance.scheme', storedScheme] as const,
      )
    }
    if (storedGlass) {
      // Once per tab, so that a reload keeps what the test changed since.
      await page.addInitScript(
        ([key, value]) => {
          if (sessionStorage.getItem('e2e-seeded')) return
          sessionStorage.setItem('e2e-seeded', '1')
          localStorage.setItem(key, value)
        },
        [GLASS_STORAGE_KEY, storedGlass] as const,
      )
    }
    await provide(page)
  },
})

export { expect }

/** The state the styles react to: the `data-glass` attribute of the document. */
export function glassAttribute(page: Page) {
  return page.evaluate(() => document.documentElement.dataset.glass)
}

export function storedGlassChoice(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), GLASS_STORAGE_KEY)
}

// One DevTools session per page, kept open: what it emulates ends when it closes.
const sessions = new WeakMap<Page, Promise<CDPSession>>()

/**
 * Only Chromium has DevTools sessions; a test that needs one is skipped in
 * Firefox and WebKit (#3).
 */
function devtools(page: Page) {
  test.skip(
    page.context().browser()?.browserType().name() !== 'chromium',
    'Needs a Chromium DevTools session',
  )
  if (!sessions.has(page)) {
    sessions.set(page, page.context().newCDPSession(page))
  }
  return sessions.get(page)!
}

/** Makes the browser report (or stop reporting) the system's wish for reduced transparency. */
export async function emulateReducedTransparency(page: Page, reduced: boolean) {
  const session = await devtools(page)
  await session.send('Emulation.setEmulatedMedia', {
    features: reduced
      ? [{ name: 'prefers-reduced-transparency', value: 'reduce' }]
      : [],
  })
}

/** Makes the browser treat an element as being pressed, without a pointer. */
export async function forcePressed(
  page: Page,
  selector: string,
  pressed: boolean,
) {
  const session = await devtools(page)
  await session.send('DOM.enable')
  await session.send('CSS.enable')
  const { root } = await session.send('DOM.getDocument')
  const { nodeId } = await session.send('DOM.querySelector', {
    nodeId: root.nodeId,
    selector,
  })
  await session.send('CSS.forcePseudoState', {
    nodeId,
    forcedPseudoClasses: pressed ? ['active'] : [],
  })
}

/** Waits until no transition or animation is running any more. */
export async function settled(page: Page) {
  await page.waitForFunction(() =>
    document.getAnimations().every((a) => a.playState !== 'running'),
  )
}

/** What has the focus shows it: a solid outline around it. */
export async function expectFocusRing(locator: Locator) {
  await expect(locator).toHaveCSS('outline-style', 'solid')
  await expect(locator).not.toHaveCSS('outline-width', '0px')
}

export function css(locator: Locator, property: string) {
  return locator.evaluate(
    (element, name) => getComputedStyle(element).getPropertyValue(name),
    property,
  )
}

/** Scale and rotation (in degrees) of an element's computed transform. */
export async function transformOf(locator: Locator) {
  const value = await css(locator, 'transform')
  if (value === 'none') return { scale: 1, rotation: 0, x: 0, y: 0 }
  const [a, b, , , x, y] = value
    .slice(value.indexOf('(') + 1, -1)
    .split(',')
    .map(Number)
  return {
    scale: Math.hypot(a, b),
    rotation: (Math.atan2(b, a) * 180) / Math.PI,
    x,
    y,
  }
}

export const sidebar = (page: Page) => page.getByRole('complementary')
export const mainContent = (page: Page) => page.getByRole('main')
export const mainNavigation = (page: Page) =>
  page.getByRole('navigation', { name: 'Main' })
/** The tile of a board in the overview. */
export const boardTile = (page: Page, name: string) =>
  page
    .getByRole('list', { name: 'Boards' })
    .getByRole('listitem')
    .filter({
      has: page.getByRole('link', { name: new RegExp(`^${name}`) }),
    })
export const glassSwitch = (page: Page) =>
  page.getByRole('switch', { name: 'Glass look' })
