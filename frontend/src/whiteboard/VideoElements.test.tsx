import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { details } from '@/test/boards'
import { video } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { refusal, server } from '@/test/server'

import type { BoardElement } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

const LINK = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=43'

beforeEach(() => {
  server.on('POST', '/api/boards/b-sprint/opened', () => undefined)
  localStorage.setItem(SNAP_GRID_KEY, 'off')
  localStorage.setItem(SNAP_ELEMENTS_KEY, 'off')
})

async function openBoard(role: Role = 'owner', ...elements: BoardElement[]) {
  server.on('GET', '/api/boards/b-sprint', details({ role }))
  boardServer.role = role
  boardServer.has(...elements)
  await renderAppAt('/b/b-sprint')
  await screen.findByRole('application', { name: 'Board' })
  await waitFor(() =>
    expect(screen.queryByText('Loading board…')).not.toBeInTheDocument(),
  )
}

function resolves() {
  server.on('POST', '/api/boards/b-sprint/videos', () => ({
    provider: 'youtube',
    video: 'dQw4w9WgXcQ',
    hash: null,
    start: 43,
    title: 'A song',
    image: 'preview-1',
    width: 480,
    height: 360,
  }))
}

const tools = () => screen.getByRole('toolbar', { name: 'Tools' })
const players = () => document.querySelectorAll('iframe[data-player-of]')

describe('video elements', () => {
  it('are added from a link in the dialog of the toolbar', async () => {
    resolves()
    await openBoard()

    await userEvent.click(
      within(tools()).getByRole('button', { name: 'Video' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Video' })
    await userEvent.type(within(dialog).getByLabelText('Link'), LINK)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add video' }),
    )

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        {
          type: 'video',
          data: {
            w: 480,
            h: 270,
            provider: 'youtube',
            video: 'dQw4w9WgXcQ',
            start: 43,
            title: 'A song',
            image: 'preview-1',
            together: false,
          },
        },
      ]),
    )
    expect(
      server.requests('POST', '/api/boards/b-sprint/videos')[0].body,
    ).toEqual({ url: LINK })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    // The board shows the picture Boardcraft keeps, and nothing of the provider.
    expect(
      document.querySelector('[data-type="video"] image')?.getAttribute('href'),
    ).toBe('/api/images/preview-1')
    expect(players()).toHaveLength(0)
  })

  it('say in the dialog why a link is refused', async () => {
    server.on('POST', '/api/boards/b-sprint/videos', () =>
      refusal(422, 'video_unavailable'),
    )
    await openBoard()

    await userEvent.click(
      within(tools()).getByRole('button', { name: 'Video' }),
    )
    const dialog = await screen.findByRole('dialog', { name: 'Video' })
    await userEvent.type(
      within(dialog).getByLabelText('Link'),
      'https://example.com/x',
    )
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add video' }),
    )
    expect(
      await within(dialog).findByText(
        'Only videos of YouTube and Vimeo can be shown.',
      ),
    ).toBeInTheDocument()
    expect(server.requests('POST', '/api/boards/b-sprint/videos')).toHaveLength(
      0,
    )

    await userEvent.clear(within(dialog).getByLabelText('Link'))
    await userEvent.type(within(dialog).getByLabelText('Link'), LINK)
    await userEvent.click(
      within(dialog).getByRole('button', { name: 'Add video' }),
    )
    expect(
      await within(dialog).findByText(
        'This video is not available to the public.',
      ),
    ).toBeInTheDocument()
    expect(boardServer.live()).toHaveLength(0)
  })

  it('are added by pasting a link onto the board', async () => {
    resolves()
    await openBoard()

    fireEvent.paste(document.body, {
      clipboardData: {
        files: [],
        items: [],
        getData: (type: string) => (type === 'text/plain' ? ` ${LINK} ` : ''),
      },
    })

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([{ type: 'video' }]),
    )
    expect(
      server.requests('POST', '/api/boards/b-sprint/videos')[0].body,
    ).toEqual({ url: LINK })
  })

  it('play for one person alone in the privacy-enhanced player', async () => {
    await openBoard('viewer', video('v', { start: 43 }))

    expect(players()).toHaveLength(0)
    await userEvent.click(
      screen.getByRole('button', { name: 'Play A song (YouTube)' }),
    )

    expect(players()).toHaveLength(1)
    const src = new URL(players()[0].getAttribute('src')!)
    expect(src.origin).toBe('https://www.youtube-nocookie.com')
    expect(src.pathname).toBe('/embed/dQw4w9WgXcQ')
    expect(src.searchParams.get('start')).toBe('43')
    expect(src.searchParams.get('controls')).toBe('1')
    // Nothing reaches the others.
    expect(boardServer.last.sentOf('video')).toHaveLength(0)

    await userEvent.click(
      screen.getByRole('button', { name: 'Close A song (YouTube)' }),
    )
    expect(players()).toHaveLength(0)
  })

  it('are played for everybody by an editor', async () => {
    await openBoard('editor', video('v', { together: true, start: 10 }))

    await userEvent.click(
      screen.getByRole('button', {
        name: 'Play A song (YouTube) for everybody',
      }),
    )

    expect(boardServer.last.sentOf('video')).toMatchObject([
      { element: 'v', action: 'play', at: 10_000 },
    ])
    await waitFor(() => expect(players()).toHaveLength(1))
    const src = new URL(players()[0].getAttribute('src')!)
    expect(src.searchParams.get('controls')).toBe('0')
    const controls = screen.getByRole('group', {
      name: 'A song (YouTube), played for everybody',
    })
    await userEvent.click(
      within(controls).getByRole('button', {
        name: 'Pause A song (YouTube) for everybody',
      }),
    )
    expect(boardServer.last.sentOf('video')[1]).toMatchObject({
      element: 'v',
      action: 'pause',
    })
  })

  it('played for everybody are followed by viewers without controls', async () => {
    boardServer.elementVideos.set('v', {
      state: 'playing',
      positionMs: 0,
      since: boardServer.now() - 40_000,
    })
    await openBoard('viewer', video('v', { together: true }))

    await waitFor(() => expect(players()).toHaveLength(1))
    // Somebody who comes 40 seconds later starts at about 0:40.
    const start = Number(
      new URL(players()[0].getAttribute('src')!).searchParams.get('start'),
    )
    expect(start).toBeGreaterThanOrEqual(39)
    expect(start).toBeLessThanOrEqual(41)
    const controls = screen.getByRole('group', {
      name: 'A song (YouTube), played for everybody',
    })
    expect(
      within(controls).queryByRole('button', { name: /^Pause/ }),
    ).not.toBeInTheDocument()

    act(() => boardServer.setElementVideo('v', null))
    expect(players()).toHaveLength(0)
  })

  it('are switched to be played for everybody in the bar at the selection', async () => {
    await openBoard('owner', video('v'))

    // The middle of the window, where the board shows the video, below its frame.
    const canvas = screen.getByRole('application', {
      name: 'Board',
      hidden: true,
    })
    for (const type of ['pointerDown', 'pointerUp'] as const) {
      fireEvent[type](canvas, {
        clientX: 300,
        clientY: 384,
        pointerId: 1,
        button: 0,
      })
    }
    const bar = await screen.findByRole('toolbar', { name: 'Selection' })
    await userEvent.click(
      within(bar).getByRole('button', { name: 'Play for everybody' }),
    )
    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { id: 'v', data: { together: true } },
      ]),
    )
  })

  it('are not offered while videos are switched off', async () => {
    server.session = { ...server.session, videos: false }
    await openBoard('owner', video('v'))

    expect(
      within(tools()).queryByRole('button', { name: 'Video' }),
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: /^Play / }),
    ).not.toBeInTheDocument()
    // The picture still shows, without the play symbol.
    expect(document.querySelector('[data-type="video"] image')).not.toBeNull()
    expect(
      screen.getByRole('application', { name: 'Board', hidden: true }),
    ).toHaveAttribute('data-videos', 'off')
  })

  it('are not offered to viewers to add', async () => {
    await openBoard('viewer')

    expect(
      within(tools()).queryByRole('button', { name: 'Video' }),
    ).not.toBeInTheDocument()
  })
})
