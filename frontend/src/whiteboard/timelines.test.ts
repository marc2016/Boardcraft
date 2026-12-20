import { describe, expect, it } from 'vitest'

import { note } from '@/test/elements'

import { deleteSelection, duplicateSelection } from './actions'
import { moved } from './geometry'
import { setCarrying } from './ink'
import type { BoardElement, NoteElement, TimelineElement } from './model'
import { BoardStore } from './store'
import { settleTables } from './tables'
import { dayOf, timelineLayout, xOfDay } from './timelineLayout'
import {
  changeTimeline,
  newTimeline,
  settleTimelines,
  timelineName,
  withRange,
} from './timelines'

const SIZE = 144

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

function made(): TimelineElement {
  const timeline = newTimeline({ x: 0, y: 0 }, 1, '2027-03-15')
  return {
    ...timeline,
    id: 'tl',
    data: {
      ...timeline.data,
      start: '2027-03-01',
      end: '2027-03-31',
      scale: 'day',
    },
  }
}

const free = (id: string, x = 5000, y = 0) => ({
  ...note(id, { x, y, w: SIZE, h: SIZE }),
  z: 5,
})

function getNote(store: BoardStore, id: string) {
  return store.get(id) as NoteElement
}

/** Drags the note so that its middle is at the point and lets go there, in one step. */
function drop(store: BoardStore, id: string, point: { x: number; y: number }) {
  store.run(() => {
    const element = getNote(store, id)
    store.set(
      moved(
        element,
        point.x - SIZE / 2 - element.data.x,
        point.y - SIZE / 2 - element.data.y,
      ),
    )
    const sorted = settleTables(store, [id], point)
    settleTimelines(
      store,
      [id].filter((each) => !sorted.has(each)),
      point,
    )
  })
}

function tenth(store: BoardStore) {
  const timeline = store.get('tl') as TimelineElement
  const layout = timelineLayout(timeline)
  return { x: xOfDay(layout, dayOf('2027-03-10')), y: layout.bandTop + 40 }
}

describe('notes on a timeline', () => {
  it('belong to the day under their middle and sit in the band', () => {
    const store = storeWith(made(), free('n'))
    drop(store, 'n', tenth(store))
    const placed = getNote(store, 'n')
    expect(placed.data.dated).toEqual({ timeline: 'tl', date: '2027-03-10' })
    const layout = timelineLayout(store.get('tl') as TimelineElement)
    expect(placed.data.y).toBe(layout.bandTop + 16)
    expect(placed.data.x + SIZE / 2).toBeCloseTo(tenth(store).x, 0)
    expect(placed.z).toBeGreaterThan(store.get('tl')!.z)
  })

  it('move along when the range changes', () => {
    const store = storeWith(made(), free('n'))
    drop(store, 'n', tenth(store))
    const before = getNote(store, 'n').data.x
    changeTimeline(store, 'tl', (timeline) =>
      withRange(timeline, '2027-02-27', '2027-03-31'),
    )
    expect(getNote(store, 'n').data.x - before).toBe(2 * 48)
    expect(getNote(store, 'n').data.dated?.date).toBe('2027-03-10')
  })

  it('move with their timeline', () => {
    const store = storeWith(made(), free('n'))
    drop(store, 'n', tenth(store))
    const before = getNote(store, 'n').data
    store.run(() => setCarrying(store, moved(store.get('tl')!, 100, 50)))
    expect(getNote(store, 'n').data.x).toBe(before.x + 100)
    expect(getNote(store, 'n').data.y).toBe(before.y + 50)
  })

  it('leave it when dragged off', () => {
    const store = storeWith(made(), free('n'))
    drop(store, 'n', tenth(store))
    drop(store, 'n', { x: 6000, y: 3000 })
    expect(getNote(store, 'n').data.dated).toBeUndefined()
  })

  it('go with it when it is copied or deleted', () => {
    const store = storeWith(made(), free('n'))
    drop(store, 'n', tenth(store))
    store.select(['tl'])
    duplicateSelection(store)
    const copies = store
      .all()
      .filter(
        (element) => element.type === 'note' && element.id !== 'n',
      ) as NoteElement[]
    expect(copies).toHaveLength(1)
    expect(copies[0].data.dated?.timeline).not.toBe('tl')
    store.select(['tl'])
    deleteSelection(store)
    expect(store.get('n')).toBeUndefined()
    store.undo()
    expect(store.get('n')).toBeDefined()
  })

  it('are told to screen readers with the timeline', () => {
    expect(timelineName(made())).toMatch(
      /^Timeline from .* 0 milestones, 0 phases$/,
    )
  })
})
