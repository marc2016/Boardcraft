import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import type { Invitation } from '@/lib/api'
import { detailsFor } from '@/test/boards'
import { renderAppAt } from '@/test/render'
import { ADA, refusal, server } from '@/test/server'

const INVITATION: Invitation = {
  boardId: 'b-roadmap',
  boardName: 'Roadmap',
  ownerName: 'Grace Hopper',
  role: 'editor',
  currentRole: null,
}

function serveInvitation(changes: Partial<Invitation> = {}) {
  server.on('GET', '/api/invitations/the-token', { ...INVITATION, ...changes })
  server.on('POST', '/api/invitations/the-token/accept', {
    boardId: 'b-roadmap',
    role: 'editor',
  })
  server.on('GET', '/api/boards/b-roadmap', detailsFor('editor'))
  server.on('POST', '/api/boards/b-roadmap/opened', () => undefined)
}

function accepted() {
  return server.requests('POST', '/api/invitations/the-token/accept')
}

describe('joining through an invite link', () => {
  it('says what the link invites to, and joins only on the button', async () => {
    serveInvitation()

    await renderAppAt('/join/the-token')

    const main = screen.getByRole('main')
    expect(
      await within(main).findByRole('heading', { level: 1, name: 'Roadmap' }),
    ).toBeInTheDocument()
    expect(main).toHaveTextContent('Grace Hopper invites you to the board')
    expect(main).toHaveTextContent('As an editor you can edit the board.')
    expect(accepted()).toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Join board' }))

    // The board itself.
    expect(
      await screen.findByRole('button', { name: 'Share' }),
    ).toBeInTheDocument()
    expect(accepted()).toHaveLength(1)
  })

  it('describes the role of a viewer link', async () => {
    serveInvitation({ role: 'viewer' })

    await renderAppAt('/join/the-token')

    expect(
      await screen.findByText('As a viewer you can view the board.'),
    ).toBeInTheDocument()
  })

  it('leaves without joining through "Not now"', async () => {
    serveInvitation()
    await renderAppAt('/join/the-token')

    await userEvent.click(await screen.findByRole('link', { name: 'Not now' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'All boards' }),
    ).toBeInTheDocument()
    expect(accepted()).toHaveLength(0)
  })

  it('says that a link is no longer valid', async () => {
    server.on('GET', '/api/invitations/revoked', () =>
      refusal(
        404,
        'invitation_invalid',
        'This invite link is no longer valid.',
      ),
    )

    await renderAppAt('/join/revoked')

    expect(
      await screen.findByRole('heading', {
        name: 'This invite link is no longer valid',
      }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Join board' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Go to your boards' }),
    ).toHaveAttribute('href', '/')
  })

  it('tells a member that they are one already and offers the board', async () => {
    serveInvitation({ currentRole: 'editor' })

    await renderAppAt('/join/the-token')

    expect(
      await screen.findByText('You are already a member of'),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open board' })).toHaveAttribute(
      'href',
      '/b/b-roadmap',
    )
    expect(
      screen.queryByRole('button', { name: 'Join board' }),
    ).not.toBeInTheDocument()
  })

  it('offers a viewer the higher role of the link', async () => {
    serveInvitation({ currentRole: 'viewer' })

    await renderAppAt('/join/the-token')

    expect(
      await screen.findByText(
        'You are a viewer of this board. This link makes you an editor.',
      ),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Join board' }))
    expect(
      await screen.findByRole('button', { name: 'Share' }),
    ).toBeInTheDocument()
    expect(accepted()).toHaveLength(1)
  })

  it('says what went wrong when joining fails', async () => {
    serveInvitation()
    server.on('POST', '/api/invitations/the-token/accept', () =>
      refusal(404, 'invitation_invalid', ''),
    )
    await renderAppAt('/join/the-token')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Join board' }),
    )

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This invite link is no longer valid.',
    )
  })

  it('leads a person who is not signed in through the sign-in page to the invitation', async () => {
    serveInvitation()
    server.signedOut()
    server.on('POST', '/api/auth/sign-in', () => {
      server.signedIn(ADA)
      return { account: ADA }
    })

    await renderAppAt('/join/the-token')

    expect(
      await screen.findByRole('heading', { name: 'Sign in' }),
    ).toBeInTheDocument()
    expect(server.requests('GET', '/api/invitations/the-token')).toHaveLength(0)
    await userEvent.type(screen.getByLabelText('Email address'), ADA.email)
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse')
    await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(
      await screen.findByRole('button', { name: 'Join board' }),
    ).toBeInTheDocument()
    expect(accepted()).toHaveLength(0)
  })

  it('leads a person who registers first to the invitation as well', async () => {
    serveInvitation()
    server.signedOut()
    server.on('POST', '/api/auth/register', () => {
      server.signedIn(ADA)
      return { account: ADA, confirmationRequired: false }
    })

    await renderAppAt('/join/the-token')
    await userEvent.click(await screen.findByRole('link', { name: 'Register' }))
    await userEvent.type(screen.getByLabelText('Email address'), ADA.email)
    await userEvent.type(screen.getByLabelText('Name'), ADA.name)
    await userEvent.type(screen.getByLabelText('Password'), 'correct horse')
    await userEvent.click(
      screen.getByRole('button', { name: 'Create account' }),
    )

    expect(
      await screen.findByRole('button', { name: 'Join board' }),
    ).toBeInTheDocument()
  })
})
