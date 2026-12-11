import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import type { TrashedBoard } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { board } from '@/test/boards'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

const RETRO: TrashedBoard = {
  id: 'b-retro',
  name: 'Retrospective',
  deletedAt: '2026-12-05T10:00:00Z',
  purgeAt: '2027-01-04T10:00:00Z',
}

/** The server's trash; handlers of a test empty it. */
function serveTrash(boards: TrashedBoard[]) {
  const trash = { boards }
  server.on('GET', '/api/boards/trash', () => trash.boards)
  return trash
}

describe('trash', () => {
  it('lists the deleted boards and says when each is deleted for good', async () => {
    serveTrash([RETRO])

    await renderAppAt('/trash')

    expect(
      screen.getByRole('heading', { level: 1, name: 'Trash' }),
    ).toBeInTheDocument()
    const row = within(
      await screen.findByRole('list', { name: 'Deleted boards' }),
    ).getByRole('listitem')
    expect(row).toHaveTextContent('Retrospective')
    expect(row).toHaveTextContent(`Deleted ${formatDate(RETRO.deletedAt)}`)
    expect(row).toHaveTextContent(
      `will be deleted for good on ${formatDate(RETRO.purgeAt)}`,
    )
    expect(screen.getByRole('link', { name: 'Trash' })).toHaveAttribute(
      'aria-current',
      'page',
    )
  })

  it('says when the trash is empty', async () => {
    await renderAppAt('/trash')

    expect(await screen.findByText('The trash is empty.')).toBeInTheDocument()
  })

  it('restores a board', async () => {
    const trash = serveTrash([RETRO])
    server.on('POST', '/api/boards/b-retro/restore', () => {
      trash.boards = []
      return board({ id: RETRO.id, name: RETRO.name })
    })
    await renderAppAt('/trash')

    await userEvent.click(
      await screen.findByRole('button', { name: 'Restore Retrospective' }),
    )

    expect(await screen.findByText('The trash is empty.')).toBeInTheDocument()
    expect(server.requests('POST', '/api/boards/b-retro/restore')).toHaveLength(
      1,
    )
  })

  it('deletes a board for good only after confirming', async () => {
    const trash = serveTrash([RETRO])
    server.on('DELETE', '/api/boards/trash/b-retro', () => {
      trash.boards = []
    })
    await renderAppAt('/trash')

    await userEvent.click(
      await screen.findByRole('button', {
        name: 'Delete Retrospective for good',
      }),
    )
    const dialog = screen.getByRole('dialog', {
      name: 'Delete “Retrospective” for good?',
    })
    expect(dialog).toHaveTextContent('This cannot be undone.')
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Cancel' }),
    )
    await waitFor(() =>
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument(),
    )
    expect(server.requests('DELETE', '/api/boards/trash/b-retro')).toHaveLength(
      0,
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Delete Retrospective for good' }),
    )
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Delete for good',
      }),
    )

    expect(await screen.findByText('The trash is empty.')).toBeInTheDocument()
    expect(server.requests('DELETE', '/api/boards/trash/b-retro')).toHaveLength(
      1,
    )
  })
})
