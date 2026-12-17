import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { details } from '@/test/boards'
import { dot, dotPool } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// One element of 120 by 120 at the origin lies around (512, 384), from 452 to
// 572 across: its strip is the top sixth, from 324 to 344, the piles below.
const STRIP = { x: 512, y: 334 }
// With blue and pink, the blue column is the left half, the pink one the right.
const BLUE = { x: 482, y: 400 }
const PINK = { x: 542, y: 400 }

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

const canvas = () =>
  screen.getByRole('application', { name: 'Board', hidden: true })

function pointer(
  type: 'pointerDown' | 'pointerMove' | 'pointerUp',
  x: number,
  y: number,
) {
  fireEvent[type](canvas(), {
    clientX: x,
    clientY: y,
    pointerId: 1,
    button: 0,
    isPrimary: true,
  })
}

function drag(from: { x: number; y: number }, to: { x: number; y: number }) {
  pointer('pointerDown', from.x, from.y)
  pointer('pointerMove', (from.x + to.x) / 2, (from.y + to.y) / 2)
  pointer('pointerMove', to.x, to.y)
  pointer('pointerUp', to.x, to.y)
}

const dots = () =>
  boardServer.live().filter((element) => element.type === 'dot')

const pool = () =>
  boardServer.live().find((element) => element.type === 'dotpool')

describe('dot pools', () => {
  it('are placed with their tool, anonymous and blue', async () => {
    await openBoard()

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Dot pool' },
      ),
    )
    pointer('pointerDown', 512, 384)
    pointer('pointerUp', 512, 384)

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { type: 'dotpool', data: { w: 144, h: 144, colors: ['blue'] } },
      ]),
    )
    expect(pool()!.data).not.toHaveProperty('named')
    expect(document.querySelector('[data-type="dotpool"]')).not.toBeNull()
  })

  it('give a dot of the colour pulled, where it is let go', async () => {
    await openBoard('owner', dotPool('p', { colors: ['blue', 'pink'] }))

    drag(PINK, { x: PINK.x + 300, y: PINK.y })

    await waitFor(() => expect(dots()).toHaveLength(1))
    // Made with its middle under the pointer, at (90, 76), and moved by 300.
    expect(dots()[0].data).toEqual({
      x: 372,
      y: 58,
      w: 36,
      h: 36,
      color: 'pink',
    })
    expect(pool()).toMatchObject({ id: 'p', data: { x: 0, y: 0 } })

    drag(BLUE, { x: BLUE.x, y: BLUE.y + 200 })
    await waitFor(() => expect(dots()).toHaveLength(2))
    expect(dots().map((element) => element.data.color)).toContain('blue')
  })

  it('take a pull back in one undo step', async () => {
    await openBoard('owner', dotPool('p'))

    drag(BLUE, { x: BLUE.x + 300, y: BLUE.y })
    await waitFor(() => expect(dots()).toHaveLength(1))
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))

    await waitFor(() => expect(dots()).toHaveLength(0))
    expect(pool()).toMatchObject({ data: { x: 0, y: 0 } })
  })

  it('write the name onto dots of a named pool', async () => {
    await openBoard('owner', dotPool('p', { named: true }))

    drag(BLUE, { x: BLUE.x + 300, y: BLUE.y })

    await waitFor(() => expect(dots()).toHaveLength(1))
    expect(dots()[0].data).toMatchObject({ name: 'Ada Lovelace' })
    // Who placed it can be seen, and nobody's pointer was hidden.
    expect(document.querySelector('[data-type="dot"] text')).toHaveTextContent(
      'AL',
    )
    expect(
      boardServer.last
        .sentOf('cursor')
        .some((message) => message.hidden === true),
    ).toBe(false)
  })

  it('hide the pointer and the selection while a dot is pulled anonymously', async () => {
    await openBoard('owner', dotPool('p'))
    pointer('pointerMove', 300, 300)
    await waitFor(() =>
      expect(boardServer.last.sentOf('cursor')).toHaveLength(1),
    )

    drag(BLUE, { x: BLUE.x + 300, y: BLUE.y })
    await waitFor(() => expect(dots()).toHaveLength(1))
    // Moved on right after letting go: still hidden.
    pointer('pointerMove', 900, 500)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const cursors = boardServer.last.sentOf('cursor')
    expect(cursors.slice(1)).toEqual([{ type: 'cursor', hidden: true }])
    expect(dots()[0].data).not.toHaveProperty('name')
    // The new dot is selected here, but the others are not told.
    const id = dots()[0].id
    expect(
      boardServer.last
        .sentOf('selection')
        .some((message) => (message.ids as string[]).includes(id)),
    ).toBe(false)
  })

  it('move when dragged by their strip', async () => {
    await openBoard('owner', dotPool('p'))

    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y })

    await waitFor(() => expect(pool()).toMatchObject({ data: { x: 200 } }))
    expect(dots()).toHaveLength(0)
  })

  it('still give dots when locked, but stay in place', async () => {
    await openBoard('owner', dotPool('p', { locked: true }))

    drag(BLUE, { x: BLUE.x + 300, y: BLUE.y })
    await waitFor(() => expect(dots()).toHaveLength(1))
    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y + 200 })

    expect(pool()).toMatchObject({ data: { x: 0, y: 0, locked: true } })
  })

  it('give viewers nothing', async () => {
    await openBoard('viewer', dotPool('p'))

    drag(BLUE, { x: BLUE.x + 300, y: BLUE.y })

    expect(dots()).toHaveLength(0)
  })

  it('change their colours and names in the settings', async () => {
    await openBoard('owner', dotPool('p'))
    pointer('pointerDown', BLUE.x, BLUE.y)
    pointer('pointerUp', BLUE.x, BLUE.y)

    await userEvent.click(
      await screen.findByRole('button', { name: 'Dot pool settings' }),
    )
    const settings = await screen.findByRole('dialog', {
      name: 'Dot pool settings',
    })
    const colours = within(settings).getByRole('group', {
      name: 'Colours of the dots',
    })
    // The only colour cannot be switched off.
    expect(within(colours).getByRole('button', { name: 'Blue' })).toBeDisabled()
    await userEvent.click(
      within(colours).getByRole('button', { name: 'Green' }),
    )
    await waitFor(() =>
      expect(pool()).toMatchObject({ data: { colors: ['blue', 'green'] } }),
    )
    await userEvent.click(within(colours).getByRole('button', { name: 'Blue' }))
    await waitFor(() =>
      expect(pool()).toMatchObject({ data: { colors: ['green'] } }),
    )

    await userEvent.click(
      within(settings).getByRole('switch', { name: 'Show names on dots' }),
    )
    await waitFor(() => expect(pool()).toMatchObject({ data: { named: true } }))
    expect(settings).toHaveTextContent('Each dot shows who placed it.')
  })

  it('give a dot beside the pool with Enter and from the selection bar', async () => {
    await openBoard('owner', dotPool('p', { colors: ['red', 'blue'] }))

    pointer('pointerDown', BLUE.x, BLUE.y)
    pointer('pointerUp', BLUE.x, BLUE.y)
    fireEvent.keyDown(canvas(), { key: 'Enter' })

    await waitFor(() => expect(dots()).toHaveLength(1))
    expect(dots()[0].data).toMatchObject({ x: 136, y: 0, color: 'red' })

    pointer('pointerDown', BLUE.x, BLUE.y)
    pointer('pointerUp', BLUE.x, BLUE.y)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Take a dot' }),
    )
    // Below the dot taken before.
    await waitFor(() => expect(dots()).toHaveLength(2))
    expect(dots().map((element) => element.data.y)).toEqual(
      expect.arrayContaining([0, 44]),
    )
  })

  it('read out their colours and names', async () => {
    await openBoard(
      'owner',
      dotPool('p', { colors: ['blue', 'pink'], x: -300 }),
      dot('d', { name: 'Ada Lovelace', color: 'green', x: 300 }),
    )

    expect(document.querySelector('[data-type="dot"] title')).toHaveTextContent(
      'Ada Lovelace',
    )
  })
})
