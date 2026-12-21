import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { details } from '@/test/boards'
import { note, wheel } from '@/test/elements'
import { setMediaQuery } from '@/test/media'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement, WheelData } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// A wheel of 400 by 460 at the origin lies from 312 to 712 across and 154 to
// 614 down: its disc has the radius 184 around (512, 354), the spin button 29.
const HUB = { x: 512, y: 354 }
const RIM = { x: 512, y: 190 }
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)'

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

function click(where: { x: number; y: number }, shiftKey = false) {
  for (const type of ['pointerDown', 'pointerUp'] as const) {
    fireEvent[type](canvas(), {
      clientX: where.x,
      clientY: where.y,
      pointerId: 1,
      button: 0,
      isPrimary: true,
      shiftKey,
    })
  }
}

const stored = (id = 'w') =>
  boardServer.live().find((element) => element.id === id)?.data as
    WheelData | undefined
const said = () =>
  document.querySelector('[data-slot="board-announcer"]')?.textContent ?? ''
const line = () => document.querySelector('[data-wheel-line]')

describe('wheels of fortune', () => {
  it('are placed with their tool, empty', async () => {
    await openBoard()

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Wheel of fortune' },
      ),
    )
    click({ x: 512, y: 384 })

    await waitFor(() =>
      expect(
        boardServer.live().find((element) => element.type === 'wheel'),
      ).toMatchObject({ data: { entries: [] } }),
    )
    expect(line()).toHaveTextContent('Add entries to spin')
  })

  it('spin with a press on the button in the middle, picked by the server', async () => {
    setMediaQuery(REDUCED_MOTION, true)
    boardServer.wheelRandom = () => 0.5
    await openBoard('owner', wheel('w'))
    expect(line()).toHaveTextContent('Press the middle to spin')
    expect(document.querySelectorAll('[data-wheel-slice]')).toHaveLength(3)

    click(HUB)

    await waitFor(() => expect(stored()?.spin?.winner).toBe('b'))
    // The press does not select the wheel.
    expect(
      screen.queryByRole('button', { name: 'Wheel settings' }),
    ).not.toBeInTheDocument()
    // With reduced motion, the pick shows at once, and is said.
    await waitFor(() => expect(line()).toHaveTextContent('Bob'))
    expect(line()).toHaveAttribute('data-wheel-line', 'pick')
    expect(said()).toContain('The wheel picked Bob.')
    // The disc rests with the pointer in Bob's slice: 120° to 240°, at the middle.
    expect(
      document.querySelector('[data-wheel-disc]')!.getAttribute('transform'),
    ).toMatch(/^rotate\(180 /)
  })

  it('turn for a moment before they show the pick', async () => {
    boardServer.wheelRandom = () => 0
    await openBoard('owner', wheel('w'))

    click(HUB)

    await waitFor(() => expect(stored()?.spin?.winner).toBe('a'))
    // While it turns, the line names nobody.
    await waitFor(() => expect(line()).toBeNull())
    expect(said()).not.toContain('The wheel picked')
  })

  it('do not spin for a viewer', async () => {
    await openBoard('viewer', wheel('w'))

    click(HUB)

    await act(() => new Promise((resolve) => setTimeout(resolve, 50)))
    expect(stored()?.spin).toBeUndefined()
    expect(line()).toBeNull()
  })

  it('take their entries from the settings, the people and selected notes', async () => {
    await openBoard(
      'owner',
      wheel('w', { entries: [] }),
      note('n', { x: 700, y: 0, w: 100, h: 100, text: 'Budget' }),
    )
    click(RIM)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Wheel settings' }),
    )
    const entries = await screen.findByLabelText('Entries')
    await userEvent.type(entries, 'Hiring{Enter}Roadmap')
    fireEvent.blur(entries)

    await waitFor(() =>
      expect(stored()?.entries.map((entry) => entry.text)).toEqual([
        'Hiring',
        'Roadmap',
      ]),
    )

    await userEvent.click(
      screen.getByRole('button', { name: 'Add people on the board' }),
    )
    await waitFor(() => expect(stored()?.entries).toHaveLength(3))
    expect(stored()!.entries[2].text).toBe(boardServer.last.person!.name)
  })

  it('add the texts of notes selected with them', async () => {
    await openBoard(
      'owner',
      wheel('w', { entries: [] }),
      note('n', { x: 500, y: 0, w: 100, h: 100, text: 'Budget' }),
    )
    // With the note, the view centres on both: the wheel lies from 212 to 612
    // across, the note from 712 to 812 and 154 to 254 down.
    click({ x: 412, y: 190 })
    click({ x: 762, y: 204 }, true)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Wheel settings' }),
    )
    await userEvent.click(
      screen.getByRole('button', { name: 'Add the selected note' }),
    )

    await waitFor(() =>
      expect(stored()?.entries.map((entry) => entry.text)).toEqual(['Budget']),
    )
  })

  it('take picks out with "Each only once" until starting over', async () => {
    setMediaQuery(REDUCED_MOTION, true)
    boardServer.wheelRandom = () => 0
    await openBoard('owner', wheel('w', { once: true }))
    click(RIM)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Wheel settings' }),
    )
    expect(screen.getByRole('switch', { name: 'Each only once' })).toBeChecked()
    expect(screen.getByText('3 of 3 left')).toBeInTheDocument()

    await userEvent.click(
      within(
        document.querySelector<HTMLElement>('[data-slot="wheel-settings"]')!,
      ).getByRole('button', { name: 'Spin' }),
    )

    await waitFor(() => expect(stored()?.out).toEqual(['a']))
    expect(await screen.findByText('2 of 3 left')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: 'Start over' }))
    await waitFor(() => expect(stored()?.out).toBeUndefined())
    expect(stored()?.spin).toBeUndefined()
  })
})
