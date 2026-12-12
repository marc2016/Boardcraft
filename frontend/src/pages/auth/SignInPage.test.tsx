import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderAppAt } from '@/test/render'
import { ADA, refusal, server } from '@/test/server'

const passkeys = vi.hoisted(() => ({
  supported: false,
  get: vi.fn(),
}))

vi.mock('@/lib/passkeys', () => ({
  passkeysSupported: () => passkeys.supported,
  getPasskey: passkeys.get,
  createPasskey: vi.fn(),
  passkeyCancelled: (error: unknown) =>
    error instanceof DOMException && error.name === 'NotAllowedError',
}))

beforeEach(() => {
  passkeys.supported = false
  passkeys.get.mockReset()
  server.signedOut()
})

async function fillIn(email = ADA.email, password = 'correct horse') {
  await userEvent.type(screen.getByLabelText('Email address'), email)
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('sign-in page', () => {
  it('shows the logo, the form and the version, without the sidebar', async () => {
    await renderAppAt('/')

    expect(await screen.findByText('Boardcraft')).toBeInTheDocument()
    expect(screen.getByLabelText('Email address')).toHaveAttribute(
      'type',
      'email',
    )
    expect(screen.getByLabelText('Password')).toHaveAttribute(
      'type',
      'password',
    )
    expect(await screen.findByText('1.2.3')).toBeInTheDocument()
    expect(screen.queryByRole('complementary')).not.toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('offers only the password while nothing else is available', async () => {
    server.signedOut({ registrationOpen: false })

    await renderAppAt('/sign-in')

    expect(
      screen.getAllByRole('button').map((button) => button.textContent),
    ).toEqual(['Sign in'])
    expect(
      screen.queryByRole('link', { name: 'Register' }),
    ).not.toBeInTheDocument()
  })

  it('offers a passkey, the OIDC provider and registration when they are available', async () => {
    passkeys.supported = true
    server.signedOut({ oidc: { name: 'Example Corp' } })

    await renderAppAt('/sign-in')

    expect(
      screen.getByRole('button', { name: 'Sign in with a passkey' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Sign in with Example Corp' }),
    ).toHaveAttribute('href', '/api/auth/oidc/start')
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute(
      'href',
      '/register',
    )
    expect(
      screen.getByRole('link', { name: 'Forgot password?' }),
    ).toHaveAttribute('href', '/forgot-password')
  })

  it('signs in with email address and password', async () => {
    server.on('POST', '/api/auth/sign-in', () => {
      server.signedIn(ADA)
      return { account: ADA }
    })
    await renderAppAt('/sign-in')

    await fillIn()

    expect(
      await screen.findByRole('navigation', { name: 'Main' }),
    ).toBeInTheDocument()
    expect(server.requests('POST', '/api/auth/sign-in')[0].body).toEqual({
      email: ADA.email,
      password: 'correct horse',
    })
  })

  it('says that the address or the password is wrong, without saying which', async () => {
    server.on('POST', '/api/auth/sign-in', () =>
      refusal(401, 'invalid_credentials', 'Wrong.'),
    )
    await renderAppAt('/sign-in')

    await fillIn()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The email address or the password is wrong.',
    )
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  })

  it('says that the account is disabled', async () => {
    server.on('POST', '/api/auth/sign-in', () =>
      refusal(403, 'account_disabled', 'Disabled.'),
    )
    await renderAppAt('/sign-in')

    await fillIn()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This account is disabled. Ask an administrator of this instance.',
    )
  })

  it('says that the account is disabled after coming back from the provider', async () => {
    await renderAppAt('/sign-in?error=account_disabled')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This account is disabled. Ask an administrator of this instance.',
    )
  })

  it('says how long to wait after too many attempts', async () => {
    server.on('POST', '/api/auth/sign-in', () =>
      refusal(429, 'too_many_attempts', 'Slow down.', 600),
    )
    await renderAppAt('/sign-in')

    await fillIn()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many attempts. Try again in 10 minutes.',
    )
  })

  it('asks to confirm the address first and can send the link again', async () => {
    server.signedOut({ emailDelivery: true })
    server.on('POST', '/api/auth/sign-in', () =>
      refusal(403, 'email_unconfirmed', 'Confirm first.'),
    )
    server.on(
      'POST',
      '/api/auth/email-confirmation/request',
      () => new Response(null, { status: 202 }),
    )
    await renderAppAt('/sign-in')

    await fillIn()

    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Confirm your email address first')
    await userEvent.click(
      within(alert).getByRole('button', { name: 'Send the link again' }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'we sent a new link',
    )
    expect(
      server.requests('POST', '/api/auth/email-confirmation/request')[0].body,
    ).toEqual({
      email: ADA.email,
    })
  })

  it('signs in with a passkey', async () => {
    passkeys.supported = true
    passkeys.get.mockResolvedValue({ id: 'credential' })
    server.on('POST', '/api/auth/passkey/options', { challenge: 'abc' })
    server.on('POST', '/api/auth/passkey/sign-in', () => {
      server.signedIn(ADA)
      return { account: ADA }
    })
    await renderAppAt('/sign-in')

    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in with a passkey' }),
    )

    expect(
      await screen.findByRole('navigation', { name: 'Main' }),
    ).toBeInTheDocument()
    expect(passkeys.get).toHaveBeenCalledWith({ challenge: 'abc' })
    expect(
      server.requests('POST', '/api/auth/passkey/sign-in')[0].body,
    ).toEqual({
      id: 'credential',
    })
  })

  it('stays quiet when the person closes the passkey dialog of the browser', async () => {
    passkeys.supported = true
    passkeys.get.mockRejectedValue(
      new DOMException('Cancelled', 'NotAllowedError'),
    )
    server.on('POST', '/api/auth/passkey/options', { challenge: 'abc' })
    await renderAppAt('/sign-in')

    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in with a passkey' }),
    )

    expect(
      await screen.findByRole('button', { name: 'Sign in with a passkey' }),
    ).toBeEnabled()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('says why a passkey the server does not know was refused', async () => {
    passkeys.supported = true
    passkeys.get.mockResolvedValue({ id: 'credential' })
    server.on('POST', '/api/auth/passkey/options', { challenge: 'abc' })
    server.on('POST', '/api/auth/passkey/sign-in', () =>
      refusal(401, 'passkey_rejected', 'This passkey is not known here.'),
    )
    await renderAppAt('/sign-in')

    await userEvent.click(
      screen.getByRole('button', { name: 'Sign in with a passkey' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This passkey is not known here.',
    )
  })

  it.each([
    [
      'oidc_account_exists',
      'An account with this email address already exists.',
    ],
    [
      'oidc_unavailable',
      'The sign-in provider cannot be reached at the moment.',
    ],
    ['oidc_failed', 'Signing in through the provider did not work.'],
  ])(
    'explains the outcome "%s" of a sign-in at the provider',
    async (code, message) => {
      await renderAppAt(`/sign-in?error=${code}`)

      expect(screen.getByRole('alert')).toHaveTextContent(message)
    },
  )
})
