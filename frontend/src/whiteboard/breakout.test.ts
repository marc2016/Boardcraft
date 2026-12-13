import { describe, expect, it } from 'vitest'

import { note } from '@/test/elements'

import {
  inReadingOrder,
  moveFor,
  personKey,
  roomLists,
  roomOf,
  type Breakout,
} from './breakout'
import type { RoomElement } from './model'
import { contentsOf, liesIn } from './roomContents'
import { roomGrid } from './rooms'
import type { Person } from './store'

const person = (id: string, accountId: string, name: string): Person => ({
  id,
  accountId,
  name,
  color: 0,
})

const running = (members: Breakout['members']): Breakout => ({
  state: 'running',
  rooms: ['r1', 'r2'],
  members,
  timerRun: null,
  startedBy: 'ada',
})

const roomAt = (x: number, y: number): RoomElement => ({
  id: 'r',
  type: 'room',
  z: 0,
  version: 1,
  data: { x, y, w: 800, h: 600, label: 'Room', color: 'blue' },
})

describe('breakout rooms', () => {
  it('names a person by account, a guest by guest id', () => {
    expect(personKey({ accountId: 'a1' })).toBe('a1')
    expect(personKey({ accountId: 'guest:g7' })).toBe('g7')
  })

  it('lists the people of each room once per person, the away ones too, and leaves the facilitator out', () => {
    const breakout = running([
      { person: 'grace', name: 'Grace', room: 'r1' },
      { person: 'kim', name: 'Kim (stored)', room: 'r2' },
    ])
    const people = [
      person('c1', 'ada', 'Ada'),
      person('c2', 'grace', 'Grace'),
      person('c3', 'grace', 'Grace'),
      person('c4', 'guest:g1', 'Lou'),
    ]
    const lists = roomLists(breakout, ['r1', 'r2'], people, 'ada')
    expect(lists.rooms.get('r1')!.map((entry) => entry.person)).toEqual([
      'grace',
    ])
    expect(lists.rooms.get('r2')![0]).toMatchObject({
      person: 'kim',
      name: 'Kim (stored)',
      present: undefined,
    })
    expect(lists.unassigned.map((entry) => entry.person)).toEqual(['g1'])
  })

  it('moves a person into their room on the start and when they are moved, not otherwise', () => {
    const assigning: Breakout = {
      ...running([{ person: 'grace', name: 'Grace', room: 'r1' }]),
      state: 'assigning',
    }
    const started = running([{ person: 'grace', name: 'Grace', room: 'r1' }])
    expect(moveFor(null, assigning, 'grace')).toBeNull()
    expect(moveFor(assigning, started, 'grace')).toEqual({
      kind: 'room',
      room: 'r1',
    })
    expect(moveFor(started, started, 'grace')).toBeNull()
    const moved = running([{ person: 'grace', name: 'Grace', room: 'r2' }])
    expect(moveFor(started, moved, 'grace')).toEqual({
      kind: 'room',
      room: 'r2',
    })
    expect(moveFor(started, running([]), 'grace')).toEqual({
      kind: 'unassigned',
    })
    expect(roomOf(moved, 'grace')).toBe('r2')
    expect(roomOf(null, 'grace')).toBeNull()
  })

  it('lists rooms row by row from the left', () => {
    expect(
      inReadingOrder([
        ['c', { x: 0, y: 900 }],
        ['b', { x: 900, y: 0 }],
        ['a', { x: 0, y: 0 }],
      ]),
    ).toEqual(['a', 'b', 'c'])
  })

  it('counts what has its middle in a room as lying in it, never another room', () => {
    const room = roomAt(0, 0)
    const inside = note('in', { x: 700, y: 500, w: 160, h: 160 })
    const outside = note('out', { x: 750, y: 550, w: 160, h: 160 })
    const scene = () => undefined
    expect(liesIn(inside, room, scene)).toBe(true)
    expect(liesIn(outside, room, scene)).toBe(false)
    expect(liesIn({ ...roomAt(100, 100), id: 'other' }, room, scene)).toBe(
      false,
    )
    expect(contentsOf(room, [inside, outside], scene)).toEqual([inside])
  })

  it('puts new rooms in rows of four to the right of the content', () => {
    const corners = roomGrid({ x: 0, y: 100, w: 500, h: 300 }, 5, {
      w: 1200,
      h: 800,
    })
    expect(corners[0]).toEqual({ x: 660, y: 100 })
    expect(corners[3]).toEqual({ x: 660 + 3 * 1280, y: 100 })
    expect(corners[4]).toEqual({ x: 660, y: 980 })
    expect(roomGrid(null, 1, { w: 1200, h: 800 })).toEqual([{ x: 0, y: 0 }])
  })
})
