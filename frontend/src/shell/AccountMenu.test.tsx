import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderAppAt } from '@/test/render'
import { GRACE, refusal, server } from '@/test/server'

function navigationEntries() {
  return within(screen.getByRole('navigation', { name: 'Main' }))
    .getAllByRole('link')
    .map((link) => link.textContent)
}

describe('navigation entries', () => {
  it('has no "Administration" entry for a person who is not an administrator', async () => {
    await renderAppAt('/')

    expect(navigationEntries()).toEqual([
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
      'Settings',
    ])
  })

  it('has an "Administration" entry for an administrator', async () => {
    server.signedIn(GRACE)
    server.on('GET', '/api/admin/accounts', { accounts: [], total: 0, all: 0 })
    server.on('GET', '/api/admin/settings', { registrationOpen: true })

    await renderAppAt('/')

    expect(navigationEntries()).toEqual([
      'All boards',
      'Recent',
      'Shared with me',
      'Trash',
      'Templates',
      'Settings',
      'Administration',
    ])
    await userEvent.click(screen.getByRole('link', { name: 'Administration' }))
    expect(
      screen.getByRole('link', { name: 'Administration' }),
    ).toHaveAttribute('aria-current', 'page')
    expect(
      screen.getByRole('heading', { level: 1, name: 'Administration' }),
    ).toBeInTheDocument()
  })
})

describe('account in the sidebar', () => {
  it('shows the display name and the initials at the foot of the sidebar', async () => {
    await renderAppAt('/settings')

    const account = within(screen.getByRole('complementary')).getByRole(
      'button',
      {
        name: 'Ada Lovelace, account',
      },
    )
    expect(account).toHaveTextContent('Ada Lovelace')
    expect(account).toHaveTextContent(/^Ada Lovelace$/)
    expect(account.querySelector('[data-slot="avatar"]')).toHaveAttribute(
      'data-initials',
      'AL',
    )
  })

  it('signs out from the menu and shows the sign-in page', async () => {
    await renderAppAt('/settings')

    await userEvent.click(
      screen.getByRole('button', { name: 'Ada Lovelace, account' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(server.requests('POST', '/api/auth/sign-out')).toHaveLength(1)
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('does not lead the next person to the page that was left', async () => {
    server.on('GET', '/api/admin/accounts', { accounts: [], total: 0, all: 0 })
    server.on('GET', '/api/admin/settings', { registrationOpen: true })
    server.on('POST', '/api/auth/sign-in', () => {
      server.signedIn(GRACE)
      return { account: GRACE }
    })
    await renderAppAt('/settings')
    await userEvent.click(
      screen.getByRole('button', { name: 'Ada Lovelace, account' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    )

    await userEvent.type(
      await screen.findByLabelText('Email address'),
      GRACE.email,
    )
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('heading', { name: 'All boards' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Grace Hopper, account' }),
    ).toBeInTheDocument()
  })

  it('can be opened and used with the keyboard', async () => {
    const user = userEvent.setup()
    await renderAppAt('/')

    screen.getByRole('button', { name: 'Ada Lovelace, account' }).focus()
    await user.keyboard('{Enter}')
    expect(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    ).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument()
  })

  it('leaves the person signed in when signing out did not work', async () => {
    server.on('POST', '/api/auth/sign-out', () => refusal(503, 'unreachable'))
    await renderAppAt('/settings')

    await userEvent.click(
      screen.getByRole('button', { name: 'Ada Lovelace, account' }),
    )
    await userEvent.click(
      await screen.findByRole('menuitem', { name: 'Sign out' }),
    )

    expect(
      screen.getByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
  })
})
