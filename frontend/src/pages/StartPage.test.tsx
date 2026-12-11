import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderAppAt as renderAt } from '@/test/render'
import { json, server } from '@/test/server'

describe('start page', () => {
  it('shows the product name and the version reported by the server', async () => {
    await renderAt('/')

    expect(
      screen.getByRole('heading', { name: 'Boardcraft' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('1.2.3')).toBeInTheDocument()
    expect(screen.getByText('abcdef1')).toBeInTheDocument()
    expect(server.requests('GET', '/api/info')).toHaveLength(1)
  })

  it('treats an error response as not reachable and can retry', async () => {
    let answers = 0
    server.on('GET', '/api/info', () =>
      answers++ === 0
        ? new Response('', { status: 503 })
        : json({ name: 'Boardcraft', version: '1.2.3', commit: 'unknown' }),
    )

    await renderAt('/')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Server not reachable',
    )
    expect(
      screen.getByRole('heading', { name: 'Boardcraft' }),
    ).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(await screen.findByText('1.2.3')).toBeInTheDocument()
    expect(screen.queryByText('Commit')).not.toBeInTheDocument()
  })
})

describe('routing', () => {
  it('shows a not-found page for unknown routes', async () => {
    await renderAt('/b/some-board-id')

    expect(
      screen.getByRole('heading', { name: 'Page not found' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('link', { name: 'Back to Boardcraft' }),
    ).toHaveAttribute('href', '/')
  })
})
