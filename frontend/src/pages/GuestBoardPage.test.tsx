import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderAppAt } from '@/test/render'
import { refusal, server } from '@/test/server'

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
})
