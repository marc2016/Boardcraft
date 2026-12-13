import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { MiroImport } from '@/lib/api'
import { renderAppAt } from '@/test/render'
import { ADA, server } from '@/test/server'

import { MIRO_IMPORT_SHOWN_KEY, MIRO_LINK_KEY } from './miroImport'

const LINK = 'https://miro.com/app/board/uXjVWorkshop=/'

function job(changes: Partial<MiroImport> = {}): MiroImport {
  return {
    id: 'job-1',
    state: 'RUNNING',
    phase: 'READING',
    done: 50,
    total: 120,
    board: null,
    name: 'Workshop',
    imported: 0,
    skipped: {},
    error: null,
    ...changes,
  }
}

async function openDialog() {
  await userEvent.click(
    await screen.findByRole('button', { name: 'Import from Miro' }),
  )
  return screen.findByRole('dialog', { name: 'Import a board from Miro' })
}

describe('importing a board from Miro', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.setItem(MIRO_IMPORT_SHOWN_KEY, 'on')
    server.signedIn(ADA, { miroImport: true })
    server.on('GET', '/api/miro', {
      enabled: true,
      oauth: false,
      connected: false,
    })
  })

  it('is hidden for now, even where the server allows it', async () => {
    localStorage.removeItem(MIRO_IMPORT_SHOWN_KEY)
    await renderAppAt('/')
    await screen.findByRole('button', { name: 'Import board' })

    expect(
      screen.queryByRole('button', { name: 'Import from Miro' }),
    ).not.toBeInTheDocument()
  })

  it('is offered only where the server allows it', async () => {
    server.signedIn(ADA, { miroImport: false })
    await renderAppAt('/')
    await screen.findByRole('button', { name: 'Import board' })

    expect(
      screen.queryByRole('button', { name: 'Import from Miro' }),
    ).not.toBeInTheDocument()
  })

  it('imports with a token, shows the progress and what was left out', async () => {
    let answer = job()
    server.on('POST', '/api/miro/imports', () => answer)
    server.on('GET', '/api/miro/imports/job-1', () => answer)
    await renderAppAt('/')
    await openDialog()

    const start = screen.getByRole('button', { name: 'Import' })
    expect(start).toBeDisabled()
    await userEvent.type(screen.getByLabelText('Link of the Miro board'), LINK)
    await userEvent.type(screen.getByLabelText('Miro access token'), 'secret')
    await userEvent.click(start)

    expect(server.requests('POST', '/api/miro/imports')[0].body).toEqual({
      link: LINK,
      token: 'secret',
    })
    expect(
      await screen.findByText('Reading the board… 50 of 120 items'),
    ).toBeInTheDocument()

    const pagesBefore = server.calls.filter(
      (call) => call.method === 'GET' && call.path.startsWith('/api/boards?'),
    ).length
    answer = job({
      state: 'DONE',
      phase: 'SAVING',
      board: 'b-miro',
      imported: 42,
      skipped: { document: 2, mindmap_node: 3, something_new: 1 },
    })
    expect(
      await screen.findByText(
        '“Workshop” was imported with 42 elements.',
        {},
        { timeout: 3000 },
      ),
    ).toBeInTheDocument()
    expect(screen.getByText('documents: 2')).toBeInTheDocument()
    expect(screen.getByText('mind map topics: 3')).toBeInTheDocument()
    expect(screen.getByText('other items: 1')).toBeInTheDocument()
    // The overview is loaded again, with the new board in it.
    const pages = () =>
      server.calls.filter(
        (call) => call.method === 'GET' && call.path.startsWith('/api/boards?'),
      ).length
    await waitFor(() => expect(pages()).toBeGreaterThan(pagesBefore))

    await userEvent.click(
      screen.getByRole('button', { name: 'Open the board' }),
    )
    // The board screen of the new board opens.
    await waitFor(() =>
      expect(server.requests('GET', '/api/boards/b-miro')).not.toHaveLength(0),
    )
  })

  it('says why an import failed', async () => {
    server.on('POST', '/api/miro/imports', () =>
      job({ state: 'FAILED', error: 'miro_board_not_found' }),
    )
    await renderAppAt('/')
    await openDialog()
    await userEvent.type(screen.getByLabelText('Link of the Miro board'), LINK)
    await userEvent.type(screen.getByLabelText('Miro access token'), 'secret')
    await userEvent.click(screen.getByRole('button', { name: 'Import' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Miro did not allow access to this board.',
    )
  })

  it('offers to connect Miro where a Miro app is set up', async () => {
    server.on('GET', '/api/miro', {
      enabled: true,
      oauth: true,
      connected: false,
    })
    await renderAppAt('/')
    await openDialog()

    expect(
      await screen.findByRole('button', { name: 'Connect Miro' }),
    ).toBeInTheDocument()
    expect(screen.queryByLabelText('Miro access token')).not.toBeInTheDocument()

    await userEvent.click(
      screen.getByRole('button', { name: 'Use a Miro token instead' }),
    )
    expect(screen.getByLabelText('Miro access token')).toBeInTheDocument()
  })

  it('opens again with the link after connecting Miro and imports without a token', async () => {
    sessionStorage.setItem(MIRO_LINK_KEY, LINK)
    server.on('GET', '/api/miro', {
      enabled: true,
      oauth: true,
      connected: true,
    })
    server.on('POST', '/api/miro/imports', () => job())
    server.on('GET', '/api/miro/imports/job-1', () => job())

    await renderAppAt('/?miro=connected')

    expect(
      await screen.findByRole('dialog', { name: 'Import a board from Miro' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Link of the Miro board')).toHaveValue(LINK)
    expect(await screen.findAllByText('Miro is connected.')).not.toHaveLength(0)

    await userEvent.click(screen.getByRole('button', { name: 'Import' }))

    expect(server.requests('POST', '/api/miro/imports')[0].body).toEqual({
      link: LINK,
    })
  })
})
