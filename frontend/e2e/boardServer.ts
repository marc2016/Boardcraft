import type { Page, WebSocketRoute } from '@playwright/test'

import type { TodoEntry } from '../src/whiteboard/model'
import { applyTodoOp, type TodoOp } from '../src/whiteboard/todo'

export type Role = 'owner' | 'editor' | 'viewer'
export type Background = 'grid' | 'plain'

export interface StoredElement {
  id: string
  version: number
  deleted?: boolean
  type?: string
  z?: number
  data?: Record<string, unknown>
}

interface Message {
  type: string
  [key: string]: unknown
}

interface Connection {
  route: WebSocketRoute
  person: { id: string; accountId: string; name: string; color: number }
  role: Role
}

interface Room {
  name: string
  background: Background
  elements: Map<string, StoredElement>
  connections: Connection[]
  /** Per parking lot, who is parked in it, the first first. */
  parkings: Map<string, Parked[]>
}

interface Parked {
  accountId: string
  name: string
}

/** What the mocked backend of one page knows about a board. */
export interface BoardEntry {
  name: string
  background: Background
  role: Role
}

/**
 * Stands in for the server's side of the boards' live connections. It stores
 * elements with versions and tombstones the way the real one does and passes
 * everything on to everybody who has the board open: pages of different
 * browser contexts that share one of these work on the same boards.
 */
export class BoardServer {
  private readonly rooms = new Map<string, Room>()
  private opened = 0
  /** While this is set nobody gets through: every connection is closed at once. */
  offline = false

  private room(boardId: string): Room {
    let room = this.rooms.get(boardId)
    if (room === undefined) {
      room = {
        name: '',
        background: 'grid',
        elements: new Map(),
        connections: [],
        parkings: new Map(),
      }
      this.rooms.set(boardId, room)
    }
    return room
  }

  /** Puts elements on a board as if they had always been there. */
  has(boardId: string, ...elements: StoredElement[]) {
    for (const element of elements) {
      this.room(boardId).elements.set(element.id, { ...element })
    }
  }

  /** What is on a board, without what was deleted. */
  elements(boardId: string): StoredElement[] {
    return [...this.room(boardId).elements.values()].filter(
      (element) => !element.deleted,
    )
  }

  /** How many connections to a board are open. */
  connections(boardId: string): number {
    return this.room(boardId).connections.length
  }

  /** Answers the live connections of one page, for the person signed in there. */
  async attach(
    page: Page,
    who: { id: string; name: string },
    boardOf: (boardId: string) => BoardEntry | undefined,
  ) {
    await page.routeWebSocket(/\/ws\/boards\/[^/]+$/, (route) => {
      const boardId = new URL(route.url()).pathname.split('/').pop()!
      const board = boardOf(boardId)
      if (this.offline) {
        void route.close({ code: 4000, reason: 'offline' })
        return
      }
      if (board === undefined) {
        void route.close({ code: 4404, reason: 'gone' })
        return
      }
      const room = this.room(boardId)
      room.name = board.name
      room.background = board.background
      const number = this.opened++
      const connection: Connection = {
        route,
        role: board.role,
        person: {
          id: `c${number + 1}`,
          accountId: who.id,
          name: who.name,
          color: number % 8,
        },
      }
      // Like the real server: the list names the others, and they hear of the newcomer.
      send(connection, {
        type: 'init',
        you: connection.person,
        role: connection.role,
        board: { name: room.name, background: room.background },
        elements: this.elements(boardId),
        people: room.connections.map((other) => other.person),
        parkings: [...room.parkings]
          .filter(
            ([lot, people]) =>
              people.length > 0 && !room.elements.get(lot)?.deleted,
          )
          .map(([element, people]) => ({ element, people })),
      })
      broadcast(room, { type: 'joined', ...connection.person })
      room.connections.push(connection)
      route.onMessage((data) =>
        this.receive(room, connection, JSON.parse(String(data)) as Message),
      )
      route.onClose(() => this.forget(room, connection))
    })
  }

  private forget(room: Room, connection: Connection) {
    const index = room.connections.indexOf(connection)
    if (index >= 0) {
      room.connections.splice(index, 1)
      broadcast(room, { type: 'left', id: connection.person.id })
    }
  }

  /** The line breaks for everybody on a board (or everywhere). */
  async cut(boardId?: string) {
    const rooms =
      boardId === undefined ? [...this.rooms.values()] : [this.room(boardId)]
    for (const room of rooms) {
      for (const connection of [...room.connections]) {
        this.forget(room, connection)
        await connection.route.close({ code: 4000, reason: 'cut' })
      }
    }
  }

  /** Changes the role of somebody who has the board open, as an owner would. */
  setRole(boardId: string, accountId: string, role: Role) {
    for (const connection of this.room(boardId).connections) {
      if (connection.person.accountId === accountId) {
        connection.role = role
        send(connection, { type: 'role', role })
      }
    }
  }

  /** Ends somebody's access to a board. */
  async remove(boardId: string, accountId: string) {
    const room = this.room(boardId)
    for (const connection of [...room.connections]) {
      if (connection.person.accountId === accountId) {
        this.forget(room, connection)
        await connection.route.close({ code: 4404, reason: 'gone' })
      }
    }
  }

  /** The name or the background of a board was changed. */
  boardChanged(boardId: string, name: string, background: Background) {
    const room = this.room(boardId)
    room.name = name
    room.background = background
    broadcast(room, { type: 'board', name, background })
  }

  private receive(room: Room, from: Connection, message: Message) {
    const by = from.person.id
    switch (message.type) {
      case 'put':
      case 'delete': {
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const changed: StoredElement[] = []
        if (message.type === 'put') {
          for (const element of message.elements as (StoredElement & {
            restore?: boolean
          })[]) {
            const { restore, ...rest } = element
            const stored = room.elements.get(element.id)
            if (stored?.deleted && !restore) {
              continue
            }
            // A list that is there keeps its entries, as on the real server.
            const kept =
              rest.type === 'todo' &&
              stored !== undefined &&
              !stored.deleted &&
              stored.type === 'todo' &&
              !restore
                ? {
                    ...rest,
                    data: { ...rest.data, entries: stored.data?.entries },
                  }
                : rest
            const next = { ...kept, version: (stored?.version ?? 0) + 1 }
            room.elements.set(element.id, next)
            changed.push(next)
          }
        } else {
          for (const id of message.ids as string[]) {
            const stored = room.elements.get(id)
            if (stored !== undefined && !stored.deleted) {
              const next = { id, version: stored.version + 1, deleted: true }
              room.elements.set(id, next)
              changed.push(next)
            }
          }
        }
        if (changed.length > 0) {
          broadcast(room, { type: 'elements', by, elements: changed }, from)
        }
        send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: changed,
        })
        break
      }
      case 'park':
      case 'unpark-all': {
        const element = message.element as string
        const stored = room.elements.get(element)
        if (stored === undefined || stored.deleted) {
          send(from, {
            type: 'parking',
            by,
            seq: message.seq,
            lots: [{ element, people: [] }],
          })
          return
        }
        if (stored.type !== 'parking') {
          send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'invalid_parking',
          })
          return
        }
        if (message.type === 'unpark-all' && from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const me = from.person.accountId
        const changed = new Set<string>([element])
        if (message.type === 'unpark-all') {
          room.parkings.delete(element)
        } else {
          for (const [lot, people] of room.parkings) {
            if (people.some((person) => person.accountId === me)) {
              room.parkings.set(
                lot,
                people.filter((person) => person.accountId !== me),
              )
              changed.add(lot)
            }
          }
          if (message.on) {
            room.parkings.set(element, [
              ...(room.parkings.get(element) ?? []),
              { accountId: me, name: from.person.name },
            ])
          }
        }
        const lots = [...changed].map((lot) => ({
          element: lot,
          people: room.parkings.get(lot) ?? [],
        }))
        broadcast(room, { type: 'parking', by, lots }, from)
        send(from, { type: 'parking', by, seq: message.seq, lots })
        break
      }
      case 'todo': {
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const stored = room.elements.get(message.element as string)
        if (stored === undefined || stored.deleted || stored.type !== 'todo') {
          send(from, { type: 'elements', by, seq: message.seq, elements: [] })
          return
        }
        const before = (stored.data?.entries ?? []) as TodoEntry[]
        const entries = applyTodoOp(before, message.op as TodoOp)
        const next =
          entries === before
            ? stored
            : {
                ...stored,
                data: { ...stored.data, entries },
                version: stored.version + 1,
              }
        room.elements.set(stored.id, next)
        if (next !== stored) {
          broadcast(room, { type: 'elements', by, elements: [next] }, from)
        }
        send(from, { type: 'elements', by, seq: message.seq, elements: [next] })
        break
      }
      case 'cursor':
        broadcast(
          room,
          { type: 'cursor', id: by, x: message.x, y: message.y },
          from,
        )
        break
      case 'selection':
        broadcast(room, { type: 'selection', id: by, ids: message.ids }, from)
        break
      case 'ping':
        send(from, { type: 'pong' })
        break
    }
  }
}

function send(connection: Connection, message: Message) {
  connection.route.send(JSON.stringify(message))
}

function broadcast(room: Room, message: Message, except?: Connection) {
  for (const connection of room.connections) {
    if (connection !== except) {
      send(connection, message)
    }
  }
}

/** Elements for tests, as the server stores them. */

export function note(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'note',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 176, h: 176, color: 'yellow', text: '', ...data },
  }
}

export function shape(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'shape',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 176,
      h: 104,
      shape: 'rectangle',
      color: 'ink',
      fill: false,
      fillOpacity: 100,
      text: '',
      ...data,
    },
  }
}

export function text(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'text',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 240,
      color: 'ink',
      size: 's',
      text: 'Hello',
      ...data,
    },
  }
}

export function pen(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'pen',
    z: 1,
    version: 1,
    data: { points: [0, 0, 60, 30, 120, 0], color: 'ink', width: 4, ...data },
  }
}

export function line(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'line',
    z: 1,
    version: 1,
    data: {
      from: { x: 0, y: 0 },
      to: { x: 100, y: 0 },
      color: 'ink',
      width: 2,
      startHead: false,
      endHead: true,
      ...data,
    },
  }
}

export function emoji(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'emoji',
    z: 1,
    version: 1,
    data: { x: 0, y: 0, w: 96, h: 96, emoji: '🎉', ...data },
  }
}

export function icon(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'icon',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 96,
      h: 96,
      icon: 'server',
      color: 'ink',
      ...data,
    },
  }
}

export function parking(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'parking',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 320,
      h: 200,
      label: 'Done',
      color: 'green',
      ...data,
    },
  }
}
