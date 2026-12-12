import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from '@/whiteboard/snapping'

import { boardServer } from './boardServer'
import { details } from './boards'
import { note } from './elements'
import { renderAppAt } from './render'
import { json, server } from './server'

// The whole application, with a checker that believes it is release 1.2.3 and
// is told by the test which build is deployed.
const deployment = vi.hoisted(() => ({
  build: { version: '1.2.3', commit: 'aaa' } as {
    version: string
    commit: string
  } | null,
  checks: 0,
  reload: vi.fn(),
}))

vi.mock('@/lib/updates', async (importOriginal) => {
  const original = await importOriginal<typeof import('@/lib/updates')>()
  return {
    ...original,
    OWN_BUILD: { version: '1.2.3', commit: 'aaa' },
    updates: new original.UpdateChecker({
      own: { version: '1.2.3', commit: 'aaa' },
      fetchBuild: async () => {
        deployment.checks++
        return deployment.build
      },
      reload: () => deployment.reload(),
    }),
  }
})

const { updates } = await import('@/lib/updates')

beforeEach(async () => {
  // Every test starts with nothing announced and nothing closed.
  deployment.build = { version: '1.2.3', commit: 'aaa' }
  await updates.check()
  updates.dismiss()
  deployment.build = { version: '1.2.4', commit: 'bbb' }
  deployment.checks = 0
  deployment.reload.mockReset()
})

const notice = () =>
  screen.findByText('A new version of Boardcraft is available.')

describe('the update notice in the application', () => {
  it('appears on the overview without moving the focus', async () => {
    await renderAppAt('/')
    const before = document.activeElement
    expect(await notice()).toBeInTheDocument()
    expect(document.activeElement).toBe(before)
  })

  it('appears on the sign-in page', async () => {
    server.signedOut()
    await renderAppAt('/sign-in')
    expect(await notice()).toBeInTheDocument()
  })

  it('appears on a board', async () => {
    server.on('POST', '/api/boards/b-sprint/opened', () => undefined)
    server.on('GET', '/api/boards/b-sprint', details({ role: 'owner' }))
    await renderAppAt('/b/b-sprint')
    await screen.findByRole('application', { name: 'Board' })
    expect(await notice()).toBeInTheDocument()
  })
})

describe('the update notice on a board', () => {
  const CENTER = { x: 512, y: 384 }

  beforeEach(() => {
    localStorage.setItem(SNAP_GRID_KEY, 'off')
    localStorage.setItem(SNAP_ELEMENTS_KEY, 'off')
    server.on('POST', '/api/boards/b-sprint/opened', () => undefined)
    server.on('GET', '/api/boards/b-sprint', details({ role: 'owner' }))
  })

  async function openBoard() {
    boardServer.has(note('a'))
    await renderAppAt('/b/b-sprint')
    await screen.findByRole('application', { name: 'Board' })
    await waitFor(() =>
      expect(screen.queryByText('Loading board…')).not.toBeInTheDocument(),
    )
  }

  function move(by: number) {
    const canvas = screen.getByRole('application', {
      name: 'Board',
      hidden: true,
    })
    const at = (x: number, y: number) => ({
      clientX: x,
      clientY: y,
      pointerId: 1,
      button: 0,
    })
    fireEvent.pointerDown(canvas, at(CENTER.x, CENTER.y))
    fireEvent.pointerMove(canvas, at(CENTER.x + by / 2, CENTER.y))
    fireEvent.pointerMove(canvas, at(CENTER.x + by, CENTER.y))
    fireEvent.pointerUp(canvas, at(CENTER.x + by, CENTER.y))
  }

  it('waits for the server to confirm a change before it reloads', async () => {
    await openBoard()
    await notice()

    act(() => boardServer.hold())
    move(100)
    await userEvent.click(screen.getByRole('button', { name: 'Reload now' }))

    expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled()
    expect(deployment.reload).not.toHaveBeenCalled()

    act(() => boardServer.release())
    await waitFor(() => expect(deployment.reload).toHaveBeenCalledTimes(1))
    expect(
      boardServer.live().find((element) => element.id === 'a')?.data,
    ).toMatchObject({ x: 100 })
  })

  it('checks again when the live connection comes back', async () => {
    deployment.build = { version: '1.2.3', commit: 'aaa' }
    await openBoard()
    await waitFor(() => expect(deployment.checks).toBeGreaterThan(0))
    const before = deployment.checks

    act(() => boardServer.cut())
    await waitFor(() => expect(deployment.checks).toBe(before + 1), {
      timeout: 3_000,
    })
  })
})

describe('the versions of web app and server', () => {
  function serverReports(version: string) {
    server.on(
      'GET',
      '/api/info',
      json({ name: 'Boardcraft', version, commit: 'ccc' }),
    )
  }

  it('shows one version on the sign-in page while both agree', async () => {
    server.signedOut()
    await renderAppAt('/sign-in')
    expect(await screen.findByText('1.2.3')).toBeInTheDocument()
    expect(screen.queryByText(/versions differ/)).toBeNull()
  })

  it('shows both on the sign-in page when they differ', async () => {
    serverReports('1.2.5')
    server.signedOut()
    await renderAppAt('/sign-in')
    expect(await screen.findByText('1.2.5')).toBeInTheDocument()
    expect(screen.getByText('1.2.3')).toBeInTheDocument()
    expect(screen.getByText(/versions differ/)).toBeInTheDocument()
  })

  it('shows both in the settings when they differ', async () => {
    serverReports('1.2.5')
    await renderAppAt('/settings')
    const about = screen.getByRole('region', { name: 'About' })
    expect(await within(about).findByText('1.2.5')).toBeInTheDocument()
    expect(within(about).getByText('Web app')).toBeInTheDocument()
    expect(within(about).getByText('1.2.3')).toBeInTheDocument()
    expect(
      within(about).getByText(
        'The web app and the server run different versions.',
      ),
    ).toBeInTheDocument()
  })

  it('shows one version in the settings while both agree', async () => {
    serverReports('1.2.3')
    await renderAppAt('/settings')
    const about = screen.getByRole('region', { name: 'About' })
    expect(await within(about).findByText('1.2.3')).toBeInTheDocument()
    expect(within(about).queryByText('Web app')).toBeNull()
  })
})
