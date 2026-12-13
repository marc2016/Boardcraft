import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderAppAt } from '@/test/render'
import { ADA, refusal, server } from '@/test/server'

const passkeys = vi.hoisted(() => ({
  supported: false,
  create: vi.fn(),
}))

vi.mock('@/lib/passkeyName', () => ({
  defaultPasskeyName: () => 'Passkey on Mac',
}))

vi.mock('@/lib/passkeys', () => ({
  passkeysSupported: () => passkeys.supported,
  getPasskey: vi.fn(),
  createPasskey: passkeys.create,
  passkeyCancelled: (error: unknown) =>
    error instanceof DOMException && error.name === 'NotAllowedError',
}))

beforeEach(() => {
  passkeys.supported = false
  passkeys.create.mockReset()
  server.signedOut()
})

function registersAda() {
  server.on('POST', '/api/auth/register', () => {
    server.signedIn(ADA)
    return { account: ADA, confirmationRequired: false }
  })
}

async function fillIn(password = 'correct horse battery') {
  await userEvent.type(screen.getByLabelText('Email address'), ADA.email)
  await userEvent.type(screen.getByLabelText('Name'), ADA.name)
  const usePassword = screen.queryByRole('button', {
    name: 'Use a password instead',
  })
  if (usePassword) {
    await userEvent.click(usePassword)
  }
  await userEvent.type(screen.getByLabelText('Password'), password)
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
}

describe('registration page', () => {
  it('creates the account and signs in when no email is sent', async () => {
    registersAda()
    await renderAppAt('/register')

    await fillIn()

    expect(
      await screen.findByRole('navigation', { name: 'Main' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Ada Lovelace, account' }),
    ).toBeInTheDocument()
    expect(server.requests('POST', '/api/auth/register')[0].body).toEqual({
      email: ADA.email,
      name: ADA.name,
      password: 'correct horse battery',
      language: 'en',
    })
  })

  it('asks to open the link in the email when the address has to be confirmed', async () => {
    server.signedOut({ emailDelivery: true })
    server.on('POST', '/api/auth/register', {
      account: null,
      confirmationRequired: true,
    })
    await renderAppAt('/register')

    await fillIn()

    expect(
      await screen.findByRole('heading', {
        name: 'Confirm your email address',
      }),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(
      `We sent a link to ${ADA.email}`,
    )
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
  })

  it('says that the address is in use and keeps what was entered', async () => {
    server.on('POST', '/api/auth/register', () =>
      refusal(409, 'email_in_use', 'In use.'),
    )
    await renderAppAt('/register')

    await fillIn()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email address already exists.',
    )
    expect(screen.getByLabelText('Email address')).toHaveValue(ADA.email)
    expect(screen.getByLabelText('Name')).toHaveValue(ADA.name)
  })

  it('says that a password is too short', async () => {
    server.on('POST', '/api/auth/register', () =>
      refusal(400, 'password_too_short', 'Too short.'),
    )
    await renderAppAt('/register')

    await fillIn('short')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The password needs at least 10 characters.',
    )
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription(
      'At least 10 characters.',
    )
  })

  it('has no form while registration is closed', async () => {
    server.signedOut({ registrationOpen: false })

    await renderAppAt('/register')

    expect(screen.getByRole('status')).toHaveTextContent(
      'Registration is closed on this instance.',
    )
    expect(
      screen.queryByRole('button', { name: 'Create account' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to sign in' }),
    ).toHaveAttribute('href', '/sign-in')
  })
})

describe('passkey offer after registration', () => {
  beforeEach(() => {
    passkeys.supported = true
    registersAda()
  })

  it('sets up a passkey and goes on to the application', async () => {
    passkeys.create.mockResolvedValue({ id: 'new-credential' })
    server.on('POST', '/api/account/passkeys/options', { challenge: 'abc' })
    server.on(
      'POST',
      '/api/account/passkeys',
      (call: { body: { name: string } }) => ({
        id: 'new-credential',
        name: call.body.name,
        createdAt: '2026-12-11T10:00:00Z',
        lastUsedAt: null,
      }),
    )
    await renderAppAt('/register')
    await fillIn()

    expect(
      await screen.findByRole('heading', { name: 'Sign in faster next time' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()
    await userEvent.click(
      screen.getByRole('button', { name: 'Set up a passkey' }),
    )

    expect(
      await screen.findByRole('navigation', { name: 'Main' }),
    ).toBeInTheDocument()
    expect(passkeys.create).toHaveBeenCalledWith({ challenge: 'abc' })
    expect(
      server.requests('POST', '/api/account/passkeys')[0].body,
    ).toMatchObject({
      credential: { id: 'new-credential' },
    })
  })

  it('can be declined', async () => {
    await renderAppAt('/register')
    await fillIn()

    await userEvent.click(
      await screen.findByRole('button', { name: 'Not now' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'All boards' }),
    ).toBeInTheDocument()
    expect(passkeys.create).not.toHaveBeenCalled()
  })

  it('is not made in a browser without passkeys', async () => {
    passkeys.supported = false
    await renderAppAt('/register')

    await fillIn()

    expect(
      await screen.findByRole('heading', { name: 'All boards' }),
    ).toBeInTheDocument()
  })
})

describe('registration with a passkey', () => {
  beforeEach(() => {
    passkeys.supported = true
    server.on('POST', '/api/auth/register/passkey/options', {
      challenge: 'abc',
    })
  })

  async function fillInDetails() {
    await userEvent.type(screen.getByLabelText('Email address'), ADA.email)
    await userEvent.type(screen.getByLabelText('Name'), ADA.name)
  }

  it('asks only for address and name and offers a password instead', async () => {
    await renderAppAt('/register')

    expect(screen.getByLabelText('Email address')).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toBeInTheDocument()
    expect(screen.queryByLabelText('Password')).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Create account with a passkey' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Use a password instead' }),
    ).toBeInTheDocument()
  })

  it('creates the account with the passkey and signs in without the passkey offer', async () => {
    passkeys.create.mockResolvedValue({ id: 'new-credential' })
    server.on('POST', '/api/auth/register/passkey', () => {
      server.signedIn({ ...ADA, hasPassword: false })
      return {
        account: { ...ADA, hasPassword: false },
        confirmationRequired: false,
      }
    })
    await renderAppAt('/register')
    await fillInDetails()

    await userEvent.click(
      screen.getByRole('button', { name: 'Create account with a passkey' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'All boards' }),
    ).toBeInTheDocument()
    expect(
      server.requests('POST', '/api/auth/register/passkey/options')[0].body,
    ).toEqual({ email: ADA.email, name: ADA.name, language: 'en' })
    expect(passkeys.create).toHaveBeenCalledWith({ challenge: 'abc' })
    expect(
      server.requests('POST', '/api/auth/register/passkey')[0].body,
    ).toEqual({ name: 'Passkey on Mac', credential: { id: 'new-credential' } })
    expect(server.requests('POST', '/api/auth/register')).toHaveLength(0)
  })

  it('asks to open the link in the email when the address has to be confirmed', async () => {
    server.signedOut({ emailDelivery: true })
    passkeys.create.mockResolvedValue({ id: 'new-credential' })
    server.on('POST', '/api/auth/register/passkey', {
      account: null,
      confirmationRequired: true,
    })
    await renderAppAt('/register')
    await fillInDetails()

    await userEvent.click(
      screen.getByRole('button', { name: 'Create account with a passkey' }),
    )

    expect(
      await screen.findByRole('heading', {
        name: 'Confirm your email address',
      }),
    ).toBeInTheDocument()
  })

  it('keeps the values and says that no account was created when the dialog is closed', async () => {
    passkeys.create.mockRejectedValue(
      new DOMException('Closed', 'NotAllowedError'),
    )
    await renderAppAt('/register')
    await fillInDetails()

    await userEvent.click(
      screen.getByRole('button', { name: 'Create account with a passkey' }),
    )

    expect(await screen.findByRole('status')).toHaveTextContent(
      'No account was created.',
    )
    expect(screen.getByLabelText('Email address')).toHaveValue(ADA.email)
    expect(screen.getByLabelText('Name')).toHaveValue(ADA.name)
    expect(server.requests('POST', '/api/auth/register/passkey')).toHaveLength(
      0,
    )
  })

  it('says that the address is in use before the dialog opens', async () => {
    server.on('POST', '/api/auth/register/passkey/options', () =>
      refusal(409, 'email_in_use', 'In use.'),
    )
    await renderAppAt('/register')
    await fillInDetails()

    await userEvent.click(
      screen.getByRole('button', { name: 'Create account with a passkey' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An account with this email address already exists.',
    )
    expect(passkeys.create).not.toHaveBeenCalled()
  })

  it('keeps address and name when switching to a password', async () => {
    await renderAppAt('/register')
    await fillInDetails()

    await userEvent.click(
      screen.getByRole('button', { name: 'Use a password instead' }),
    )

    expect(screen.getByLabelText('Password')).toHaveFocus()
    expect(screen.getByLabelText('Email address')).toHaveValue(ADA.email)
    expect(screen.getByLabelText('Name')).toHaveValue(ADA.name)
    expect(
      screen.getByRole('button', { name: 'Create account' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Use a passkey instead' }),
    ).toBeInTheDocument()
  })

  it('does not mention passkeys in a browser without them', async () => {
    passkeys.supported = false
    await renderAppAt('/register')

    expect(screen.getByLabelText('Password')).toBeInTheDocument()
    expect(screen.queryByText(/passkey/i)).not.toBeInTheDocument()
  })
})
