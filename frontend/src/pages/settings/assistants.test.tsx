import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import type { Assistants } from '@/lib/api'
import { renderAppAt } from '@/test/render'
import { ADA, server, type Call } from '@/test/server'

const ASSISTANTS: Assistants = {
  enabled: true,
  address: 'https://boards.example/mcp',
  apps: [
    {
      id: 'app-1',
      name: 'Claude',
      checked: false,
      scopes: ['boards:read', 'boards:write'],
      createdAt: '2026-12-01T10:00:00Z',
      lastUsedAt: '2026-12-12T10:00:00Z',
    },
  ],
  tokens: [],
}

function section() {
  return within(screen.getByRole('region', { name: 'Assistants and API' }))
}

describe('assistants in the settings', () => {
  it('shows the address and the connected apps, and disconnects one', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/account/assistants', ASSISTANTS)
    server.on('DELETE', '/api/account/assistants/apps/app-1', undefined)
    await renderAppAt('/settings')

    expect(
      await section().findByRole('textbox', {
        name: 'Address of the MCP server',
      }),
    ).toHaveValue('https://boards.example/mcp')
    const apps = section().getByRole('list', { name: 'Connected apps' })
    expect(within(apps).getByText('Claude')).toBeInTheDocument()
    expect(within(apps).getByText(/Read and edit/)).toBeInTheDocument()

    await userEvent.click(
      section().getByRole('button', { name: 'Disconnect Claude' }),
    )
    await userEvent.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Disconnect',
      }),
    )
    await waitFor(() =>
      expect(
        section().queryByRole('list', { name: 'Connected apps' }),
      ).not.toBeInTheDocument(),
    )
    expect(
      server.requests('DELETE', '/api/account/assistants/apps/app-1'),
    ).toHaveLength(1)
  })

  it('creates a token and shows it once', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/account/assistants', ASSISTANTS)
    server.on('POST', '/api/account/assistants/tokens', (call: Call) => ({
      token: 'bct_secret',
      tokens: [
        {
          id: 't1',
          name: (call.body as { name: string }).name,
          scope: 'boards:read boards:write',
          createdAt: '2026-12-13T10:00:00Z',
          expiresAt: '2027-03-13T10:00:00Z',
          lastUsedAt: null,
        },
      ],
    }))
    await renderAppAt('/settings')

    await userEvent.type(
      await section().findByLabelText('Name of the new token'),
      'Claude Code',
    )
    await userEvent.click(
      section().getByRole('radio', { name: 'Read and edit' }),
    )
    await userEvent.click(
      section().getByRole('button', { name: 'Create token' }),
    )

    const dialog = await screen.findByRole('dialog')
    expect(
      within(dialog).getByRole('textbox', { name: 'New access token' }),
    ).toHaveValue('bct_secret')
    expect(
      server.requests('POST', '/api/account/assistants/tokens')[0].body,
    ).toEqual({
      name: 'Claude Code',
      access: 'write',
      days: 90,
    })
    await userEvent.click(within(dialog).getByRole('button', { name: 'Done' }))
    const tokens = section().getByRole('list', { name: 'Access tokens' })
    expect(within(tokens).getByText('Claude Code')).toBeInTheDocument()
    expect(screen.queryByDisplayValue('bct_secret')).not.toBeInTheDocument()
  })

  it('says when the administrator switched assistants and the API off', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/account/assistants', {
      ...ASSISTANTS,
      enabled: false,
      api: false,
    })
    await renderAppAt('/settings')

    expect(
      await section().findByText(
        'The administrator has switched assistants off.',
      ),
    ).toBeInTheDocument()
    expect(
      section().getByText('The administrator has switched the public API off.'),
    ).toBeInTheDocument()
    expect(section().queryByRole('textbox')).not.toBeInTheDocument()
  })

  it('shows the public API and the board of each token', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/account/assistants', {
      ...ASSISTANTS,
      enabled: false,
      api: true,
      apiAddress: 'https://boards.example/api/v1',
      tokens: [
        {
          id: 't1',
          name: 'Everything',
          scope: 'boards:read',
          createdAt: '2026-12-13T10:00:00Z',
          expiresAt: null,
          lastUsedAt: null,
          boardId: null,
          boardName: null,
        },
        {
          id: 't2',
          name: 'Import',
          scope: 'boards:read boards:write',
          createdAt: '2026-12-13T10:00:00Z',
          expiresAt: null,
          lastUsedAt: null,
          boardId: 'b1',
          boardName: 'Retro',
        },
      ],
    })
    await renderAppAt('/settings')

    expect(
      await section().findByRole('textbox', {
        name: 'Address of the public API',
      }),
    ).toHaveValue('https://boards.example/api/v1')
    expect(
      section().getByRole('link', { name: 'API documentation (Swagger)' }),
    ).toHaveAttribute('href', 'https://boards.example/api/v1/docs')
    expect(
      section().queryByRole('textbox', { name: 'Address of the MCP server' }),
    ).not.toBeInTheDocument()
    const tokens = section().getByRole('list', { name: 'Access tokens' })
    expect(within(tokens).getByText(/all boards/)).toBeInTheDocument()
    expect(within(tokens).getByText(/only “Retro”/)).toBeInTheDocument()
    expect(
      section().getByRole('button', { name: 'Create token' }),
    ).toBeInTheDocument()
  })
})

describe('connecting an assistant', () => {
  it('names the app and what it may do, and sends the person back', async () => {
    server.signedIn(ADA)
    server.on('GET', '/api/oauth/requests/r1', {
      id: 'r1',
      clientName: 'Claude',
      clientChecked: false,
      clientId: 'c1',
      returnsTo: 'claude.ai',
      scopes: ['boards:read', 'boards:write'],
    })
    server.on('POST', '/api/oauth/requests/r1', {
      redirect: 'https://claude.ai/api/mcp/auth_callback?code=x',
    })
    const assign = vi.fn()
    vi.stubGlobal('location', { ...window.location, assign })
    await renderAppAt('/connect/r1')

    expect(
      await screen.findByRole('heading', {
        name: 'Claude wants to use your boards',
      }),
    ).toBeInTheDocument()
    expect(screen.getByText(/cannot confirm it/)).toBeInTheDocument()
    expect(screen.getByText('claude.ai')).toBeInTheDocument()
    expect(
      screen.getByText(/Create, change, move and delete elements/),
    ).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Allow' }))
    await waitFor(() =>
      expect(assign).toHaveBeenCalledWith(
        'https://claude.ai/api/mcp/auth_callback?code=x',
      ),
    )
    expect(server.requests('POST', '/api/oauth/requests/r1')[0].body).toEqual({
      allow: true,
    })
  })

  it('says when a request has expired', async () => {
    server.signedIn(ADA)
    await renderAppAt('/connect/old')

    expect(
      await screen.findByRole('heading', { name: 'This request has expired' }),
    ).toBeInTheDocument()
  })
})
