import type { Page } from '@playwright/test'

import { ada, grace } from './fixtures'

/** An account as the administration lists it. */
export interface Row {
  id: string
  email: string
  name: string
  admin: boolean
  disabled: boolean
  hasPassword: boolean
  passkeys: number
  oidcConnected: boolean
  emailConfirmed: boolean
  ownedBoards: number
  createdAt: string
  lastSignInAt: string | null
  sessions: number
}

function row(
  person: { id: string; name: string },
  email: string,
  changes: Partial<Row>,
): Row {
  return {
    id: person.id,
    name: person.name,
    email,
    admin: false,
    disabled: false,
    hasPassword: true,
    passkeys: 0,
    oidcConnected: false,
    emailConfirmed: true,
    ownedBoards: 0,
    createdAt: '2026-10-01T08:00:00Z',
    lastSignInAt: '2026-12-10T17:45:00Z',
    sessions: 0,
    ...changes,
  }
}

/**
 * Stands in for the administration API: Ada, who is signed in, is the
 * administrator; Grace owns three boards and Linus none. Changes are kept, and
 * the requests that changed something are recorded.
 */
export async function mockAdministration(
  page: Page,
  { more = 0 }: { more?: number } = {},
) {
  let rows: Row[] = [
    row(ada, ada.email, { admin: true, passkeys: 1, ownedBoards: 4 }),
    row(grace, 'grace@example.com', { ownedBoards: 3, sessions: 2 }),
    row({ id: 'a-linus', name: 'Linus Torvalds' }, 'linus@example.com', {
      lastSignInAt: null,
      passkeys: 2,
      oidcConnected: true,
      emailConfirmed: false,
    }),
  ]
  for (let index = 1; index <= more; index++) {
    const number = String(index).padStart(3, '0')
    rows.push(
      row(
        { id: `a-extra-${number}`, name: `Extra ${number}` },
        `extra${number}@example.com`,
        {},
      ),
    )
  }
  const changes: string[] = []
  const passkeys = new Map([
    [
      'a-linus',
      [
        {
          id: 'pk-phone',
          name: 'Phone',
          createdAt: '2026-11-01T08:00:00Z',
          lastUsedAt: null,
        },
        {
          id: 'pk-laptop',
          name: 'Laptop',
          createdAt: '2026-11-02T08:00:00Z',
          lastUsedAt: null,
        },
      ],
    ],
  ])

  let cockpitCalls = 0
  await page.route('**/api/admin/cockpit', (route) => {
    cockpitCalls++
    return route.fulfill({ json: cockpitFor(cockpitCalls) })
  })
  let settings = { registrationOpen: true, noteSize: 144 }
  await page.route(/\/api\/admin\/log(\?.*)?$/, (route) =>
    route.fulfill({
      json: [
        {
          id: 2,
          at: '2026-12-12T20:00:00Z',
          actorId: 'admin',
          actorName: 'Ada Lovelace (ada@example.com)',
          action: 'deleted',
          targetId: 'grace',
          targetName: 'Grace Hopper (grace@example.com)',
          details: { boards: 2, choice: 'transfer' },
        },
        {
          id: 1,
          at: '2026-12-12T19:00:00Z',
          actorId: 'admin',
          actorName: 'Ada Lovelace (ada@example.com)',
          action: 'settings',
          targetId: null,
          targetName: null,
          details: { registrationOpen: false },
        },
      ],
    }),
  )
  await page.route('**/api/admin/settings', (route) => {
    const request = route.request()
    if (request.method() === 'PUT') {
      changes.push(`PUT settings ${request.postData()}`)
      settings = { ...settings, ...(request.postDataJSON() as object) }
    }
    return route.fulfill({ json: settings })
  })
  // The AI assistant on boards (#143): the key is kept as its last four characters, as the server shows it.
  let assistant = {
    enabled: true,
    boardKeys: true,
    forAllBoards: true,
    dailyLimit: 50,
    encryption: true,
    key: null as object | null,
    month: { requests: 1234, inputTokens: 5600000, outputTokens: 78000 },
  }
  const models = {
    models: ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'],
    suggested: 'claude-opus-5-5',
  }
  await page.route(/\/api\/admin\/assistant(\/.*)?$/, (route) => {
    const request = route.request()
    const part = new URL(request.url()).pathname.split('/').slice(4).join('/')
    const body = (request.postDataJSON() ?? {}) as Record<string, string>
    if (part === 'key/check' || part === 'models') {
      return body.key === 'wrong'
        ? route.fulfill({
            status: 400,
            json: { code: 'key_refused', message: 'The key is refused.' },
          })
        : route.fulfill({ json: models })
    }
    if (part === 'key' && request.method() === 'PUT') {
      changes.push(`PUT assistant key ${body.provider} ${body.model}`)
      assistant = {
        ...assistant,
        key: {
          provider: body.provider,
          address: body.address ?? null,
          model: body.model,
          lastFour: body.key.slice(-4),
        },
      }
    } else if (part === 'key') {
      changes.push('DELETE assistant key')
      assistant = { ...assistant, key: null }
    } else if (part === 'model') {
      changes.push(`PUT assistant model ${body.model}`)
      assistant = { ...assistant, key: { ...assistant.key, model: body.model } }
    } else if (request.method() === 'PUT') {
      changes.push(`PUT assistant ${request.postData()}`)
      assistant = { ...assistant, ...body }
    }
    return route.fulfill({ json: assistant })
  })
  await page.route(/\/api\/admin\/accounts(\/[^?]*)?(\?.*)?$/, (route) => {
    const request = route.request()
    const method = request.method()
    const url = new URL(request.url())
    const [id] = url.pathname.split('/').slice(4)
    if (id === undefined && method === 'POST') {
      const body = request.postDataJSON() as {
        email: string
        name: string
        language: string
      }
      changes.push(`POST accounts ${body.email} ${body.language}`)
      const created = row(
        { id: `a-new-${rows.length}`, name: body.name },
        body.email,
        {
          hasPassword: false,
          lastSignInAt: null,
        },
      )
      rows.push(created)
      return route.fulfill({
        status: 201,
        json: {
          account: created,
          emailed: false,
          link: {
            url: 'http://localhost/reset-password?welcome=1&token=t0ken',
            expiresAt: '2026-12-20T10:00:00Z',
          },
        },
      })
    }
    if (id === undefined) {
      return route.fulfill({ json: findAccounts(rows, url.searchParams) })
    }
    const part = url.pathname.split('/').slice(5)
    if (part.length === 0 && method === 'GET') {
      const found = rows.find((entry) => entry.id === id)
      if (found === undefined) {
        return route.fulfill({
          status: 404,
          json: { code: 'not_found', message: 'Not found.' },
        })
      }
      return route.fulfill({
        json: {
          account: found,
          boards:
            id === grace.id
              ? [
                  {
                    name: 'Launch plan',
                    elements: 42,
                    members: 3,
                    lastEditedAt: '2026-12-11T09:00:00Z',
                    inBin: false,
                  },
                  {
                    name: 'Old ideas',
                    elements: 1,
                    members: 1,
                    lastEditedAt: '2026-11-02T09:00:00Z',
                    inBin: true,
                  },
                ]
              : [],
          signIns:
            id === grace.id
              ? [
                  {
                    at: '2026-12-12T08:30:00Z',
                    method: 'passkey',
                    device: 'Safari on iOS',
                  },
                  {
                    at: '2026-12-10T17:45:00Z',
                    method: 'password',
                    device: '',
                  },
                ]
              : [],
        },
      })
    }
    if (part[0] === 'passkeys' && method === 'GET') {
      return route.fulfill({ json: passkeys.get(id) ?? [] })
    }
    changes.push(
      `${method} ${url.pathname.split('/').slice(4).join('/')}${url.search}`,
    )
    const owner = rows.find((entry) => entry.id === id)!
    if (part[0] === 'passkeys') {
      passkeys.set(
        id,
        (passkeys.get(id) ?? []).filter((passkey) => passkey.id !== part[1]),
      )
      owner.passkeys = passkeys.get(id)!.length
      return route.fulfill({ json: owner })
    }
    if (part[0] === 'oidc') {
      owner.oidcConnected = false
      return route.fulfill({ json: owner })
    }
    if (method === 'PATCH') {
      const edit = request.postDataJSON() as {
        name?: string
        email?: string
        emailConfirmed?: boolean
      }
      owner.name = edit.name ?? owner.name
      if (edit.email !== undefined) {
        owner.email = edit.email
        owner.emailConfirmed = false
      }
      owner.emailConfirmed =
        edit.emailConfirmed === true || owner.emailConfirmed
      return route.fulfill({ json: owner })
    }
    if (method === 'DELETE') {
      rows = rows.filter((entry) => entry.id !== id)
      return route.fulfill({ status: 204 })
    }
    const found = rows.find((entry) => entry.id === id)!
    if (url.pathname.endsWith('/sign-out')) {
      found.sessions = 0
      return route.fulfill({ json: found })
    }
    Object.assign(found, request.postDataJSON() as Partial<Row>)
    return route.fulfill({ json: found })
  })
  return { changes }
}

/** Searches, filters, sorts and pages as the server does. */
function findAccounts(rows: Row[], params: URLSearchParams) {
  const needle = (params.get('query') ?? '').trim().toLowerCase()
  const filter = params.get('filter') ?? 'all'
  const order = params.get('order') ?? 'name'
  const offset = Number(params.get('offset') ?? 0)
  const limit = Number(params.get('limit') ?? 50)
  const matches: Record<string, (row: Row) => boolean> = {
    all: () => true,
    admins: (row) => row.admin,
    disabled: (row) => row.disabled,
    unconfirmed: (row) => !row.emailConfirmed,
    'never-signed-in': (row) => row.lastSignInAt === null,
    'signed-in-now': (row) => row.sessions > 0,
    password: (row) => row.hasPassword,
    passkey: (row) => row.passkeys > 0,
    oidc: (row) => row.oidcConnected,
  }
  const byName = (a: Row, b: Row) =>
    a.name.toLowerCase().localeCompare(b.name.toLowerCase()) ||
    a.email.localeCompare(b.email)
  const newest = (a: string | null, b: string | null) =>
    a === b ? 0 : a === null ? 1 : b === null ? -1 : b.localeCompare(a)
  const compare: Record<string, (a: Row, b: Row) => number> = {
    name: byName,
    'last-sign-in': (a, b) =>
      newest(a.lastSignInAt, b.lastSignInAt) || byName(a, b),
    created: (a, b) => newest(a.createdAt, b.createdAt) || byName(a, b),
    boards: (a, b) => b.ownedBoards - a.ownedBoards || byName(a, b),
  }
  const found = rows
    .filter(
      (row) =>
        matches[filter](row) &&
        (needle === '' ||
          row.name.toLowerCase().includes(needle) ||
          row.email.toLowerCase().includes(needle)),
    )
    .sort(compare[order])
  return {
    accounts: found.slice(offset, offset + limit),
    total: found.length,
    all: rows.length,
  }
}

/** The row of an account in the table of the administration, or its card on a narrow screen. */
export const accountRow = (page: Page, name: string) =>
  page
    .getByRole('row', { name: new RegExp(name) })
    .or(
      page
        .getByRole('list', { name: 'Accounts' })
        .getByRole('listitem', { name }),
    )

/** Opens the menu of an account and chooses an entry. */
export async function chooseAccountAction(
  page: Page,
  name: string,
  entry: string,
) {
  await page.getByRole('button', { name: `More actions for ${name}` }).click()
  await page.getByRole('menuitem', { name: entry }).click()
}

/**
 * What the cockpit answers on the n-th request: this instance and one that stopped
 * reporting; from the second request on, one more person is online.
 */
export function cockpitFor(call: number) {
  const more = call > 1 ? 1 : 0
  return {
    now: '2026-12-14T10:00:00Z',
    answeredBy: 'i-web-1',
    totals: {
      people: 12 + more,
      guests: 3,
      connections: 15 + more,
      boards: 4,
      accounts: 230,
    },
    instances: [
      {
        id: 'i-web-1',
        name: 'boardcraft-web-1',
        version: '0.2.0',
        startedAt: '2026-12-13T08:00:00Z',
        lastSeen: '2026-12-14T10:00:00Z',
        reachable: true,
        connections: 15 + more,
        people: 12 + more,
        guests: 3,
        boards: 4,
        heapUsed: 300 * 1024 * 1024,
        heapMax: 1024 * 1024 * 1024,
        poolActive: 2,
        poolMax: 10,
      },
      {
        id: 'i-web-2',
        name: 'boardcraft-web-2',
        version: '0.1.0',
        startedAt: '2026-12-12T08:00:00Z',
        lastSeen: '2026-12-14T09:58:00Z',
        reachable: false,
        connections: 0,
        people: 0,
        guests: 0,
        boards: 0,
        heapUsed: 0,
        heapMax: -1,
        poolActive: null,
        poolMax: null,
      },
    ],
    history: Array.from({ length: 30 }, (_, index) => ({
      at: new Date(
        Date.parse('2026-12-14T09:30:00Z') + index * 60_000,
      ).toISOString(),
      connections: 10 + (index % 7),
      people: 8 + (index % 5),
      boards: 3,
    })),
  }
}
