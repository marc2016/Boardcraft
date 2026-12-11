import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { AccountRow } from '@/lib/api'
import { renderAppAt } from '@/test/render'
import { ADA, GRACE, refusal, server, type Call } from '@/test/server'

const ROWS: AccountRow[] = [
  {
    id: GRACE.id,
    email: GRACE.email,
    name: GRACE.name,
    admin: true,
    hasPassword: true,
    passkeys: 2,
    oidcConnected: false,
    emailConfirmed: true,
    createdAt: '2026-10-01T08:00:00Z',
    lastSignInAt: '2026-12-10T17:45:00Z',
  },
  {
    id: ADA.id,
    email: ADA.email,
    name: ADA.name,
    admin: false,
    hasPassword: false,
    passkeys: 0,
    oidcConnected: true,
    emailConfirmed: false,
    createdAt: '2026-11-15T12:00:00Z',
    lastSignInAt: null,
  },
]

const LINK = {
  url: 'https://boards.example.com/reset-password?token=the-secret-token',
  expiresAt: '2026-12-12T10:00:00Z',
}

beforeEach(() => {
  server.signedIn(GRACE, { oidc: { name: 'Example Corp' } })
  server.on('GET', '/api/admin/accounts', ROWS)
  server.on('GET', '/api/admin/settings', { registrationOpen: true })
})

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

  it('lists every account with its details', async () => {
    await renderAppAt('/admin')

    expect(
      await screen.findByRole('columnheader', { name: 'Last sign-in' }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(3)

    const grace = rowOf('Grace Hopper')
    expect(grace.getByRole('rowheader')).toHaveTextContent('Grace Hopper')
    expect(grace.getByRole('rowheader')).toHaveTextContent('Administrator')
    expect(grace.getByRole('rowheader')).toHaveTextContent('grace@example.com')
    const graceCells = grace
      .getAllByRole('cell')
      .map((cell) => cell.textContent)
    expect(graceCells[0]).toBe('Password, 2 passkeys')
    expect(graceCells[1]).toBe('Yes')
    expect(graceCells[2]).toMatch(/2026/)
    expect(graceCells[3]).toMatch(/2026/)

    const ada = rowOf('Ada Lovelace')
    expect(ada.getByRole('rowheader')).not.toHaveTextContent('Administrator')
    const adaCells = ada.getAllByRole('cell').map((cell) => cell.textContent)
    expect(adaCells.slice(0, 2)).toEqual(['Example Corp', 'No'])
    expect(adaCells[3]).toBe('Never')
  })

  it('generates a password reset link, shows it once and can copy it', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { ...navigator, clipboard: { writeText } })
    server.on('POST', `/api/admin/accounts/${ADA.id}/password-reset-link`, LINK)
    await renderAppAt('/admin')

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

  it('shows whether registration is open and closes it', async () => {
    server.on('PUT', '/api/admin/settings', (call: Call) => {
      const settings = call.body as { registrationOpen: boolean }
      server.session = {
        ...server.session,
        registrationOpen: settings.registrationOpen,
      }
      return settings
    })
    await renderAppAt('/admin')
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

  it('says so when a change could not be saved, and keeps the state', async () => {
    server.on('PUT', '/api/admin/settings', () => refusal(503, 'unreachable'))
    await renderAppAt('/admin')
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
