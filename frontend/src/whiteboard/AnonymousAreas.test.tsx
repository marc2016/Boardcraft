import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import { boardServer } from '@/test/boardServer'
import { details } from '@/test/boards'
import { anonymousArea, note } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// The first view shows everything, its middle in the middle of the window of
// 1024 by 768, at zoom 1 as long as it fits into 900 by 576.
let origin = { x: 512, y: 384 }
const at = (x: number, y: number) => ({ x: origin.x + x, y: origin.y + y })

beforeEach(() => {
  server.on('POST', '/api/boards/b-sprint/opened', () => undefined)
  localStorage.setItem(SNAP_GRID_KEY, 'off')
  localStorage.setItem(SNAP_ELEMENTS_KEY, 'off')
})

async function openBoard(
  ...elements: (BoardElement & {
    data: { x: number; y: number; w: number; h: number }
  })[]
) {
  const left = Math.min(...elements.map(({ data }) => data.x))
  const right = Math.max(...elements.map(({ data }) => data.x + data.w))
  const top = Math.min(...elements.map(({ data }) => data.y))
  const bottom = Math.max(...elements.map(({ data }) => data.y + data.h))
  origin =
    elements.length === 0
      ? { x: 512, y: 384 }
      : { x: 512 - (left + right) / 2, y: 384 - (top + bottom) / 2 }
  server.on('GET', '/api/boards/b-sprint', details({ role: 'owner' }))
  boardServer.role = 'owner'
  boardServer.has(...elements)
  await renderAppAt('/b/b-sprint')
  await screen.findByRole('application', { name: 'Board' })
  await waitFor(() =>
    expect(screen.queryByText('Loading board…')).not.toBeInTheDocument(),
  )
}

const canvas = () =>
  screen.getByRole('application', { name: 'Board', hidden: true })

function pointer(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp',
  { x, y }: { x: number; y: number },
) {
  fireEvent[type](canvas(), {
    clientX: x,
    clientY: y,
    pointerId: 1,
    button: 0,
    isPrimary: true,
  })
}

const areas = () =>
  boardServer.live().filter((element) => element.type === 'room')

async function chooseTool() {
  await userEvent.click(
    within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole('button', {
      name: 'Anonymous area',
    }),
  )
}

function joins(accountId: string, name: string) {
  boardServer.next = { accountId, name }
  let socket!: ReturnType<typeof boardServer.connect>
  act(() => {
    socket = boardServer.connect()
    boardServer.accept()
  })
  return socket
}

/** Waits for the pointer messages to go out: they are sent at most 20 times a second. */
const settle = () =>
  act(() => new Promise((resolve) => setTimeout(resolve, 120)))

describe('anonymous areas', () => {
  it('are drawn by dragging a frame', async () => {
    await openBoard()
    await chooseTool()

    pointer('pointerDown', at(-200, -200))
    pointer('pointerMove', at(100, 0))
    pointer('pointerMove', at(400, 200))
    pointer('pointerUp', at(400, 200))

    await waitFor(() =>
      expect(areas()).toMatchObject([
        {
          type: 'room',
          data: {
            x: -200,
            y: -200,
            w: 600,
            h: 400,
            label: '',
            anonymous: true,
          },
        },
      ]),
    )
    expect(
      document.querySelector('[data-type="room"] [data-slot="area-mark"]'),
    ).not.toBeNull()
    expect(document.querySelector('[data-slot="room-name"]')).toHaveTextContent(
      'Anonymous area',
    )
  })

  it('never get smaller than a room, and are placed by a click', async () => {
    await openBoard()
    await chooseTool()
    pointer('pointerDown', at(0, 0))
    pointer('pointerMove', at(50, 50))
    pointer('pointerMove', at(100, 60))
    pointer('pointerUp', at(100, 60))
    await waitFor(() =>
      expect(areas()[0]?.data).toMatchObject({ w: 400, h: 300 }),
    )

    await chooseTool()
    pointer('pointerDown', at(2000, 0))
    pointer('pointerUp', at(2000, 0))
    await waitFor(() => expect(areas()).toHaveLength(2))
    expect(areas()[1].data).toMatchObject({
      x: 1600,
      y: -300,
      w: 800,
      h: 600,
      anonymous: true,
    })
  })

  it('hide the pointer from the others while it is inside, and show it again outside', async () => {
    await openBoard(anonymousArea('area', { x: -400, y: -250, h: 500 }))

    pointer('pointerMove', at(-450, 0))
    await settle()
    pointer('pointerMove', at(0, 0))
    await settle()
    pointer('pointerMove', at(200, 100))
    await settle()
    pointer('pointerMove', at(450, 100))
    await settle()

    expect(boardServer.last.sentOf('cursor')).toEqual([
      { type: 'cursor', x: -450, y: 0 },
      { type: 'cursor', hidden: true },
      { type: 'cursor', x: 450, y: 100 },
    ])
  })

  it('do not show the pointers of others inside them', async () => {
    await openBoard(anonymousArea('area', { x: -400, y: -250, h: 500 }))
    const grace = joins('grace', 'Grace Hopper')

    act(() => grace.send(JSON.stringify({ type: 'cursor', x: -450, y: 0 })))
    expect(document.querySelector('[data-slot="remote-cursor"]')).not.toBeNull()

    // An app that does not know anonymous areas still sends the pointer.
    act(() => grace.send(JSON.stringify({ type: 'cursor', x: 50, y: 50 })))
    expect(document.querySelector('[data-slot="remote-cursor"]')).toBeNull()
  })

  it('do not tell the others who selected what lies in them', async () => {
    await openBoard(
      anonymousArea('area', { x: 0, y: 0, w: 400, h: 400 }),
      note('inside', { x: 100, y: 100 }),
      note('outside', { x: 500, y: 100 }),
    )

    pointer('pointerDown', at(150, 150))
    pointer('pointerUp', at(150, 150))
    pointer('pointerDown', at(550, 150))
    pointer('pointerUp', at(550, 150))
    await waitFor(() =>
      expect(boardServer.last.sentOf('selection').at(-1)).toEqual({
        type: 'selection',
        ids: ['outside'],
      }),
    )
    expect(
      boardServer.last
        .sentOf('selection')
        .some((message) => (message.ids as string[]).includes('inside')),
    ).toBe(false)

    // Dragged into the area, the note stops showing who holds it.
    pointer('pointerDown', at(550, 150))
    pointer('pointerMove', at(450, 200))
    pointer('pointerMove', at(250, 250))
    pointer('pointerUp', at(250, 250))
    await waitFor(() =>
      expect(boardServer.last.sentOf('selection').at(-1)).toEqual({
        type: 'selection',
        ids: [],
      }),
    )
  })
})
