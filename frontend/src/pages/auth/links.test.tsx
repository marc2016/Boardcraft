import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { renderAppAt } from '@/test/render'
import { ADA, refusal, server } from '@/test/server'

beforeEach(() => {
  server.signedOut()
})

describe('"forgot password" page', () => {
  it('sends a link and answers the same whether or not the address is known', async () => {
    server.signedOut({ emailDelivery: true })
    server.on(
      'POST',
      '/api/auth/password-reset/request',
      () => new Response(null, { status: 202 }),
    )
    await renderAppAt('/forgot-password')

    await userEvent.type(
      screen.getByLabelText('Email address'),
      'somebody@example.com',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Send link' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account with this address exists, we sent a link',
    )
    expect(
      server.requests('POST', '/api/auth/password-reset/request')[0].body,
    ).toEqual({
      email: 'somebody@example.com',
    })
    expect(
      screen.queryByRole('button', { name: 'Send link' }),
    ).not.toBeInTheDocument()
  })

  it('points to an administrator when this instance sends no email', async () => {
    await renderAppAt('/forgot-password')

    expect(screen.getByRole('status')).toHaveTextContent(
      'Ask an administrator of this instance',
    )
    expect(screen.queryByLabelText('Email address')).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to sign in' }),
    ).toHaveAttribute('href', '/sign-in')
  })
})

describe('page for a new password', () => {
  it('sets the password and leads to the sign-in page', async () => {
    server.on('POST', '/api/auth/password-reset/confirm', () => undefined)
    await renderAppAt('/reset-password?token=the-token')

    await userEvent.type(
      screen.getByLabelText('New password'),
      'a brand new password',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Set password' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Your password has been changed.',
    )
    expect(
      server.requests('POST', '/api/auth/password-reset/confirm')[0].body,
    ).toEqual({
      token: 'the-token',
      password: 'a brand new password',
    })
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    )
  })

  it('says that a used or expired link is not valid and offers a new one', async () => {
    server.on('POST', '/api/auth/password-reset/confirm', () =>
      refusal(400, 'invalid_link', 'Invalid.'),
    )
    await renderAppAt('/reset-password?token=old')

    await userEvent.type(
      screen.getByLabelText('New password'),
      'a brand new password',
    )
    await userEvent.click(screen.getByRole('button', { name: 'Set password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This link is not valid any more.',
    )
    expect(
      screen.getByRole('link', { name: 'Ask for a new link' }),
    ).toHaveAttribute('href', '/forgot-password')
  })

  it('keeps the form when the new password is too short', async () => {
    server.on('POST', '/api/auth/password-reset/confirm', () =>
      refusal(400, 'password_too_short', 'Too short.'),
    )
    await renderAppAt('/reset-password?token=the-token')

    await userEvent.type(screen.getByLabelText('New password'), 'short')
    await userEvent.click(screen.getByRole('button', { name: 'Set password' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'at least 10 characters',
    )
    expect(screen.getByRole('button', { name: 'Set password' })).toBeEnabled()
  })

  it('treats an address without a link as not valid', async () => {
    await renderAppAt('/reset-password')

    expect(screen.getByRole('alert')).toHaveTextContent(
      'This link is not valid any more.',
    )
    expect(screen.queryByLabelText('New password')).not.toBeInTheDocument()
  })
})

describe('page of a confirmation link', () => {
  it('confirms the address once and leads to the sign-in page', async () => {
    server.on('POST', '/api/auth/email-confirmation/confirm', () => undefined)

    await renderAppAt('/confirm-email?token=the-token')

    expect(
      await screen.findByText('Your email address is confirmed.'),
    ).toBeInTheDocument()
    expect(
      server.requests('POST', '/api/auth/email-confirmation/confirm'),
    ).toHaveLength(1)
    expect(
      server.requests('POST', '/api/auth/email-confirmation/confirm')[0].body,
    ).toEqual({
      token: 'the-token',
    })
    expect(screen.getByRole('link', { name: 'Sign in' })).toHaveAttribute(
      'href',
      '/sign-in',
    )
  })

  it('leads a signed-in person, who confirmed a new address, back into the application', async () => {
    server.signedIn(ADA)
    server.on('POST', '/api/auth/email-confirmation/confirm', () => {
      server.signedIn({ ...ADA, email: 'new@example.com' })
    })

    await renderAppAt('/confirm-email?token=the-token')

    expect(
      await screen.findByText('Your email address is confirmed.'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Go to Boardcraft' }),
    ).toHaveAttribute('href', '/')
  })

  it('says that a used or expired link is not valid', async () => {
    server.on('POST', '/api/auth/email-confirmation/confirm', () =>
      refusal(400, 'invalid_link', 'Invalid.'),
    )

    await renderAppAt('/confirm-email?token=old')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This link is not valid any more.',
    )
  })
})
