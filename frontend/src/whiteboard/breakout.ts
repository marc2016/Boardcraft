/**
 * Breakout rooms (#270): the facilitator splits the people on a board into
 * groups, each working in a room of the board. The server keeps who is in
 * which room; this is what the board makes of it. Plain TypeScript, so that it
 * can be tested alone.
 */

import type { Person } from './store'

/** The breakout as the server sends it. */
export interface Breakout {
  /** Before the start the facilitator assigns people; then they are in their rooms. */
  state: 'assigning' | 'running'
  /** The room elements of the breakout, in order. */
  rooms: readonly string[]
  /** Who is in which room: a person is the id of an account or a guest. */
  members: readonly BreakoutMember[]
  /** The run of the board timer started with it, or null. */
  timerRun: string | null
  /** The account that started it, or null. */
  startedBy: string | null
}

export interface BreakoutMember {
  person: string
  name: string
  room: string
}

/** What a facilitator sends; the server answers with the whole breakout. */
export type BreakoutCommand =
  | { action: 'assign'; person: string; room: string | null }
  | { action: 'shuffle'; rooms: string[] }
  | { action: 'start'; seconds: number; rooms: string[] }
  | { action: 'end'; view: { x: number; y: number; w: number; h: number } }

/** The durations a breakout can be started with, in minutes; 0 starts no timer. */
export const BREAKOUT_MINUTES = [5, 10, 15, 20, 0] as const

/** The most rooms a breakout has; the server takes no more. */
export const MOST_ROOMS = 12

/** The person a connection belongs to, as the breakout names them: their account, or their guest id. */
export function personKey(person: Pick<Person, 'accountId'>): string {
  return person.accountId.startsWith('guest:')
    ? person.accountId.slice('guest:'.length)
    : person.accountId
}

/** The room a person is in, or null. */
export function roomOf(
  breakout: Breakout | null,
  person: string,
): string | null {
  return (
    breakout?.members.find((member) => member.person === person)?.room ?? null
  )
}

/** One entry of the list of a room: a person, whether they are on the board now. */
export interface RoomPerson {
  person: string
  name: string
  /** The person on the board, or undefined while they are away. */
  present: Person | undefined
}

/**
 * The people of each room and those in none, as the facilitator sees them:
 * everybody present (one entry per person, not per tab) and those placed who
 * are away. `self` is the facilitator, who is not listed among those in none.
 */
export function roomLists(
  breakout: Breakout | null,
  rooms: readonly string[],
  people: readonly Person[],
  self: string | null,
): { rooms: Map<string, RoomPerson[]>; unassigned: RoomPerson[] } {
  const present = new Map<string, Person>()
  for (const person of people) {
    const key = personKey(person)
    if (!present.has(key)) {
      present.set(key, person)
    }
  }
  const lists = new Map<string, RoomPerson[]>(rooms.map((room) => [room, []]))
  const placed = new Set<string>()
  for (const member of breakout?.members ?? []) {
    const list = lists.get(member.room)
    if (list === undefined) {
      continue
    }
    placed.add(member.person)
    const person = present.get(member.person)
    list.push({
      person: member.person,
      name: person?.name ?? member.name,
      present: person,
    })
  }
  const unassigned = [...present.entries()]
    .filter(([key]) => !placed.has(key) && key !== self)
    .map(([key, person]) => ({
      person: key,
      name: person.name,
      present: person,
    }))
  return { rooms: lists, unassigned }
}

/** What changed for this person between two breakouts: where their view should go now. */
export type BreakoutMove =
  { kind: 'room'; room: string } | { kind: 'unassigned' } | null

/**
 * Where a person goes when the breakout changes: into their room when it
 * starts or they are moved while it runs; nowhere otherwise. Bringing
 * everybody back comes with the facilitator's view, apart from this.
 */
export function moveFor(
  before: Breakout | null,
  after: Breakout | null,
  person: string,
): BreakoutMove {
  if (after === null || after.state !== 'running') {
    return null
  }
  const was = before?.state === 'running' ? roomOf(before, person) : null
  const now = roomOf(after, person)
  if (now !== null && now !== was) {
    return { kind: 'room', room: now }
  }
  if (now === null && was !== null) {
    return { kind: 'unassigned' }
  }
  return null
}

/** The order rooms are listed in: by their place on the board, row by row. */
export function inReadingOrder<T extends { x: number; y: number }>(
  rooms: readonly (readonly [string, T])[],
): string[] {
  return [...rooms]
    .sort(([, a], [, b]) => (Math.abs(a.y - b.y) > 1 ? a.y - b.y : a.x - b.x))
    .map(([id]) => id)
}
