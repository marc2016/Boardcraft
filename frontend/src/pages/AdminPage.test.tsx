import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AccountRow } from '@/lib/api'
import { MIRO_IMPORT_SHOWN_KEY } from '@/boards/miroImport'
import { renderAppAt } from '@/test/render'
import { ADA, GRACE, refusal, server, type Call } from '@/test/server'

const ROWS: AccountRow[] = [
  {
    id: GRACE.id,
    email: GRACE.email,
    name: GRACE.name,
    admin: true,
    disabled: false,
    hasPassword: true,
    passkeys: 2,
    oidcConnected: false,
    emailConfirmed: true,
    ownedBoards: 0,
    createdAt: '2026-10-01T08:00:00Z',
    lastSignInAt: '2026-12-10T17:45:00Z',
  },
  {
    id: ADA.id,
    email: ADA.email,
    name: ADA.name,
    admin: false,
    disabled: false,
    hasPassword: false,
    passkeys: 0,
    oidcConnected: true,
    emailConfirmed: false,
    ownedBoards: 2,
    createdAt: '2026-11-15T12:00:00Z',
    lastSignInAt: null,
  },
]

const LINK = {
  url: 'https://boards.example.com/reset-password?token=the-secret-token',
  expiresAt: '2026-12-12T10:00:00Z',
}

const COCKPIT = {
  now: '2026-12-14T10:00:00Z',
  answeredBy: 'i-1',
  totals: { people: 2, guests: 0, connections: 3, boards: 1, accounts: 2 },
  instances: [
    {
      id: 'i-1',
      name: 'web-1',
      version: '0.2.0',
      startedAt: '2026-12-14T08:00:00Z',
      lastSeen: '2026-12-14T10:00:00Z',
      reachable: true,
      connections: 3,
      people: 2,
      guests: 0,
      boards: 1,
      heapUsed: 200 * 1024 * 1024,
      heapMax: 512 * 1024 * 1024,
      poolActive: 1,
      poolMax: 10,
    },
  ],
  history: [],
}

/** The answer of the server for one page holding these accounts. */
function pageOf(rows: readonly unknown[]) {
  return { accounts: rows, total: rows.length, all: rows.length }
}

beforeEach(() => {
  server.signedIn(GRACE, { oidc: { name: 'Example Corp' } })
  server.on('GET', '/api/admin/accounts', pageOf(ROWS))
  server.on('GET', '/api/admin/settings', { registrationOpen: true })
  server.on('GET', '/api/admin/cockpit', COCKPIT)
})

/** Ada with the administrator role, for tests in which she acts on Grace. */
const ADA_AS_ADMIN = { ...ADA, admin: true }

/** Opens the menu in the row of an account and chooses an entry. */
async function chooseAction(name: string, entry: string) {
  await userEvent.click(
    await screen.findByRole('button', { name: `More actions for ${name}` }),
  )
  await userEvent.click(await screen.findByRole('menuitem', { name: entry }))
}

function rowOf(name: string) {
  return within(screen.getByRole('row', { name: new RegExp(name) }))
}

describe('administration page', () => {
  it('shows "Page not found" to a person who is not an administrator', async () => {
    server.signedIn(ADA)

    await renderAppAt('/admin')

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { name: 'Administration' }),
    ).not.toBeInTheDocument()
    expect(server.requests('GET', '/api/admin/accounts')).toHaveLength(0)
  })

  it('splits the administration into sections, each with its own address', async () => {
    await renderAppAt('/admin')

    const sections = screen.getByRole('navigation', {
      name: 'Sections of the administration',
    })
    expect(
      within(sections)
        .getAllByRole('link')
        .map((link) => link.textContent),
    ).toEqual(['Overview', 'Accounts', 'Settings', 'Features', 'Log'])
    expect(
      within(sections).getByRole('link', { name: 'Overview' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      await screen.findByRole('region', { name: 'Server' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Accounts' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      within(sections).getByRole('link', { name: 'Accounts' }),
    )

    expect(
      within(sections).getByRole('link', { name: 'Accounts' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      await screen.findByRole('region', { name: 'Accounts' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('region', { name: 'Server' }),
    ).not.toBeInTheDocument()

    await userEvent.click(
      within(sections).getByRole('link', { name: 'Settings' }),
    )

    expect(
      await screen.findByRole('region', { name: 'Registration' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('region', { name: 'Sticky notes' }),
    ).toBeInTheDocument()
  })

  it('shows "Page not found" for an unknown section', async () => {
    await renderAppAt('/admin/nothing')

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
  })

  it('shows the load of the server, counts only', async () => {
    renderAppAt('/admin')

    const cockpit = await screen.findByRole('region', { name: 'Server' })
    const instance = await within(cockpit).findByRole('listitem', {
      name: 'web-1',
    })
    expect(within(instance).getByText('Running')).toBeInTheDocument()
    expect(
      within(instance).getByRole('meter', { name: 'Memory' }),
    ).toHaveAttribute('aria-valuetext', '200 MB of 512 MB')
    expect(
      within(cockpit).getByText('The history fills up once a minute.'),
    ).toBeInTheDocument()
    expect(
      within(cockpit).getByText('Browser tabs on boards'),
    ).toBeInTheDocument()
    expect(server.requests('GET', '/api/admin/cockpit').length).toBeGreaterThan(
      0,
    )
  })

  it('lists every account with its details', async () => {
    await renderAppAt('/admin/accounts')

    expect(
      await screen.findByRole('columnheader', { name: 'Last sign-in' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)

    const grace = rowOf('Grace Hopper')
    expect(grace.getByRole('rowheader')).toHaveTextContent('Grace Hopper')
    expect(grace.getByRole('rowheader')).toHaveTextContent('Administrator')
    expect(grace.getByRole('rowheader')).toHaveTextContent('grace@example.com')
    // The first cell holds the checkbox to select the account.
    const graceCells = grace
      .getAllByRole('cell')
      .slice(1)
      .map((cell) => cell.textContent)
    expect(graceCells[0]).toBe('Password, 2 passkeys')
    expect(graceCells[1]).toBe('Yes')
    expect(graceCells[2]).toBe('0')
    expect(graceCells[3]).toMatch(/2026/)
    expect(graceCells[4]).toMatch(/2026/)

    const ada = rowOf('Ada Lovelace')
    expect(ada.getByRole('rowheader')).not.toHaveTextContent('Administrator')
    const adaCells = ada
      .getAllByRole('cell')
      .slice(1)
      .map((cell) => cell.textContent)
    expect(adaCells.slice(0, 3)).toEqual(['Example Corp', 'No', '2'])
    expect(adaCells[4]).toBe('Never')
  })

  it('generates a password reset link, shows it once and can copy it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    server.on('POST', `/api/admin/accounts/${ADA.id}/password-reset-link`, LINK)
    await renderAppAt('/admin/accounts')

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Password reset link for Ada Lovelace',
      }),
    )
    const dialog = within(
      await screen.findByRole('dialog', {
        name: 'Password reset link for Ada Lovelace',
      }),
    )
    expect(
      server.requests(
        'POST',
        `/api/admin/accounts/${ADA.id}/password-reset-link`,
      ),
    ).toHaveLength(0)
    await userEvent.click(dialog.getByRole('button', { name: 'Generate link' }))

    expect(
      await dialog.findByRole('textbox', { name: 'Password reset link' }),
    ).toHaveValue(LINK.url)
    expect(dialog.getByText(/valid until .*2026/)).toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Copy' }))
    expect(writeText).toHaveBeenCalledWith(LINK.url)
    expect(
      await dialog.findByRole('button', { name: 'Copied' }),
    ).toBeInTheDocument()

    await userEvent.click(dialog.getByRole('button', { name: 'Close' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(screen.queryByDisplayValue(LINK.url)).not.toBeInTheDocument()

    // Opening the dialog again asks again instead of showing the earlier link.
    await userEvent.click(
      screen.getByRole('button', {
        name: 'Password reset link for Ada Lovelace',
      }),
    )
    expect(
      await screen.findByRole('button', { name: 'Generate link' }),
    ).toBeInTheDocument()
    expect(screen.queryByDisplayValue(LINK.url)).not.toBeInTheDocument()
  })

  it('offers nothing but the reset link for the own account', async () => {
    await renderAppAt('/admin/accounts')

    expect(
      await screen.findByRole('button', {
        name: 'Password reset link for Grace Hopper',
      }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'More actions for Ada Lovelace' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'More actions for Grace Hopper' }),
    ).not.toBeInTheDocument()
  })

  it('disables an account, marks it and enables it again', async () => {
    let rows = ROWS
    server.on('GET', '/api/admin/accounts', () => pageOf(rows))
    server.on('PUT', `/api/admin/accounts/${ADA.id}/disabled`, (call: Call) => {
      const changed = { ...ROWS[1], ...(call.body as object) }
      rows = [ROWS[0], changed]
      return changed
    })
    await renderAppAt('/admin/accounts')

    await chooseAction('Ada Lovelace', 'Disable account')

    await waitFor(() =>
      expect(rowOf('Ada Lovelace').getByRole('rowheader')).toHaveTextContent(
        'Disabled',
      ),
    )
    expect(
      server.requests('PUT', `/api/admin/accounts/${ADA.id}/disabled`)[0].body,
    ).toEqual({ disabled: true })
    expect(rowOf('Grace Hopper').getByRole('rowheader')).not.toHaveTextContent(
      'Disabled',
    )

    await chooseAction('Ada Lovelace', 'Enable account')

    await waitFor(() =>
      expect(
        rowOf('Ada Lovelace').getByRole('rowheader'),
      ).not.toHaveTextContent('Disabled'),
    )
    expect(
      server.requests('PUT', `/api/admin/accounts/${ADA.id}/disabled`)[1].body,
    ).toEqual({ disabled: false })
  })

  it('makes an account an administrator and takes the role away again', async () => {
    let rows = ROWS
    server.on('GET', '/api/admin/accounts', () => pageOf(rows))
    server.on('PUT', `/api/admin/accounts/${ADA.id}/admin`, (call: Call) => {
      const changed = { ...ROWS[1], ...(call.body as object) }
      rows = [ROWS[0], changed]
      return changed
    })
    await renderAppAt('/admin/accounts')

    await chooseAction('Ada Lovelace', 'Make administrator')

    await waitFor(() =>
      expect(rowOf('Ada Lovelace').getByRole('rowheader')).toHaveTextContent(
        'Administrator',
      ),
    )

    await chooseAction('Ada Lovelace', 'Remove administrator role')

    await waitFor(() =>
      expect(
        rowOf('Ada Lovelace').getByRole('rowheader'),
      ).not.toHaveTextContent('Administrator'),
    )
    expect(
      server
        .requests('PUT', `/api/admin/accounts/${ADA.id}/admin`)
        .map((call) => call.body),
    ).toEqual([{ admin: true }, { admin: false }])
  })

  it('says so when an action was refused', async () => {
    server.on('PUT', `/api/admin/accounts/${ADA.id}/disabled`, () =>
      refusal(409, 'own_account', 'No.'),
    )
    await renderAppAt('/admin/accounts')

    await chooseAction('Ada Lovelace', 'Disable account')

    expect(
      await within(screen.getByRole('region', { name: 'Accounts' })).findByRole(
        'alert',
      ),
    ).toHaveTextContent('This cannot be done to your own account.')
  })

  it('asks what happens to the boards before deleting an account that owns some', async () => {
    let rows = ROWS
    server.on('GET', '/api/admin/accounts', () => pageOf(rows))
    const taken = `/api/admin/accounts/${ADA.id}?boards=transfer`
    server.on('DELETE', `/api/admin/accounts/${ADA.id}`, () => {
      rows = [ROWS[0]]
    })
    await renderAppAt('/admin/accounts')

    await chooseAction('Ada Lovelace', 'Delete account…')

    const dialog = within(
      await screen.findByRole('dialog', {
        name: 'Delete the account of Ada Lovelace?',
      }),
    )
    expect(dialog.getByText(/ada@example.com/)).toBeInTheDocument()
    expect(dialog.getByRole('group')).toHaveTextContent(
      'This account owns 2 boards.',
    )
    expect(
      dialog.getByRole('radio', { name: 'Take over the boards' }),
    ).toBeChecked()
    expect(
      dialog.getByRole('radio', { name: 'Delete the boards' }),
    ).not.toBeChecked()
    expect(server.requests('DELETE', taken)).toHaveLength(0)

    await userEvent.click(
      dialog.getByRole('button', { name: 'Delete account' }),
    )

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(server.requests('DELETE', taken)).toHaveLength(1)
    expect(screen.getAllByRole('row')).toHaveLength(2)
  })

  it('deletes the boards with the account when that is chosen', async () => {
    const gone = `/api/admin/accounts/${ADA.id}?boards=delete`
    server.on('DELETE', `/api/admin/accounts/${ADA.id}`, () => undefined)
    await renderAppAt('/admin/accounts')
    await chooseAction('Ada Lovelace', 'Delete account…')
    const dialog = within(await screen.findByRole('dialog'))

    await userEvent.click(
      dialog.getByRole('radio', { name: 'Delete the boards' }),
    )
    await userEvent.click(
      dialog.getByRole('button', { name: 'Delete account' }),
    )

    await waitFor(() => expect(server.requests('DELETE', gone)).toHaveLength(1))
  })

  it('does not ask about boards for an account that owns none, and can be cancelled', async () => {
    server.signedIn(ADA_AS_ADMIN, { oidc: { name: 'Example Corp' } })
    const plain = `/api/admin/accounts/${GRACE.id}`
    server.on('DELETE', plain, () => undefined)
    await renderAppAt('/admin/accounts')

    await chooseAction('Grace Hopper', 'Delete account…')
    let dialog = within(await screen.findByRole('dialog'))
    expect(dialog.queryByRole('radio')).not.toBeInTheDocument()
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(server.requests('DELETE', plain)).toHaveLength(0)

    await chooseAction('Grace Hopper', 'Delete account…')
    dialog = within(await screen.findByRole('dialog'))
    await userEvent.click(
      dialog.getByRole('button', { name: 'Delete account' }),
    )

    await waitFor(() =>
      expect(server.requests('DELETE', plain)).toHaveLength(1),
    )
  })

  it('keeps the dialog open and says why when deleting was refused', async () => {
    server.on('DELETE', `/api/admin/accounts/${ADA.id}`, () =>
      refusal(503, 'unreachable'),
    )
    await renderAppAt('/admin/accounts')
    await chooseAction('Ada Lovelace', 'Delete account…')
    const dialog = within(await screen.findByRole('dialog'))

    await userEvent.click(
      dialog.getByRole('button', { name: 'Delete account' }),
    )

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Server not reachable',
    )
  })

  it('shows whether registration is open and closes it', async () => {
    server.on('PUT', '/api/admin/settings', (call: Call) => {
      const settings = call.body as { registrationOpen: boolean }
      server.session = {
        ...server.session,
        registrationOpen: settings.registrationOpen,
      }
      return settings
    })
    await renderAppAt('/admin/settings')
    const control = screen.getByRole('switch', { name: 'Open registration' })
    await waitFor(() => expect(control).toBeChecked())

    await userEvent.click(control)

    await waitFor(() => expect(control).not.toBeChecked())
    expect(server.requests('PUT', '/api/admin/settings')[0].body).toEqual({
      registrationOpen: false,
    })

    await userEvent.click(control)

    await waitFor(() => expect(control).toBeChecked())
    expect(server.requests('PUT', '/api/admin/settings')[1].body).toEqual({
      registrationOpen: true,
    })
  })

  it('hides the switch for the import from Miro for now', async () => {
    await renderAppAt('/admin/features')
    await screen.findByRole('region', { name: 'Assistants (MCP)' })
    await waitFor(() =>
      expect(server.requests('GET', '/api/admin/settings')).not.toHaveLength(0),
    )

    expect(
      screen.queryByRole('switch', { name: 'Allow importing from Miro' }),
    ).not.toBeInTheDocument()
  })

  it('switches the import from Miro off and says whether Miro can be connected', async () => {
    localStorage.setItem(MIRO_IMPORT_SHOWN_KEY, 'on')
    server.on('GET', '/api/admin/settings', {
      registrationOpen: true,
      miroImport: true,
      miroConnect: false,
    })
    server.on('PUT', '/api/admin/settings', (call: Call) => ({
      registrationOpen: true,
      miroConnect: false,
      ...(call.body as object),
    }))
    await renderAppAt('/admin/features')
    const control = screen.getByRole('switch', {
      name: 'Allow importing from Miro',
    })
    await waitFor(() => expect(control).toBeChecked())
    expect(screen.getByText(/No Miro app is set up\./)).toBeInTheDocument()

    await userEvent.click(control)

    await waitFor(() => expect(control).not.toBeChecked())
    expect(server.requests('PUT', '/api/admin/settings')[0].body).toEqual({
      miroImport: false,
    })
  })

  it('hides the disposable email domains for a server without them', async () => {
    await renderAppAt('/admin/settings')
    await screen.findByRole('switch', { name: 'Open registration' })

    expect(
      screen.queryByRole('textbox', { name: 'Also block these domains' }),
    ).not.toBeInTheDocument()
  })

  it('saves the blocked and allowed email domains, one per line', async () => {
    server.on('GET', '/api/admin/settings', {
      registrationOpen: true,
      blockedEmailDomains: ['spam.example'],
      allowedEmailDomains: [],
      listedEmailDomains: 11752,
    })
    server.on('PUT', '/api/admin/settings', (call: Call) => ({
      registrationOpen: true,
      listedEmailDomains: 11752,
      ...(call.body as object),
    }))
    await renderAppAt('/admin/settings')
    const blocked = await screen.findByRole('textbox', {
      name: 'Also block these domains',
    })
    expect(blocked).toHaveValue('spam.example')
    expect(
      screen.getByText(/holds 11,752 domains and is updated daily/),
    ).toBeInTheDocument()
    const save = within(
      screen.getByRole('region', { name: 'Disposable email addresses' }),
    ).getByRole('button', { name: 'Save' })
    expect(save).toBeDisabled()

    await userEvent.type(blocked, '\n  junk.example  \n')
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Allow these domains' }),
      'mailinator.com',
    )
    await userEvent.click(save)

    await waitFor(() =>
      expect(server.requests('PUT', '/api/admin/settings')[0].body).toEqual({
        blockedEmailDomains: ['spam.example', 'junk.example'],
        allowedEmailDomains: ['mailinator.com'],
      }),
    )
    expect(await screen.findByText('Saved')).toBeInTheDocument()
    expect(blocked).toHaveValue('spam.example\njunk.example')
  })

  it('says so when a change could not be saved, and keeps the state', async () => {
    server.on('PUT', '/api/admin/settings', () => refusal(503, 'unreachable'))
    await renderAppAt('/admin/settings')
    const control = screen.getByRole('switch', { name: 'Open registration' })
    await waitFor(() => expect(control).toBeChecked())

    await userEvent.click(control)

    expect(
      await within(
        screen.getByRole('region', { name: 'Registration' }),
      ).findByRole('alert'),
    ).toHaveTextContent('Server not reachable')
    expect(control).toBeChecked()
  })
})

describe('administration page on a narrow screen', () => {
  it('shows each account as a card with its details and actions', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      DOMRect.fromRect({ width: 360, height: 600 }),
    )
    server.signedIn(ADA_AS_ADMIN)

    await renderAppAt('/admin/accounts')

    const list = await screen.findByRole('list', { name: 'Accounts' })
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    const grace = within(
      within(list).getByRole('listitem', { name: 'Grace Hopper' }),
    )
    expect(grace.getByText('Administrator')).toBeInTheDocument()
    expect(grace.getByText('Password, 2 passkeys')).toBeInTheDocument()
    expect(
      grace.getByRole('button', {
        name: 'Password reset link for Grace Hopper',
      }),
    ).toBeInTheDocument()
    expect(
      grace.getByRole('button', { name: 'More actions for Grace Hopper' }),
    ).toBeInTheDocument()
  })
})
