import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer, voterOf } from '@/test/boardServer'
import { details } from '@/test/boards'
import { meter } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement, MoodData } from './model'
import { moodKey } from './mood'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// A meter of 400 by 120 at the origin lies around (512, 384), from 312 to 712
// across and 324 to 444 down: its strip is 324 to 344, the scale runs at 394
// from 372 (0) to 652 (100), 2.8 to a step.
const STRIP = { x: 512, y: 334 }
const at = (value: number) => ({ x: 372 + 2.8 * value, y: 394 })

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

function click(where: { x: number; y: number }) {
  pointer('pointerDown', where.x, where.y)
  pointer('pointerUp', where.x, where.y)
}

const stored = () =>
  boardServer.live().find((element) => element.type === 'mood')
const votes = () => (stored()?.data as MoodData | undefined)?.votes ?? []
const adasKey = (id = 'm') =>
  moodKey(voterOf(boardServer.last.person!.accountId), id)

describe('mood meters', () => {
  it('are placed with their tool, anonymous and empty', async () => {
    await openBoard()

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Mood meter' },
      ),
    )
    click({ x: 512, y: 384 })

    await waitFor(() => expect(stored()).toMatchObject({ data: { votes: [] } }))
    expect(stored()!.data).not.toHaveProperty('named')
  })

  it('show one’s own slider dashed until one answers', async () => {
    await openBoard('owner', meter('m'))

    expect(
      document.querySelector('[data-mood-knob="ghost"] title'),
    ).toHaveTextContent('Press the scale to place your slider')
  })

  it('place one’s own slider where the scale is pressed and dragged', async () => {
    await openBoard('owner', meter('m'))

    click(at(75))
    await waitFor(() =>
      expect(votes()).toEqual([{ key: adasKey(), value: 75 }]),
    )

    drag(at(75), at(0))
    await waitFor(() => expect(votes()).toEqual([{ key: adasKey(), value: 0 }]))
    // Only the end of the drag is sent, and the meter is not selected.
    expect(boardServer.moodMessages).toHaveLength(2)
    expect(document.querySelector('[data-mood-knob="ghost"]')).toBeNull()
    expect(document.querySelector('[data-mood-knob="mine"]')).toHaveAttribute(
      'data-value',
      '0',
    )
    expect(
      screen.queryByRole('button', { name: 'Mood meter settings' }),
    ).not.toBeInTheDocument()
  })

  it('keep the others’ sliders and draw the average', async () => {
    await openBoard(
      'owner',
      meter('m', {
        votes: [
          { key: 'a'.repeat(32), value: 20 },
          { key: 'b'.repeat(32), value: 40 },
        ],
      }),
    )

    click(at(90))

    await waitFor(() => expect(votes()).toHaveLength(3))
    expect(document.querySelector('[data-mood-average]')).toHaveAttribute(
      'data-mood-average',
      '50',
    )
    expect(
      document
        .querySelector('[data-type="mood"]')
        ?.getAttribute('aria-label') ?? canvas().textContent,
    ).toBeDefined()
  })

  it('hide the pointer and the selection while one answers anonymously', async () => {
    await openBoard('owner', meter('m'))
    pointer('pointerMove', 300, 300)
    await waitFor(() =>
      expect(boardServer.last.sentOf('cursor')).toHaveLength(1),
    )

    drag(at(10), at(60))
    await waitFor(() => expect(votes()).toHaveLength(1))
    pointer('pointerMove', 900, 500)
    await new Promise((resolve) => setTimeout(resolve, 100))

    const cursors = boardServer.last.sentOf('cursor')
    expect(cursors.slice(1)).toEqual([{ type: 'cursor', hidden: true }])
    expect(votes()[0]).not.toHaveProperty('name')

    // Selected by its strip, the others are not told.
    click(STRIP)
    await screen.findByRole('button', { name: 'Mood meter settings' })
    expect(
      boardServer.last
        .sentOf('selection')
        .some((message) => (message.ids as string[]).includes('m')),
    ).toBe(false)
  })

  it('hide the pointer as soon as it is over an anonymous meter, before any press', async () => {
    await openBoard('owner', meter('m'))
    pointer('pointerMove', 200, 200)
    await waitFor(() =>
      expect(boardServer.last.sentOf('cursor')).toHaveLength(1),
    )

    pointer('pointerMove', at(30).x, at(30).y)
    pointer('pointerMove', at(60).x, at(60).y)
    await new Promise((resolve) => setTimeout(resolve, 100))

    expect(boardServer.last.sentOf('cursor').slice(1)).toEqual([
      { type: 'cursor', hidden: true },
    ])
    // Away from the meter, it shows again.
    pointer('pointerMove', 200, 200)
    await waitFor(() =>
      expect(boardServer.last.sentOf('cursor').at(-1)).toMatchObject({
        x: expect.any(Number),
      }),
    )
  })

  it('show the pointer over a named meter', async () => {
    await openBoard('owner', meter('m', { named: true }))

    pointer('pointerMove', at(30).x, at(30).y)

    await waitFor(() =>
      expect(boardServer.last.sentOf('cursor')).toHaveLength(1),
    )
    expect(boardServer.last.sentOf('cursor')[0]).toMatchObject({
      x: expect.any(Number),
    })
  })

  it('write the name onto sliders of a named meter, without hiding the pointer', async () => {
    await openBoard('owner', meter('m', { named: true }))

    click(at(50))

    await waitFor(() =>
      expect(votes()).toEqual([
        { key: adasKey(), value: 50, name: 'Ada Lovelace' },
      ]),
    )
    expect(
      document.querySelector('[data-mood-knob="mine"] text'),
    ).toHaveTextContent('AL')
    expect(
      boardServer.last
        .sentOf('cursor')
        .some((message) => message.hidden === true),
    ).toBe(false)
  })

  it('still take answers when locked, and move by their strip otherwise', async () => {
    await openBoard('owner', meter('m', { locked: true }))

    click(at(30))
    await waitFor(() => expect(votes()).toHaveLength(1))
    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y })
    expect(stored()).toMatchObject({ data: { x: 0 } })
  })

  it('move by their strip', async () => {
    await openBoard('owner', meter('m'))

    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y })

    await waitFor(() => expect(stored()).toMatchObject({ data: { x: 200 } }))
    expect(votes()).toHaveLength(0)
  })

  it('take no answers from viewers', async () => {
    await openBoard('viewer', meter('m'))

    click(at(30))
    await new Promise((resolve) => setTimeout(resolve, 50))

    expect(boardServer.moodMessages).toHaveLength(0)
    expect(document.querySelector('[data-mood-knob="ghost"]')).toBeNull()
  })

  it('offer one’s slider, taking back and names in the settings', async () => {
    await openBoard(
      'owner',
      meter('m', { votes: [{ key: 'a'.repeat(32), value: 20 }] }),
    )
    click(STRIP)
    await userEvent.click(
      await screen.findByRole('button', { name: 'Mood meter settings' }),
    )
    const settings = await screen.findByRole('dialog', {
      name: 'Mood meter settings',
    })
    expect(settings).toHaveTextContent('Not placed yet')
    expect(
      within(settings).getByRole('button', { name: 'Take my slider back' }),
    ).toBeDisabled()

    const slider = within(settings).getByRole('slider', { name: 'Your slider' })
    slider.focus()
    await userEvent.keyboard('{ArrowRight}')
    await waitFor(() =>
      expect(votes()).toContainEqual({ key: adasKey(), value: 51 }),
    )
    expect(settings).toHaveTextContent('51 of 100')

    await userEvent.click(
      within(settings).getByRole('button', { name: 'Take my slider back' }),
    )
    await waitFor(() => expect(votes()).toHaveLength(1))

    await userEvent.click(
      within(settings).getByRole('switch', { name: 'Show names on sliders' }),
    )
    await waitFor(() =>
      expect(stored()).toMatchObject({ data: { named: true } }),
    )
    // Changing the setting keeps the answers.
    expect(votes()).toHaveLength(1)

    await userEvent.click(
      within(settings).getByRole('button', { name: 'Take all sliders back' }),
    )
    await waitFor(() => expect(votes()).toHaveLength(0))
  })
})
