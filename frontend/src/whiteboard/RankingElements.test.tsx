import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'

import type { Role } from '@/lib/api'
import { boardServer, voterOf } from '@/test/boardServer'
import { details } from '@/test/boards'
import { note, ranking } from '@/test/elements'
import { renderAppAt } from '@/test/render'
import { server } from '@/test/server'

import type { BoardElement, RankingData } from './model'
import { moodKey } from './mood'
import { rankingLayout } from './ranking'
import { SNAP_ELEMENTS_KEY, SNAP_GRID_KEY } from './snapping'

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

type Spot = { x: number; y: number }

function drag(from: Spot, to: Spot) {
  pointer('pointerDown', from.x, from.y)
  pointer('pointerMove', from.x, from.y + (to.y > from.y ? 12 : -12))
  pointer('pointerMove', (from.x + to.x) / 2, (from.y + to.y) / 2)
  pointer('pointerMove', to.x, to.y)
  pointer('pointerUp', to.x, to.y)
}

function click(where: Spot) {
  pointer('pointerDown', where.x, where.y)
  pointer('pointerUp', where.x, where.y)
}

/**
 * Where things of a lone ranking at the origin lie on the screen: the board
 * shows it in the middle of the window of 1024 by 768.
 */
function spots(data: RankingData) {
  const layout = rankingLayout(data, data.own === true ? 'result' : 'shared')
  const dx = 512 - data.w / 2
  const dy = 384 - layout.h / 2
  const row = (index: number) => {
    const box = layout.rows[index].row
    return { x: box.x + box.w / 2 + dx, y: box.y + box.h / 2 + dy }
  }
  const above = (index: number) => {
    const box = layout.rows[index].row
    return { x: box.x + box.w / 2 + dx, y: box.y + 3 + dy }
  }
  const chip =
    layout.chip === null
      ? null
      : {
          x: layout.chip.box.x + layout.chip.box.w / 2 + dx,
          y: layout.chip.box.y + layout.chip.box.h / 2 + dy,
        }
  return { row, above, chip }
}

const stored = () =>
  boardServer.live().find((element) => element.type === 'ranking')
const data = () => stored()!.data as RankingData
const texts = () => data().entries.map((entry) => entry.text)
const shownPlaces = () =>
  [...document.querySelectorAll('[data-type="ranking"] [data-entry]')].map(
    (row) => row.getAttribute('data-entry'),
  )
const adasKey = (id = 'r') =>
  moodKey(voterOf(boardServer.last.person!.accountId), id)

describe('rankings', () => {
  it('are placed with their tool, with three empty entries, open for writing', async () => {
    await openBoard()

    await userEvent.click(
      within(screen.getByRole('toolbar', { name: 'Tools' })).getByRole(
        'button',
        { name: 'Ranking' },
      ),
    )
    click({ x: 512, y: 384 })

    await waitFor(() => expect(stored()).toBeDefined())
    expect(data()).toMatchObject({ top: 3, color: 'blue', ranks: [] })
    expect(data().entries).toHaveLength(3)
    expect(
      screen.getByRole('textbox', { name: 'Title of the ranking' }),
    ).toHaveFocus()
  })

  it('move the entry dragged, as one move after the entry above it', async () => {
    const r = ranking('r')
    await openBoard('owner', r)
    const at = spots(r.data)

    drag(at.row(2), at.above(0))

    await waitFor(() => expect(texts()).toEqual(['C', 'A', 'B', 'D']))
    expect(boardServer.rankingMessages).toEqual([
      expect.objectContaining({
        op: { op: 'move', entry: 'c', after: null },
      }),
    ])
    // Dragging an entry does not select the ranking.
    expect(
      screen.queryByRole('button', { name: 'Ranking settings' }),
    ).not.toBeInTheDocument()
  })

  it('are selected by a click on an entry, and undo takes a move back', async () => {
    const r = ranking('r')
    await openBoard('owner', r)
    const at = spots(r.data)

    drag(at.row(3), at.above(1))
    await waitFor(() => expect(texts()).toEqual(['A', 'D', 'B', 'C']))
    click(at.row(0))
    expect(
      await screen.findByRole('button', { name: 'Ranking settings' }),
    ).toBeInTheDocument()

    await userEvent.keyboard('{Control>}z{/Control}')
    await waitFor(() => expect(texts()).toEqual(['A', 'B', 'C', 'D']))
  })

  it('let each person sort their own order and show the combined result', async () => {
    const r = ranking('r', {
      own: true,
      ranks: [{ key: 'b'.repeat(32), order: ['b', 'a', 'c', 'd'] }],
    })
    await openBoard('owner', r)
    const at = spots(r.data)

    // One's own order starts as the shared one; D goes to the top.
    expect(shownPlaces()).toEqual(['a', 'b', 'c', 'd'])
    drag(at.row(3), at.above(0))

    await waitFor(() =>
      expect(data().ranks).toContainEqual({
        key: adasKey(),
        order: ['d', 'a', 'b', 'c'],
      }),
    )
    // The shared list stays as it was.
    expect(texts()).toEqual(['A', 'B', 'C', 'D'])

    // The chip shows the result: A 2.0, B 2.0, C 3.5, D 2.5, a tie kept in the shared order.
    click(at.chip!)
    await waitFor(() =>
      expect(document.querySelector('[data-type="ranking"]')).toHaveAttribute(
        'data-view',
        'result',
      ),
    )
    expect(shownPlaces()).toEqual(['a', 'b', 'd', 'c'])
    expect(
      document.querySelector('[data-slot="ranking-subline"]'),
    ).toHaveTextContent('2 people sorted')
    expect(
      document.querySelector('[data-slot="ranking-average"]'),
    ).toHaveTextContent('Ø 2.0')
  })

  it('take nothing while frozen', async () => {
    const r = ranking('r', { frozen: true })
    await openBoard('owner', r)
    const at = spots(r.data)

    drag(at.row(2), at.above(0))

    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(boardServer.rankingMessages).toEqual([])
    expect(texts()).toEqual(['A', 'B', 'C', 'D'])
    expect(
      document.querySelector('[data-slot="ranking-frozen"]'),
    ).toBeInTheDocument()
  })

  it('cannot be sorted by a viewer', async () => {
    const r = ranking('r')
    await openBoard('viewer', r)
    const at = spots(r.data)

    drag(at.row(2), at.above(0))

    await new Promise((resolve) => setTimeout(resolve, 50))
    expect(boardServer.rankingMessages).toEqual([])
  })

  it('highlight the top places', async () => {
    await openBoard('owner', ranking('r', { top: 2 }))

    expect(
      [...document.querySelectorAll('[data-type="ranking"] [data-entry]')].map(
        (row) => row.hasAttribute('data-top'),
      ),
    ).toEqual([true, true, false, false])
  })

  it('take a sticky note dropped on them as an entry', async () => {
    // The note lies 200 to the left of the ranking; both are shown together in the middle.
    const r = ranking('r', { x: 300 })
    const n = note('n', { x: 0, y: 0, text: 'Search', color: 'pink' })
    await openBoard('owner', r, n)
    const layout = rankingLayout(r.data, 'shared')
    const left = 512 - 600 / 2
    const top = 384 - Math.max(layout.h, 100) / 2
    const target = layout.rows[1].row
    drag(
      { x: left + 50, y: top + 50 },
      { x: left + target.x + 40, y: top + target.y + 3 },
    )

    await waitFor(() => expect(texts()).toEqual(['A', 'Search', 'B', 'C', 'D']))
    expect(data().entries[1]).toMatchObject({ color: 'pink' })
    await waitFor(() =>
      expect(boardServer.live().find((one) => one.id === 'n')).toBeUndefined(),
    )
  })
})
