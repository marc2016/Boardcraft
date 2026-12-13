import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { details } from '@/test/boards'
import { note, pad } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// One element of 100 by 100 at the origin lies around (512, 384): its glued
// strip is the top sixth, from 334 to about 351, and the sheet below it.
const SHEET = { x: 512, y: 400 }
const STRIP = { x: 512, y: 340 }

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
  })
}

function drag(from: { x: number; y: number }, to: { x: number; y: number }) {
  pointer('pointerDown', from.x, from.y)
  pointer('pointerMove', (from.x + to.x) / 2, (from.y + to.y) / 2)
  pointer('pointerMove', to.x, to.y)
  pointer('pointerUp', to.x, to.y)
}

const notes = () =>
  boardServer.live().filter((element) => element.type === 'note')

describe('note pads', () => {
  it('are placed with their tool in the colour of new notes', async () => {
    await openBoard()

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Note pad' },
      ),
    )
    pointer('pointerDown', 512, 384)
    pointer('pointerUp', 512, 384)

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { type: 'pad', data: { w: 144, h: 144, color: 'yellow' } },
      ]),
    )
    expect(document.querySelector('[data-type="pad"]')).not.toBeNull()
  })

  it('tear off a note of their colour and size by a drag on the sheet', async () => {
    await openBoard('owner', pad('p', { color: 'blue', w: 100, h: 100 }))

    drag(SHEET, { x: SHEET.x + 300, y: SHEET.y })

    await waitFor(() => expect(notes()).toHaveLength(1))
    expect(notes()[0]).toMatchObject({
      data: { x: 300, y: 0, w: 100, h: 100, color: 'blue', text: '' },
    })
    expect(
      boardServer.live().find((element) => element.id === 'p'),
    ).toMatchObject({ data: { x: 0, y: 0 } })
    // The new note is open for writing.
    expect(await screen.findByRole('textbox')).toHaveFocus()
  })

  it('take the tear back in one undo step', async () => {
    await openBoard('owner', pad('p'))

    drag(SHEET, { x: SHEET.x + 300, y: SHEET.y })
    await waitFor(() => expect(notes()).toHaveLength(1))
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument(),
    )
    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))

    await waitFor(() => expect(notes()).toHaveLength(0))
    expect(boardServer.live()).toMatchObject([{ id: 'p', data: { x: 0 } }])
  })

  it('stack a note torn off onto another note', async () => {
    await openBoard('owner', pad('p'), note('n', { x: 300, y: 0 }))

    // Both lie around the middle now: the pad from 312 to 412 across.
    drag({ x: 362, y: 400 }, { x: 662, y: 400 })

    await waitFor(() => expect(notes()).toHaveLength(2))
    const torn = notes().find((element) => element.id !== 'n')!
    expect(torn.data).toMatchObject({ x: 300, y: 0, stacked: true })
  })

  it('move when dragged by their glued strip', async () => {
    await openBoard('owner', pad('p'))

    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y })

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        { id: 'p', data: { x: 200, y: 0 } },
      ]),
    )
    expect(notes()).toHaveLength(0)
  })

  it('still give notes when locked, but stay in place', async () => {
    await openBoard('owner', pad('p', { locked: true }))

    drag(SHEET, { x: SHEET.x + 300, y: SHEET.y })
    await waitFor(() => expect(notes()).toHaveLength(1))
    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y + 200 })

    expect(
      boardServer.live().find((element) => element.id === 'p'),
    ).toMatchObject({ data: { x: 0, y: 0, locked: true } })
  })

  it('give viewers nothing', async () => {
    await openBoard('viewer', pad('p'))

    drag(SHEET, { x: SHEET.x + 300, y: SHEET.y })

    expect(notes()).toHaveLength(0)
  })

  it('tear off a note beside the pad with Enter and from the selection bar', async () => {
    await openBoard('owner', pad('p', { color: 'pink' }))

    pointer('pointerDown', SHEET.x, SHEET.y)
    pointer('pointerUp', SHEET.x, SHEET.y)
    fireEvent.keyDown(canvas(), { key: 'Enter' })

    await waitFor(() => expect(notes()).toHaveLength(1))
    expect(notes()[0].data).toMatchObject({
      x: 124,
      y: 0,
      color: 'pink',
      text: '',
    })
    expect(await screen.findByRole('textbox')).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument(),
    )

    pointer('pointerDown', SHEET.x, SHEET.y)
    pointer('pointerUp', SHEET.x, SHEET.y)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Tear off a note' }),
    )
    // Past the note torn off before.
    await waitFor(() => expect(notes()).toHaveLength(2))
    expect(
      notes()
        .map((element) => element.data.x)
        .sort(),
    ).toEqual([124, 248])
  })
})
