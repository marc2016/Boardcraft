import { describe, expect, it } from 'vitest'

import type { NoteElement, TimelineElement } from './model'
import {
  copiedDate,
  dateOf,
  dayAt,
  dayOf,
  isoWeek,
  MAX_SPAN,
  timelineLayout,
  timelinePartAt,
  timelinesTouched,
  timelineWrites,
  todayDate,
  withPartMoved,
  xOfDay,
} from './timelineLayout'
import { newTimeline, withRange, withScale, withPhase } from './timelines'

function timeline(
  data: Partial<TimelineElement['data']> = {},
): TimelineElement {
  return {
    id: 'tl',
    type: 'timeline',
    z: 1,
    version: 0,
    data: {
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      start: '2027-03-01',
      end: '2027-03-31',
      scale: 'day',
      milestones: [],
      phases: [],
      color: 'blue',
      ...data,
    },
  }
}

function note(id: string, date: string, w = 144): NoteElement {
  return {
    id,
    type: 'note',
    z: 2,
    version: 0,
    data: {
      x: 0,
      y: 0,
      w,
      h: w,
      color: 'yellow',
      text: '',
      dated: { timeline: 'tl', date },
    },
  }
}

describe('dates', () => {
  it('reads and writes days', () => {
    expect(dateOf(dayOf('2027-03-10'))).toBe('2027-03-10')
    expect(dayOf('2027-02-30')).toBeNaN()
    expect(dayOf('10.3.2027')).toBeNaN()
    expect(dayOf('2027-03-02') - dayOf('2027-03-01')).toBe(1)
  })

  it('counts ISO weeks', () => {
    expect(isoWeek(dayOf('2026-12-21'))).toBe(52)
    expect(isoWeek(dayOf('2027-01-04'))).toBe(1)
    expect(isoWeek(dayOf('2026-12-31'))).toBe(53)
  })

  it('takes today in the local time zone', () => {
    expect(todayDate(new Date(2026, 11, 20, 23, 59))).toBe('2026-12-20')
  })
})

describe('the layout of a timeline', () => {
  it('is as wide as its days in its scale', () => {
    const layout = timelineLayout(timeline())
    expect(layout.axisRight - layout.axisLeft).toBe(31 * 48)
    expect(layout.w).toBe(31 * 48 + 64)
    expect(layout.minor).toHaveLength(31)
    expect(layout.major).toHaveLength(1)
  })

  it('finds the day under a point and the middle of a day', () => {
    const layout = timelineLayout(timeline())
    const tenth = dayOf('2027-03-10')
    expect(dayAt(layout, xOfDay(layout, tenth))).toBe(tenth)
    expect(dayAt(layout, -1000)).toBe(dayOf('2027-03-01'))
    expect(dayAt(layout, 99_999)).toBe(dayOf('2027-03-31'))
  })

  it('puts milestone labels that would overlap in rows', () => {
    const layout = timelineLayout(
      timeline({
        milestones: [
          { id: 'a', title: 'Alpha release', date: '2027-03-10' },
          { id: 'b', title: 'Beta release', date: '2027-03-11' },
          { id: 'c', title: 'Launch', date: '2027-03-25' },
        ],
      }),
    )
    const rows = Object.fromEntries(layout.milestones.map((m) => [m.id, m.row]))
    expect(rows).toEqual({ a: 0, b: 1, c: 0 })
    const single = timelineLayout(timeline())
    expect(layout.axisY).toBeGreaterThan(single.axisY)
  })

  it('leaves milestones and phases outside the range out', () => {
    const layout = timelineLayout(
      timeline({
        milestones: [{ id: 'a', title: 'Later', date: '2027-05-01' }],
        phases: [
          {
            id: 'p',
            title: 'Q',
            from: '2027-02-01',
            to: '2027-03-02',
            lane: 1,
          },
          {
            id: 'q',
            title: 'Out',
            from: '2027-06-01',
            to: '2027-06-02',
            lane: 0,
          },
        ],
      }),
    )
    expect(layout.milestones).toHaveLength(0)
    expect(layout.phases.map((phase) => phase.id)).toEqual(['p'])
    // Cut to the range: the first two days.
    expect(layout.phases[0].box.w).toBe(2 * 48)
  })

  it('puts notes at their dates and piles those that overlap', () => {
    const notes = [
      note('n1', '2027-03-10'),
      note('n2', '2027-03-11'),
      note('n3', '2027-03-25'),
    ]
    const layout = timelineLayout(timeline(), notes)
    const at = Object.fromEntries(
      layout.notes.map((place) => [place.id, place]),
    )
    const tenth = xOfDay(layout, dayOf('2027-03-10'))
    expect(at.n1.x + 72).toBeCloseTo(tenth, 0)
    expect(at.n1.y).toBe(layout.bandTop + 16)
    expect(at.n2.y).toBe(at.n1.y + 144 + 8)
    expect(at.n3.y).toBe(at.n1.y)
    expect(layout.h).toBe(at.n2.y + 144 + 16)
  })

  it('moves notes along when the start changes', () => {
    const notes = [note('n1', '2027-03-10')]
    const before = timelineLayout(timeline(), notes).notes[0]
    const after = timelineLayout(
      withRange(timeline(), '2027-02-20', '2027-03-31'),
      notes,
    ).notes[0]
    expect(after.x - before.x).toBe(9 * 48)
  })

  it('writes only what differs', () => {
    const notes = [note('n1', '2027-03-10')]
    const writes = timelineWrites(timeline(), notes)
    expect(writes.map((write) => write.id).sort()).toEqual(['n1', 'tl'])
    const laid = writes.find((write) => write.id === 'tl') as TimelineElement
    const placed = writes.find((write) => write.id === 'n1') as NoteElement
    expect(timelineWrites(laid, [placed])).toEqual([])
  })

  it('knows which timelines a change touches', () => {
    const touched = timelinesTouched([
      { before: null, after: note('n1', '2027-03-10') },
      { before: timeline(), after: null },
    ])
    expect([...touched]).toEqual(['tl'])
  })
})

describe('changing a timeline', () => {
  it('starts with six months from the first of this month', () => {
    const made = newTimeline({ x: 10, y: 20 }, 3, '2026-12-20')
    expect(made.data.start).toBe('2026-12-01')
    expect(made.data.end).toBe('2027-05-31')
    expect(made.data.scale).toBe('month')
    expect(made.data.w).toBeGreaterThan(0)
  })

  it('shortens the end for a finer scale', () => {
    const year = timeline({
      start: '2027-01-01',
      end: '2027-12-31',
      scale: 'month',
    })
    const days = withScale(year, 'day')
    expect(dayOf(days.data.end) - dayOf(days.data.start) + 1).toBe(MAX_SPAN.day)
  })

  it('drags a milestone by whole days, inside the range', () => {
    const made = timeline({
      milestones: [{ id: 'm', title: 'Beta', date: '2027-03-10' }],
    })
    const layout = timelineLayout(made)
    const marker = layout.milestones[0]
    expect(timelinePartAt(layout, { x: marker.x, y: layout.axisY })).toEqual({
      kind: 'milestone',
      id: 'm',
    })
    expect(
      withPartMoved(made, { kind: 'milestone', id: 'm' }, 3).data.milestones[0]
        .date,
    ).toBe('2027-03-13')
    expect(
      withPartMoved(made, { kind: 'milestone', id: 'm' }, 99).data.milestones[0]
        .date,
    ).toBe('2027-03-31')
  })

  it('moves a phase as a whole and keeps it in the range', () => {
    const made = timeline({
      phases: [
        {
          id: 'p',
          title: 'Build',
          from: '2027-03-01',
          to: '2027-03-14',
          lane: 0,
        },
      ],
    })
    const moved = withPartMoved(made, { kind: 'phase', id: 'p' }, 7).data
      .phases[0]
    expect([moved.from, moved.to]).toEqual(['2027-03-08', '2027-03-21'])
    const far = withPartMoved(made, { kind: 'phase', id: 'p' }, 60).data
      .phases[0]
    expect([far.from, far.to]).toEqual(['2027-03-18', '2027-03-31'])
  })

  it('keeps a phase from ending before it starts', () => {
    const made = timeline({
      phases: [
        {
          id: 'p',
          title: 'Build',
          from: '2027-03-05',
          to: '2027-03-14',
          lane: 0,
        },
      ],
    })
    const phase = withPhase(made, 'p', { from: '2027-03-20' }).data.phases[0]
    expect([phase.from, phase.to]).toEqual(['2027-03-20', '2027-03-20'])
  })

  it('lets a copied note keep its date only with its timeline', () => {
    const copy = note('n1', '2027-03-10')
    expect(copiedDate(copy, new Map()).data.dated).toBeUndefined()
    expect(copiedDate(copy, new Map([['tl', 'tl2']])).data.dated).toEqual({
      timeline: 'tl2',
      date: '2027-03-10',
    })
  })
})
