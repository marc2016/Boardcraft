import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer } from '@/test/boardServer'
import { details } from '@/test/boards'
import { note, timer } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement } from './model'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// The window of the tests is 1024 by 768; a board opens with what is on it in the middle.
const CENTER = { x: 512, y: 384 }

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

function click(x: number, y: number) {
  for (const type of ['pointerDown', 'pointerUp'] as const) {
    fireEvent[type](canvas(), {
      clientX: x,
      clientY: y,
      pointerId: 1,
      button: 0,
    })
  }
}

function key(name: string) {
  fireEvent.keyDown(canvas(), { key: name })
}

/** What a timer shows as its time. */
function timeOf(id: string) {
  return document.querySelector(
    `[data-element="${id}"] [data-slot="timer-time"]`,
  )
}

const controlsOf = (name: string) => screen.getByRole('group', { name })

describe('timer elements', () => {
  it('are placed with the timer tool as a five-minute countdown', async () => {
    await openBoard()

    key('c')
    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Timer' },
      ),
    ).toHaveAttribute('aria-pressed', 'true')
    click(CENTER.x, CENTER.y)

    await waitFor(() =>
      expect(boardServer.live()).toMatchObject([
        {
          type: 'timer',
          data: {
            x: -100,
            y: -60,
            w: 200,
            h: 120,
            label: '',
            mode: 'countdown',
            seconds: 300,
          },
        },
      ]),
    )
    const id = boardServer.live()[0].id
    expect(timeOf(id)).toHaveTextContent('5:00')
    expect(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Select' },
      ),
    ).toHaveAttribute('aria-pressed', 'true')

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() => expect(boardServer.live()).toEqual([]))
  })

  it('are started, paused, lengthened and reset on the element', async () => {
    await openBoard('owner', timer('t', { label: 'Group A', seconds: 120 }))
    const group = controlsOf('Group A, countdown, set to 2 minutes')
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Start Group A', 'Timer sound'])

    await userEvent.click(
      within(group).getByRole('button', { name: 'Start Group A' }),
    )

    expect(boardServer.elementTimers.get('t')).toMatchObject({
      state: 'running',
    })
    const running = controlsOf('Group A, countdown, 2 minutes left')
    expect(
      within(running)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual([
      'Pause Group A',
      '+1 min Group A',
      'Reset Group A',
      'Timer sound',
    ])
    expect(timeOf('t')).toHaveTextContent('2:00')

    await userEvent.click(
      within(running).getByRole('button', { name: '+1 min Group A' }),
    )
    expect(timeOf('t')).toHaveTextContent('3:00')
    await userEvent.click(
      within(running).getByRole('button', { name: 'Pause Group A' }),
    )
    expect(boardServer.elementTimers.get('t')?.state).toBe('paused')
    expect(
      document.querySelector('[data-element="t"] [data-slot="timer-status"]'),
    ).toHaveTextContent('Paused')

    await userEvent.click(screen.getByRole('button', { name: 'Reset Group A' }))
    expect(boardServer.elementTimers.has('t')).toBe(false)
    expect(timeOf('t')).toHaveTextContent('2:00')
  })

  it('show the end in the element', async () => {
    await openBoard('owner', timer('t', { label: 'Break' }))
    await userEvent.click(screen.getByRole('button', { name: 'Start Break' }))

    act(() => boardServer.endElementTimer('t'))

    expect(timeOf('t')).toHaveTextContent('0:00')
    expect(timeOf('t')).toHaveAttribute('data-status', 'ended')
    expect(
      document.querySelector('[data-element="t"] [data-slot="timer-status"]'),
    ).toHaveTextContent("Time's up")
    expect(controlsOf("Break, countdown, time's up")).toBeInTheDocument()
    expect(
      document.querySelector('[data-element="t"] [data-slot="timer-progress"]'),
    ).toHaveAttribute('data-progress', '0.000')
    expect(
      document.querySelector('[data-element="t"] [data-slot="timer-end"]'),
    ).toBeInTheDocument()
  })

  it('look like a board object, with a bar of the time left', async () => {
    await openBoard('owner', timer('t', { label: 'Break' }))
    const progress = () =>
      document.querySelector('[data-element="t"] [data-slot="timer-progress"]')
    const card = document.querySelectorAll('[data-element="t"] > rect')
    // A shadow below and the card itself, without an outline.
    expect(card[0]).toHaveClass('note-shadow')
    expect(card[1]).not.toHaveAttribute('stroke')
    expect(
      document.querySelector('[data-element="t"] [data-slot="timer-icon"]'),
    ).toBeInTheDocument()
    expect(progress()).toBeNull()
    expect(screen.getByRole('button', { name: 'Start Break' })).toHaveClass(
      'bg-primary',
    )

    await userEvent.click(screen.getByRole('button', { name: 'Start Break' }))

    expect(Number(progress()?.getAttribute('data-progress'))).toBeGreaterThan(
      0.9,
    )
    expect(screen.getByRole('button', { name: 'Pause Break' })).not.toHaveClass(
      'bg-primary',
    )
  })

  it('count up as a stopwatch, without a minute to add', async () => {
    await openBoard('owner', timer('s', { label: 'Task', mode: 'stopwatch' }))
    expect(timeOf('s')).toHaveTextContent('0:00')

    await userEvent.click(screen.getByRole('button', { name: 'Start Task' }))

    expect(boardServer.elementTimers.get('s')?.mode).toBe('stopwatch')
    expect(
      document.querySelector('[data-element="s"] [data-slot="timer-progress"]'),
    ).toBeNull()
    expect(
      screen.queryByRole('button', { name: '+1 min Task' }),
    ).not.toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Pause Task' }),
    ).toBeInTheDocument()
  })

  it('give a viewer only the sound', async () => {
    await openBoard('viewer', timer('t', { label: 'Group A' }))

    const group = controlsOf('Group A, countdown, set to 5 minutes')
    expect(
      within(group)
        .getAllByRole('button')
        .map((button) => button.getAttribute('aria-label')),
    ).toEqual(['Timer sound'])

    await userEvent.click(within(group).getByRole('button'))
    expect(localStorage.getItem('boardcraft.timerSound')).toBe('off')
  })

  it('leave out their buttons where they are too small on the screen', async () => {
    await openBoard('owner', timer('t', { label: 'Tiny', h: 64 }))
    expect(
      screen.queryByRole('button', { name: 'Start Tiny' }),
    ).not.toBeInTheDocument()
  })
})

describe('timer settings', () => {
  it('open on a double click and change label and time as one undo step', async () => {
    await openBoard('owner', timer('t', { label: 'Group A' }))

    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })

    const settings = await screen.findByRole('dialog', {
      name: 'Timer settings',
    })
    const label = within(settings).getByLabelText('Label')
    await waitFor(() => expect(label).toHaveFocus())
    await userEvent.clear(label)
    await userEvent.type(label, 'Station 2')
    const minutes = within(settings).getByLabelText('Minutes')
    await userEvent.clear(minutes)
    await userEvent.type(minutes, '8')
    await userEvent.click(
      within(settings).getByRole('button', { name: 'Save' }),
    )

    await waitFor(() =>
      expect(boardServer.live()[0]).toMatchObject({
        data: { label: 'Station 2', seconds: 480 },
      }),
    )
    expect(timeOf('t')).toHaveTextContent('8:00')

    await userEvent.click(screen.getByRole('button', { name: 'Undo' }))
    await waitFor(() =>
      expect(boardServer.live()[0]).toMatchObject({
        data: { label: 'Group A', seconds: 300 },
      }),
    )
  })

  it('refuse a time out of range', async () => {
    await openBoard('owner', timer('t'))
    key('Tab')
    key('Enter')
    const settings = await screen.findByRole('dialog', {
      name: 'Timer settings',
    })
    const minutes = within(settings).getByLabelText('Minutes')
    await userEvent.clear(minutes)
    await userEvent.type(minutes, '0')
    await userEvent.click(
      within(settings).getByRole('button', { name: 'Save' }),
    )

    expect(within(settings).getByRole('alert')).toHaveTextContent(
      'Choose a time from 5 seconds to 3 hours.',
    )
    expect(boardServer.live()[0]).toMatchObject({ data: { seconds: 300 } })
  })

  it('switch a timer to a stopwatch', async () => {
    await openBoard('owner', timer('t', { label: 'Group A' }))
    await userEvent.click(screen.getByRole('button', { name: 'Start Group A' }))
    fireEvent.doubleClick(canvas(), { clientX: CENTER.x, clientY: CENTER.y })
    const settings = await screen.findByRole('dialog', {
      name: 'Timer settings',
    })

    await userEvent.click(
      within(settings).getByRole('radio', { name: 'Stopwatch' }),
    )
    await userEvent.click(
      within(settings).getByRole('button', { name: 'Save' }),
    )

    await waitFor(() =>
      expect(boardServer.live()[0]).toMatchObject({
        data: { mode: 'stopwatch', seconds: 300 },
      }),
    )
    // The new mode reset the timer.
    expect(boardServer.elementTimers.has('t')).toBe(false)
    expect(timeOf('t')).toHaveTextContent('0:00')
  })

  it('are not offered for several elements', async () => {
    await openBoard('owner', timer('t'), note('n', { x: 300 }))
    key('a')
    fireEvent.keyDown(canvas(), { key: 'a', ctrlKey: true })

    expect(
      await screen.findByRole('toolbar', { name: 'Selection' }),
    ).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Timer settings' }),
    ).not.toBeInTheDocument()
  })
})
