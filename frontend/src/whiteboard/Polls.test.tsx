import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer, voterOf } from '@/test/boardServer'
import { details } from '@/test/boards'
import { poll } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement, PollData } from './model'
import { moodKey } from './mood'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

// A poll of 320 by 200 at the origin lies around (512, 384), from 352 to 672
// across and 284 to 484 down. With two answers a row is 200 / 4.45 high: the
// strip reaches to 311, the question to 369, "yes" lies from 369 to 414 and
// "no" from 423 to 468.
const STRIP = { x: 512, y: 296 }
const YES = { x: 512, y: 392 }
const NO = { x: 512, y: 446 }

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

function click(where: { x: number; y: number }) {
  pointer('pointerDown', where.x, where.y)
  pointer('pointerUp', where.x, where.y)
}

function drag(from: { x: number; y: number }, to: { x: number; y: number }) {
  pointer('pointerDown', from.x, from.y)
  pointer('pointerMove', (from.x + to.x) / 2, (from.y + to.y) / 2)
  pointer('pointerMove', to.x, to.y)
  pointer('pointerUp', to.x, to.y)
}

const stored = () =>
  boardServer.live().find((element) => element.type === 'poll')
const data = () => stored()?.data as PollData | undefined
const votes = () => data()?.votes ?? []
const adasKey = (id = 'p') =>
  moodKey(voterOf(boardServer.last.person!.accountId), id)

async function openSettings() {
  click(STRIP)
  await userEvent.click(
    await screen.findByRole('button', { name: 'Poll settings' }),
  )
  return screen.findByRole('dialog', { name: 'Poll settings' })
}

describe('polls', () => {
  it('are placed with their tool: open, anonymous, two answers, no votes', async () => {
    await openBoard()

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Poll' },
      ),
    )
    click({ x: 512, y: 384 })

    await waitFor(() => expect(stored()).toBeDefined())
    expect(data()).toMatchObject({ question: 'Question?', votes: [] })
    expect(data()!.options.map((option) => option.text)).toEqual(['Yes', 'No'])
    for (const flag of ['named', 'hidden', 'closed', 'multi']) {
      expect(data()).not.toHaveProperty(flag)
    }
  })

  it('take one vote per person, which a tap moves or takes back', async () => {
    await openBoard('owner', poll('p'))

    click(YES)
    await waitFor(() =>
      expect(votes()).toEqual([{ key: adasKey(), choices: ['yes'] }]),
    )
    click(NO)
    await waitFor(() =>
      expect(votes()).toEqual([{ key: adasKey(), choices: ['no'] }]),
    )
    expect(document.querySelector('[data-poll-option="no"]')).toHaveAttribute(
      'data-chosen',
    )
    click(NO)
    await waitFor(() => expect(votes()).toEqual([]))
    // Voting does not select the poll, which would tell who votes.
    expect(
      screen.queryByRole('button', { name: 'Poll settings' }),
    ).not.toBeInTheDocument()
  })

  it('add and take away answers where several are allowed', async () => {
    await openBoard('owner', poll('p', { multi: true }))

    click(NO)
    await waitFor(() => expect(votes()).toHaveLength(1))
    click(YES)
    await waitFor(() =>
      expect(votes()).toEqual([{ key: adasKey(), choices: ['yes', 'no'] }]),
    )
    click(NO)
    await waitFor(() =>
      expect(votes()).toEqual([{ key: adasKey(), choices: ['yes'] }]),
    )
  })

  it('show counts and shares live, or only the number of votes while hidden', async () => {
    const others = [
      { key: 'a'.repeat(32), choices: ['yes'] },
      { key: 'b'.repeat(32), choices: ['yes'] },
      { key: 'c'.repeat(32), choices: ['no'] },
    ]
    await openBoard('owner', poll('p', { votes: others }))

    click(YES)
    await waitFor(() => expect(votes()).toHaveLength(4))
    const yes = document.querySelector('[data-poll-option="yes"]')!
    expect(yes).toHaveAttribute('data-count', '3')
    expect(yes).toHaveTextContent('3 · 75%')
    expect(document.querySelector('[data-poll-bar]')).toHaveAttribute(
      'data-poll-bar',
      '75',
    )
    expect(document.querySelector('[data-poll-status]')).toHaveTextContent(
      '4 votes',
    )
  })

  it('hide the result until it is shown', async () => {
    await openBoard(
      'owner',
      poll('p', {
        hidden: true,
        votes: [{ key: 'a'.repeat(32), choices: ['yes'] }],
      }),
    )
    expect(document.querySelector('[data-poll-bar]')).toBeNull()
    expect(
      document.querySelector('[data-poll-option="yes"]'),
    ).not.toHaveAttribute('data-count')
    expect(document.querySelector('[data-poll-status]')).toHaveTextContent(
      '1 vote',
    )

    const settings = await openSettings()
    await userEvent.click(
      within(settings).getByRole('switch', { name: 'Hide the result' }),
    )
    await waitFor(() => expect(data()).not.toHaveProperty('hidden'))
    expect(document.querySelector('[data-poll-option="yes"]')).toHaveAttribute(
      'data-count',
      '1',
    )
  })

  it('hide the pointer over an anonymous poll and keep it out of the shared selection', async () => {
    await openBoard('owner', poll('p'))
    pointer('pointerMove', 200, 200)
    await waitFor(() =>
      expect(boardServer.last.sentOf('cursor')).toHaveLength(1),
    )

    pointer('pointerMove', YES.x, YES.y)
    click(YES)
    await waitFor(() => expect(votes()).toHaveLength(1))
    await new Promise((resolve) => setTimeout(resolve, 100))
    expect(boardServer.last.sentOf('cursor').slice(1)).toEqual([
      { type: 'cursor', hidden: true },
    ])
    expect(votes()[0]).not.toHaveProperty('name')

    click(STRIP)
    await screen.findByRole('button', { name: 'Poll settings' })
    expect(
      boardServer.last
        .sentOf('selection')
        .some((message) => (message.ids as string[]).includes('p')),
    ).toBe(false)
  })

  it('write the name onto votes of a named poll and show the initials', async () => {
    await openBoard('owner', poll('p', { named: true }))

    click(YES)

    await waitFor(() =>
      expect(votes()).toEqual([
        { key: adasKey(), choices: ['yes'], name: 'Ada Lovelace' },
      ]),
    )
    expect(
      document.querySelector('[data-poll-option="yes"]'),
    ).toHaveTextContent('AL')
  })

  it('take no votes when closed', async () => {
    await openBoard('owner', poll('p', { closed: true }))
    click(YES)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(boardServer.pollMessages).toHaveLength(0)
    expect(document.querySelector('[data-poll-status]')).toHaveTextContent(
      'Closed',
    )
  })

  it('take no votes from viewers', async () => {
    await openBoard('viewer', poll('p'))
    click(YES)
    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(boardServer.pollMessages).toHaveLength(0)
  })

  it('still take votes when locked', async () => {
    await openBoard('owner', poll('p', { locked: true }))
    click(YES)
    await waitFor(() => expect(votes()).toHaveLength(1))
  })

  it('move by their strip', async () => {
    await openBoard('owner', poll('p'))
    drag(STRIP, { x: STRIP.x + 200, y: STRIP.y })
    await waitFor(() => expect(stored()).toMatchObject({ data: { x: 200 } }))
    expect(votes()).toHaveLength(0)
  })

  it('edit question and answers, close and start again in the settings', async () => {
    await openBoard(
      'owner',
      poll('p', { votes: [{ key: 'a'.repeat(32), choices: ['no'] }] }),
    )
    const settings = await openSettings()

    // One's own vote, for the keyboard.
    await userEvent.click(within(settings).getByRole('radio', { name: 'Yes' }))
    await waitFor(() => expect(votes()).toHaveLength(2))

    const question = within(settings).getByRole('textbox', { name: 'Question' })
    await userEvent.clear(question)
    await userEvent.type(question, 'Lunch now?{Enter}')
    await waitFor(() =>
      expect(data()).toMatchObject({ question: 'Lunch now?' }),
    )

    await userEvent.click(
      within(settings).getByRole('button', { name: 'Add an answer' }),
    )
    await waitFor(() => expect(data()!.options).toHaveLength(3))
    expect(data()!.options[2].text).toBe('Answer 3')
    // The poll grows by a row: 200 / 4.45 * 5.65.
    expect(data()!.h).toBe(254)

    // Removing an answer drops the votes on it.
    await userEvent.click(
      within(settings).getByRole('button', { name: 'Remove answer 2' }),
    )
    await waitFor(() => expect(data()!.options).toHaveLength(2))
    expect(votes()).toEqual([{ key: adasKey(), choices: ['yes'] }])

    await userEvent.click(
      within(settings).getByRole('button', { name: 'Close the poll' }),
    )
    await waitFor(() => expect(data()).toMatchObject({ closed: true }))
    expect(within(settings).getByRole('radio', { name: 'Yes' })).toBeDisabled()

    await userEvent.click(
      within(settings).getByRole('button', { name: 'Start again' }),
    )
    await waitFor(() => expect(votes()).toEqual([]))
    expect(data()).not.toHaveProperty('closed')
  })
})
