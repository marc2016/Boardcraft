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
export async function mockAdministration(page: Page) {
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
  await page.route(/\/api\/admin\/accounts(\/.*)?$/, (route) => {
    const request = route.request()
    const method = request.method()
    const url = new URL(request.url())
    const [id] = url.pathname.split('/').slice(4)
    if (id === undefined) {
      return route.fulfill({ json: rows })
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
