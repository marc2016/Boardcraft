import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'

import App from '@/App'

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  )
}

function jsonResponse(body: unknown) {
  return new Response(JSON.stringify(body), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('start page', () => {
  it('shows the product name and the version reported by the server', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        name: 'Boardcraft',
        version: '1.2.3',
        commit: 'abcdef1234567890',
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/')

    expect(
      screen.getByRole('heading', { name: 'Boardcraft' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('1.2.3')).toBeInTheDocument()
    expect(screen.getByText('abcdef1')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('/api/info', expect.anything())
  })

  it('still renders and says so when the server is not reachable', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')))

    renderAt('/')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Server not reachable',
    )
    expect(
      screen.getByRole('heading', { name: 'Boardcraft' }),
    ).toBeInTheDocument()
  })

  it('treats an error response as not reachable and can retry', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('', { status: 503 }))
      .mockResolvedValueOnce(
        jsonResponse({
          name: 'Boardcraft',
          version: '1.2.3',
          commit: 'unknown',
        }),
      )
    vi.stubGlobal('fetch', fetchMock)

    renderAt('/')
    await screen.findByRole('alert')
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('1.2.3')).toBeInTheDocument()
    expect(screen.queryByText('Commit')).not.toBeInTheDocument()
  })
})

describe('routing', () => {
  it('shows a not-found page for unknown routes', () => {
    vi.stubGlobal('fetch', vi.fn())

    renderAt('/b/some-board-id')

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to Boardcraft' }),
    ).toHaveAttribute('href', '/')
  })
})
