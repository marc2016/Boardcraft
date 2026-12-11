import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { details, detailsFor } from '@/test/boards'
import { renderAppAt } from '@/test/render'
import { refusal, server } from '@/test/server'

beforeEach(() => {
  server.on('POST', '/api/boards/b-sprint/opened', () => undefined)
  server.on('POST', '/api/boards/b-roadmap/opened', () => undefined)
})

describe('page of a board', () => {
  it('fills the window for a member: no sidebar, the name, "Share" and the way back', async () => {
    server.on('GET', '/api/boards/b-roadmap', detailsFor('viewer'))

    await renderAppAt('/b/b-roadmap')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Roadmap' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('application', { name: 'Board' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Share' })).toBeEnabled()
    expect(screen.getByRole('link', { name: 'All boards' })).toHaveAttribute(
      'href',
      '/',
    )
    expect(
      screen.queryByRole('navigation', { name: 'Main' }),
    ).not.toBeInTheDocument()
  })

  it('tells the server that the board was opened', async () => {
    server.on('GET', '/api/boards/b-sprint', details())

    await renderAppAt('/b/b-sprint')

    await waitFor(() =>
      expect(
        server.requests('POST', '/api/boards/b-sprint/opened'),
      ).toHaveLength(1),
    )
  })

  it('says "Board not found" for a board the person is no member of', async () => {
    server.on('GET', '/api/boards/b-secret', () =>
      refusal(404, 'not_found', 'There is nothing at this address.'),
    )

    await renderAppAt('/b/b-secret')

    const main = await screen.findByRole('main')
    expect(
      await within(main).findByRole('heading', { name: 'Board not found' }),
    ).toBeInTheDocument()
    expect(
      within(main).getByRole('link', { name: 'Back to all boards' }),
    ).toHaveAttribute('href', '/')
    // Like every page that is not a board, inside the shell.
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument()
    expect(
      server.calls.filter((call) => call.path.endsWith('/opened')),
    ).toHaveLength(0)
  })

  it('opens the board settings from "Share" and gives the focus back', async () => {
    server.on('GET', '/api/boards/b-sprint', details())
    await renderAppAt('/b/b-sprint')
    const share = await screen.findByRole('button', { name: 'Share' })

    await userEvent.click(share)

    const dialog = await screen.findByRole('dialog', { name: 'Board settings' })
    expect(await within(dialog).findByLabelText('Name')).toHaveValue(
      'Sprint planning',
    )
    // The page stays behind the dialog.
    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Sprint planning',
        hidden: true,
      }),
    ).toBeInTheDocument()

    await userEvent.keyboard('{Escape}')

    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(share).toHaveFocus())
  })

  it('leads to the overview when the board is deleted from its settings', async () => {
    server.on('GET', '/api/boards/b-sprint', details())
    server.on('DELETE', '/api/boards/b-sprint', () => undefined)
    await renderAppAt('/b/b-sprint')
    await userEvent.click(await screen.findByRole('button', { name: 'Share' }))

    await userEvent.click(
      await screen.findByRole('button', { name: 'Delete board' }),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Move to trash' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'All boards' }),
    ).toBeInTheDocument()
    expect(server.requests('DELETE', '/api/boards/b-sprint')).toHaveLength(1)
  })
})
