import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderAppAt } from '@/test/render'
import { ADA, refusal, server } from '@/test/server'

function heading(name: string) {
  return screen.getByRole('heading', { level: 1, name })
}

async function signInAsAda() {
  server.on('POST', '/api/auth/sign-in', () => {
    server.signedIn(ADA)
    return { account: ADA }
  })
  await userEvent.type(screen.getByLabelText('Email address'), ADA.email)
  await userEvent.type(screen.getByLabelText('Password'), 'correct horse')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('pages require a signed-in user', () => {
  it('shows the sign-in page instead of a page, and that page after signing in', async () => {
    server.signedOut()

    await renderAppAt('/settings')

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

    await signInAsAda()

    expect(
      await screen.findByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
  })

  it('keeps the requested page while the person registers instead', async () => {
    server.signedOut()
    server.on('POST', '/api/auth/register', () => {
      server.signedIn(ADA)
      return { account: ADA, confirmationRequired: false }
    })

    await renderAppAt('/settings')
    await userEvent.click(await screen.findByRole('link', { name: 'Register' }))
    await userEvent.type(screen.getByLabelText('Email address'), ADA.email)
    await userEvent.type(screen.getByLabelText('Name'), ADA.name)
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse')
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' }),
    )

    expect(
      await screen.findByRole('heading', { name: 'Settings' }),
    ).toBeInTheDocument()
  })

  it.each(['/sign-in', '/register'])(
    'shows the board overview to a signed-in person who opens %s',
    async (path) => {
      await renderAppAt(path)

      expect(
        await screen.findByRole('heading', { name: 'All boards' }),
      ).toBeInTheDocument()
      expect(
        screen.getByRole('navigation', { name: 'Main' }),
      ).toBeInTheDocument()
    },
  )

  it.each([
    ['/forgot-password', 'Forgot password'],
    ['/reset-password?token=abc', 'Set a new password'],
  ])('shows %s without an account', async (path, name) => {
    server.signedOut()

    await renderAppAt(path)

    expect(heading(name)).toBeInTheDocument()
  })

  it('shows the sign-in page when the session has ended elsewhere', async () => {
    server.on('GET', '/api/account/passkeys', () =>
      refusal(401, 'not_signed_in', 'Sign in first.'),
    )

    await renderAppAt('/settings')

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument()
  })

  it('says that the server is not reachable and can try again', async () => {
    server.offline()

    await renderAppAt('/')

    expect(screen.getByRole('alert')).toHaveTextContent('Server not reachable')
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument()

    server.online()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    await waitFor(() =>
      expect(
        screen.getByRole('navigation', { name: 'Main' }),
      ).toBeInTheDocument(),
    )
  })
})
