import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import type { Passkey } from '@/lib/api'
import { renderAppAt } from '@/test/render'
import { ADA, refusal, server, type Call } from '@/test/server'

const passkeys = vi.hoisted(() => ({
  supported: true,
  create: vi.fn(),
}))

vi.mock('@/lib/passkeys', () => ({
  passkeysSupported: () => passkeys.supported,
  getPasskey: vi.fn(),
  createPasskey: passkeys.create,
  passkeyCancelled: (error: unknown) =>
    error instanceof DOMException && error.name === 'NotAllowedError',
}))

beforeEach(() => {
  passkeys.supported = true
  passkeys.create.mockReset()
})

const LAPTOP: Passkey = {
  id: 'cGFzc2tleS0x',
  name: 'Laptop',
  createdAt: '2026-11-02T09:30:00Z',
  lastUsedAt: '2026-12-01T18:00:00Z',
}

function section(name: string) {
  return within(screen.getByRole('region', { name }))
}

describe('settings page', () => {
  it('has the sections "Profile", "Password", "Passkeys", "Language", "Appearance", "Toolbar", "Assistants and API", "About" and "Delete account"', async () => {
    await renderAppAt('/settings')

    expect(
      screen
        .getAllByRole('region')
        .map((region) => within(region).getByRole('heading').textContent),
    ).toEqual([
      'Profile',
      'Password',
      'Passkeys',
      'Language',
      'Appearance',
      'Toolbar',
      'Assistants and API',
      'About',
      'Delete account',
    ])
  })
})

describe('about', () => {
  it('shows the product and the version the server reports', async () => {
    await renderAppAt('/settings')

    const about = screen.getByRole('region', { name: 'About' })
    expect(about).toHaveTextContent('Boardcraft')
    expect(await within(about).findByText('1.2.3')).toBeInTheDocument()
    expect(within(about).getByText('abcdef1')).toBeInTheDocument()
  })
})

describe('profile', () => {
  it('saves a new display name and shows it in the sidebar at once', async () => {
    server.on('PATCH', '/api/account', (call: Call) => ({
      ...ADA,
      name: (call.body as { name: string }).name,
    }))
    await renderAppAt('/settings')
    const profile = section('Profile')
    expect(profile.getByLabelText('Name')).toHaveValue('Ada Lovelace')
    expect(profile.getByRole('button', { name: 'Save name' })).toBeDisabled()

    await userEvent.clear(profile.getByLabelText('Name'))
    await userEvent.type(profile.getByLabelText('Name'), 'Ada King')
    await userEvent.click(profile.getByRole('button', { name: 'Save name' }))

    expect(
      await profile.findByText('Your name has been saved.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ada King, account' }),
    ).toBeInTheDocument()
    expect(server.requests('PATCH', '/api/account')[0].body).toEqual({
      name: 'Ada King',
    })
  })

  it('changes the email address at once when no email is sent', async () => {
    server.on('POST', '/api/account/email', (call: Call) => ({
      account: { ...ADA, email: (call.body as { email: string }).email },
      confirmationRequired: false,
    }))
    await renderAppAt('/settings')
    const profile = section('Profile')

    await userEvent.clear(profile.getByLabelText('Email address'))
    await userEvent.type(
      profile.getByLabelText('Email address'),
      'ada@new.example',
    )
    await userEvent.type(
      profile.getByLabelText('Current password'),
      'correct horse',
    )
    await userEvent.click(
      profile.getByRole('button', { name: 'Change email address' }),
    )

    expect(
      await profile.findByText('Your email address has been changed.'),
    ).toBeInTheDocument()
    expect(profile.getByLabelText('Email address')).toHaveValue(
      'ada@new.example',
    )
    expect(profile.getByLabelText('Current password')).toHaveValue('')
    expect(server.requests('POST', '/api/account/email')[0].body).toEqual({
      email: 'ada@new.example',
      currentPassword: 'correct horse',
    })
  })

  it('keeps the old address until the new one is confirmed, when email is sent', async () => {
    server.signedIn(ADA, { emailDelivery: true })
    server.on('POST', '/api/account/email', {
      account: ADA,
      confirmationRequired: true,
    })
    await renderAppAt('/settings')
    const profile = section('Profile')

    await userEvent.clear(profile.getByLabelText('Email address'))
    await userEvent.type(
      profile.getByLabelText('Email address'),
      'ada@new.example',
    )
    await userEvent.type(
      profile.getByLabelText('Current password'),
      'correct horse',
    )
    await userEvent.click(
      profile.getByRole('button', { name: 'Change email address' }),
    )

    expect(await profile.findByRole('status')).toHaveTextContent(
      'We sent a link to ada@new.example. Your address changes when you open it.',
    )
    expect(profile.getByLabelText('Email address')).toHaveValue(ADA.email)
  })

  it('says that the current password is wrong', async () => {
    server.on('POST', '/api/account/email', () =>
      refusal(403, 'wrong_password', 'Wrong.'),
    )
    await renderAppAt('/settings')
    const profile = section('Profile')

    await userEvent.clear(profile.getByLabelText('Email address'))
    await userEvent.type(
      profile.getByLabelText('Email address'),
      'ada@new.example',
    )
    await userEvent.type(profile.getByLabelText('Current password'), 'guess')
    await userEvent.click(
      profile.getByRole('button', { name: 'Change email address' }),
    )

    expect(await profile.findByRole('alert')).toHaveTextContent(
      'The current password is wrong.',
    )
  })
})

describe('password', () => {
  it('changes the password with the current one', async () => {
    server.on('POST', '/api/account/password', ADA)
    await renderAppAt('/settings')
    const password = section('Password')

    await userEvent.type(
      password.getByLabelText('Current password'),
      'correct horse',
    )
    await userEvent.type(
      password.getByLabelText('New password'),
      'a brand new password',
    )
    await userEvent.click(
      password.getByRole('button', { name: 'Change password' }),
    )

    expect(await password.findByRole('status')).toHaveTextContent(
      'Your password has been changed.',
    )
    expect(server.requests('POST', '/api/account/password')[0].body).toEqual({
      currentPassword: 'correct horse',
      newPassword: 'a brand new password',
    })
    expect(password.getByLabelText('New password')).toHaveValue('')
  })

  it('lets an account without a password set one', async () => {
    const viaProvider = { ...ADA, hasPassword: false, oidcConnected: true }
    server.signedIn(viaProvider, { oidc: { name: 'Example Corp' } })
    server.on('POST', '/api/account/password', {
      ...viaProvider,
      hasPassword: true,
    })
    await renderAppAt('/settings')
    const password = section('Password')
    expect(
      password.queryByLabelText('Current password'),
    ).not.toBeInTheDocument()

    await userEvent.type(
      password.getByLabelText('New password'),
      'a brand new password',
    )
    await userEvent.click(
      password.getByRole('button', { name: 'Set password' }),
    )

    expect(await password.findByRole('status')).toHaveTextContent(
      'Your password has been changed.',
    )
    expect(password.getByLabelText('Current password')).toBeInTheDocument()
  })
})

describe('removing the password', () => {
  async function remove(current = 'correct horse') {
    await userEvent.click(
      section('Password').getByRole('button', { name: 'Remove password' }),
    )
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Remove your password?' }),
    )
    await userEvent.type(dialog.getByLabelText('Current password'), current)
    await userEvent.click(
      dialog.getByRole('button', { name: 'Remove password' }),
    )
    return dialog
  }

  it('removes the password with the current one and offers to set one', async () => {
    server.on('POST', '/api/account/password/remove', {
      ...ADA,
      hasPassword: false,
    })
    await renderAppAt('/settings')

    await remove()

    const password = section('Password')
    expect(await password.findByRole('status')).toHaveTextContent(
      'Your password has been removed.',
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(
      server.requests('POST', '/api/account/password/remove')[0].body,
    ).toEqual({ currentPassword: 'correct horse' })
    expect(
      password.getByRole('button', { name: 'Set password' }),
    ).toBeInTheDocument()
    expect(
      password.queryByRole('button', { name: 'Remove password' }),
    ).not.toBeInTheDocument()
    expect(
      password.queryByLabelText('Current password'),
    ).not.toBeInTheDocument()
  })

  it('keeps the password when it is the only way to sign in, and says why', async () => {
    server.on('POST', '/api/account/password/remove', () =>
      refusal(409, 'last_sign_in_method', 'Last one.'),
    )
    await renderAppAt('/settings')

    const dialog = await remove()

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'This is the only way to sign in to your account.',
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(
      section('Password').getByRole('button', { name: 'Change password' }),
    ).toBeInTheDocument()
  })

  it('says that the current password is wrong', async () => {
    server.on('POST', '/api/account/password/remove', () =>
      refusal(403, 'wrong_password', 'Wrong.'),
    )
    await renderAppAt('/settings')

    const dialog = await remove('not it')

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'The current password is wrong.',
    )
  })

  it('is not offered to an account without a password', async () => {
    server.signedIn({ ...ADA, hasPassword: false })

    await renderAppAt('/settings')

    expect(
      section('Password').queryByRole('button', { name: 'Remove password' }),
    ).not.toBeInTheDocument()
  })
})

describe('passkeys', () => {
  it('lists the passkeys of the account', async () => {
    server.on('GET', '/api/account/passkeys', [LAPTOP])

    await renderAppAt('/settings')

    const list = await section('Passkeys').findByRole('list', {
      name: 'Your passkeys',
    })
    const [item] = within(list).getAllByRole('listitem')
    expect(item).toHaveTextContent('Laptop')
    expect(item).toHaveTextContent(/Added .*2026.* · last used .*2026/)
  })

  it('says so when there are none', async () => {
    await renderAppAt('/settings')

    expect(
      await section('Passkeys').findByText('You have no passkeys yet.'),
    ).toBeInTheDocument()
  })

  it('adds a passkey under the given name', async () => {
    passkeys.create.mockResolvedValue({ id: 'new-credential' })
    server.on('POST', '/api/account/passkeys/options', { challenge: 'abc' })
    server.on('POST', '/api/account/passkeys', (call: Call) => ({
      ...LAPTOP,
      id: 'bmV3',
      name: (call.body as { name: string }).name,
    }))
    await renderAppAt('/settings')
    const section_ = section('Passkeys')

    await userEvent.clear(section_.getByLabelText('Name of the new passkey'))
    await userEvent.type(
      section_.getByLabelText('Name of the new passkey'),
      'Phone',
    )
    await userEvent.click(
      section_.getByRole('button', { name: 'Add a passkey' }),
    )

    expect(await section_.findByText('Phone')).toBeInTheDocument()
    expect(passkeys.create).toHaveBeenCalledWith({ challenge: 'abc' })
    expect(server.requests('POST', '/api/account/passkeys')[0].body).toEqual({
      name: 'Phone',
      credential: { id: 'new-credential' },
    })
  })

  it('removes a passkey after asking', async () => {
    server.on('GET', '/api/account/passkeys', [LAPTOP])
    server.on('DELETE', `/api/account/passkeys/${LAPTOP.id}`, () => undefined)
    await renderAppAt('/settings')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove Laptop' }),
    )
    const dialog = within(
      await screen.findByRole('dialog', { name: 'Remove this passkey?' }),
    )
    await userEvent.click(
      dialog.getByRole('button', { name: 'Remove passkey' }),
    )

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(screen.getByText('You have no passkeys yet.')).toBeInTheDocument()
    expect(
      server.requests('DELETE', `/api/account/passkeys/${LAPTOP.id}`),
    ).toHaveLength(1)
  })

  it('keeps the passkey that is the only way to sign in, and says why', async () => {
    server.on('GET', '/api/account/passkeys', [LAPTOP])
    server.on('DELETE', `/api/account/passkeys/${LAPTOP.id}`, () =>
      refusal(409, 'last_sign_in_method', 'Last one.'),
    )
    await renderAppAt('/settings')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Remove Laptop' }),
    )
    const dialog = within(await screen.findByRole('dialog'))
    await userEvent.click(
      dialog.getByRole('button', { name: 'Remove passkey' }),
    )

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'This is the only way to sign in to your account.',
    )
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel' }))
    expect(
      screen.getByRole('button', { name: 'Remove Laptop' }),
    ).toBeInTheDocument()
  })

  it('says so in a browser without passkeys, and still lists them', async () => {
    passkeys.supported = false
    server.on('GET', '/api/account/passkeys', [LAPTOP])

    await renderAppAt('/settings')

    const section_ = section('Passkeys')
    expect(await section_.findByText('Laptop')).toBeInTheDocument()
    expect(
      section_.getByText('This browser does not support passkeys.'),
    ).toBeInTheDocument()
    expect(
      section_.queryByRole('button', { name: 'Add a passkey' }),
    ).not.toBeInTheDocument()
  })
})

describe('OIDC provider', () => {
  it('has no section when no provider is configured', async () => {
    await renderAppAt('/settings')

    expect(
      screen.queryByRole('button', { name: 'Connect' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Disconnect' }),
    ).not.toBeInTheDocument()
  })

  it('offers to connect the provider and opens its sign-in', async () => {
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    server.signedIn(ADA, { oidc: { name: 'Example Corp' } })
    server.on('POST', '/api/account/oidc/link', {
      location: '/api/auth/oidc/authorize/oidc',
    })
    await renderAppAt('/settings')
    const provider = section('Example Corp')
    expect(
      provider.getByText('Not connected to your account.'),
    ).toBeInTheDocument()

    await userEvent.click(provider.getByRole('button', { name: 'Connect' }))

    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith('/api/auth/oidc/authorize/oidc'),
    )
  })

  it('offers to disconnect a connected provider', async () => {
    const connected = { ...ADA, oidcConnected: true }
    server.signedIn(connected, { oidc: { name: 'Example Corp' } })
    server.on('DELETE', '/api/account/oidc', ADA)
    await renderAppAt('/settings')
    const provider = section('Example Corp')
    expect(provider.getByText('Connected to your account.')).toBeInTheDocument()

    await userEvent.click(provider.getByRole('button', { name: 'Disconnect' }))

    expect(await provider.findByRole('status')).toHaveTextContent(
      'Example Corp is no longer connected.',
    )
    expect(
      provider.getByRole('button', { name: 'Connect' }),
    ).toBeInTheDocument()
  })

  it.each([
    ['connected', 'status', 'Example Corp is now connected.'],
    [
      'oidc_connected_elsewhere',
      'alert',
      'already connected to another Boardcraft account',
    ],
    ['oidc_failed', 'alert', 'Signing in through the provider did not work.'],
  ])(
    'shows the outcome "%s" after coming back from the provider',
    async (outcome, role, message) => {
      server.signedIn(
        { ...ADA, oidcConnected: outcome === 'connected' },
        { oidc: { name: 'Example Corp' } },
      )

      await renderAppAt(`/settings?oidc=${outcome}`)

      expect(section('Example Corp').getByRole(role)).toHaveTextContent(message)
    },
  )
})
