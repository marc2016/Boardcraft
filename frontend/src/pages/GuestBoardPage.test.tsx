import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderAppAt } from '@/test/render'
import { ADA, refusal, server } from '@/test/server'

describe('the page of a guest link', () => {
  it('says when the link is no longer valid', async () => {
    server.on('GET', '/api/guest/boards/old', () =>
      refusal(404, 'guest_link_invalid', ''),
    )
    await renderAppAt('/guest/old')
    expect(
      await screen.findByRole('heading', {
        name: 'This guest link is no longer valid.',
      }),
    ).toBeInTheDocument()
  })

  it('asks for a name and joins with it', async () => {
    server.on('GET', '/api/guest/boards/t', {
      boardName: 'Workshop',
      role: 'viewer',
      endsAt: null,
      guestName: null,
    })
    server.on('POST', '/api/guest/boards/t/join', () =>
      refusal(429, 'too_many_joins', ''),
    )
    await renderAppAt('/guest/t')

    expect(
      await screen.findByText('You are invited to “Workshop” as a guest.'),
    ).toBeInTheDocument()
    expect(screen.getByText('You can view the board.')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Enter a name.')

    await userEvent.type(screen.getByLabelText('Your name'), 'Kim')
    await userEvent.click(screen.getByRole('button', { name: 'Join' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Too many guests joined from here.',
    )
    expect(server.requests('POST', '/api/guest/boards/t/join')[0].body).toEqual(
      {
        name: 'Kim',
      },
    )
  })

  it('lets a signed-in person join with the account', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/guest/boards/t', {
      boardName: 'Workshop',
      role: 'editor',
      endsAt: null,
      guestName: null,
      account: { name: 'Ada', currentRole: null },
    })
    server.on('POST', '/api/guest/boards/t/join-account', {
      boardId: 'b1',
      role: 'editor',
    })
    server.on('GET', '/api/boards/b1', () => refusal(404, 'not_found', ''))
    await renderAppAt('/guest/t')

    expect(
      await screen.findByRole('heading', { name: 'Join the board' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('You can view and change the board.'),
    ).toBeInTheDocument()
    const withAccount = screen.getByRole('button', {
      name: 'Join with my account',
    })
    expect(withAccount).toHaveAccessibleDescription(
      'As Ada. You become a member and find the board among your boards.',
    )
    await userEvent.click(withAccount)
    await waitFor(() =>
      expect(
        server.requests('POST', '/api/guest/boards/t/join-account'),
      ).toHaveLength(1),
    )
    await waitFor(() =>
      expect(
        screen.queryByRole('heading', { name: 'Join the board' }),
      ).not.toBeInTheDocument(),
    )
    expect(server.requests('POST', '/api/guest/boards/t/join')).toHaveLength(0)
  })

  it('lets a signed-in person join as a guest after all', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/guest/boards/t', {
      boardName: 'Workshop',
      role: 'viewer',
      endsAt: null,
      guestName: null,
      account: { name: 'Ada', currentRole: 'viewer' },
    })
    await renderAppAt('/guest/t')

    expect(
      await screen.findByRole('button', { name: 'Join with my account' }),
    ).toHaveAccessibleDescription(
      'You are already on this board. It opens with your account.',
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Join as a guest' }),
    )
    expect(
      screen.getByRole('heading', { name: 'Join as a guest' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Your name')).toBeInTheDocument()
  })

  it('says so when the link ended before joining with the account', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/guest/boards/t', {
      boardName: 'Workshop',
      role: 'viewer',
      endsAt: null,
      guestName: null,
      account: { name: 'Ada', currentRole: null },
    })
    server.on('POST', '/api/guest/boards/t/join-account', () =>
      refusal(404, 'guest_link_invalid', ''),
    )
    await renderAppAt('/guest/t')
    await userEvent.click(
      await screen.findByRole('button', { name: 'Join with my account' }),
    )
    expect(
      await screen.findByRole('heading', {
        name: 'This guest link is no longer valid.',
      }),
    ).toBeInTheDocument()
  })
})
