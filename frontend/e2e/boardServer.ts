import { createHash } from 'node:crypto'

import type { Page, WebSocketRoute } from '@playwright/test'

import type {
  MoodVote,
  PollVote,
  RankingData,
  TodoEntry,
  WheelData,
} from '../src/whiteboard/model'
import { applyTodoOp, type TodoOp } from '../src/whiteboard/todo'
import { withRankingOp, type RankingOp } from '../src/whiteboard/ranking'
import { withWheelOp, type WheelOp } from '../src/whiteboard/wheelSpin'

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

/** How a timer element runs, as the real server sends it. */
export type ElementTimer =
  | {
      mode: 'countdown'
      run: string
      state: 'running' | 'paused' | 'ended'
      durationMs: number
      endsAt: number | null
      remainingMs: number
    }
  | {
      mode: 'stopwatch'
      run: string
      state: 'running' | 'paused'
      since: number | null
      elapsedMs: number
    }

interface Room {
  name: string
  background: Background
  elements: Map<string, StoredElement>
  connections: Connection[]
  timers: Map<string, ElementTimer>
  /** Where the videos played for everybody are, by element. */
  videos: Map<string, Playback>
  /** Per parking lot, who is parked in it, the first first. */
  parkings: Map<string, Parked[]>
  /** The comments on elements, in the order they were written. */
  comments: {
    id: string
    element: string
    accountId: string
    name: string
    text: string
    at: number
  }[]
  /** The chat of the board, oldest first. */
  chat: {
    id: string
    writer: string
    name: string
    guest: boolean
    text: string
    at: number
  }[]
  /** The open note inboxes: their link and when they close. */
  inboxes: Map<string, { url: string; closesAt: number }>
  /** The breakout (#270): who is in which room, or null. */
  breakout: MockBreakout | null
  /** How many elements were stored and how many moves were passed on. */
  stored: number
  moves: number
  /** Every pointer position that was passed on, oldest first. */
  cursors: { x: number; y: number }[]
  /** How often a pointer was hidden. */
  hiddenCursors: number
  /** How many changes of rankings came. */
  rankingMessages: number
}

/** A breakout as the real server sends it. */
export interface MockBreakout {
  state: 'assigning' | 'running'
  rooms: string[]
  members: { person: string; name: string; room: string }[]
  timerRun: string | null
  startedBy: string | null
}

/** Where a video played for everybody is, as the real server sends it. */
interface Playback {
  state: 'playing' | 'paused'
  positionMs: number
  since: number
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
        timers: new Map(),
        videos: new Map(),
        parkings: new Map(),
        comments: [],
        chat: [],
        inboxes: new Map(),
        breakout: null,
        stored: 0,
        moves: 0,
        cursors: [],
        hiddenCursors: 0,
        rankingMessages: 0,
      }
      this.rooms.set(boardId, room)
    }
    return room
  }

  /** Puts elements on a board as if they had always been there. */
  /** How many elements the board stored and how many moves it passed on since it was opened. */
  traffic(boardId: string): { stored: number; moves: number } {
    const room = this.room(boardId)
    return { stored: room.stored, moves: room.moves }
  }

  has(boardId: string, ...elements: StoredElement[]) {
    for (const element of elements) {
      this.room(boardId).elements.set(element.id, { ...element })
    }
  }

  /** What is on a board, without what was deleted. */
  /** The chat of a board, oldest first. */
  chat(boardId: string) {
    return this.room(boardId).chat
  }

  /** Someone else wrote in the chat of a board, as if it were long ago. */
  hasChat(
    boardId: string,
    ...messages: {
      id: string
      writer: string
      name: string
      text: string
      at: number
    }[]
  ) {
    this.room(boardId).chat.push(
      ...messages.map((message) => ({ ...message, guest: false })),
    )
  }

  /** The comments on a board, in the order they were written. */
  comments(boardId: string) {
    return this.room(boardId).comments
  }

  elements(boardId: string): StoredElement[] {
    return [...this.room(boardId).elements.values()].filter(
      (element) => !element.deleted,
    )
  }

  /** How a timer element of a board runs, or undefined when it was reset. */
  timer(boardId: string, element: string): ElementTimer | undefined {
    return this.room(boardId).timers.get(element)
  }

  /** A countdown element runs out: the server tells everybody. */
  endTimer(boardId: string, element: string) {
    const room = this.room(boardId)
    const timer = room.timers.get(element)
    if (timer?.mode === 'countdown') {
      const ended: ElementTimer = {
        ...timer,
        state: 'ended',
        endsAt: Date.now(),
        remainingMs: 0,
      }
      room.timers.set(element, ended)
      broadcast(room, {
        type: 'elementTimer',
        element,
        now: Date.now(),
        timer: ended,
      })
    }
  }

  /** Whether an inbox is open, with its link and closing time. */
  inbox(boardId: string, element: string) {
    return this.room(boardId).inboxes.get(element)
  }

  /** A guest sends a note to an inbox: it lands as the real server would put it, from nobody. */
  guestNote(boardId: string, note: StoredElement) {
    const room = this.room(boardId)
    room.elements.set(note.id, { ...note })
    broadcast(room, { type: 'elements', by: 'guest', elements: [note] })
  }

  /**
   * The AI assistant changes a board for a request (#143): everybody gets the
   * elements, marked with the request, as the real server sends them.
   */
  assistantChange(
    boardId: string,
    request: string,
    puts: StoredElement[],
    deletes: string[] = [],
  ) {
    const room = this.room(boardId)
    const gone = deletes.flatMap((id) => {
      const stored = room.elements.get(id)
      if (stored === undefined) {
        return []
      }
      const deleted = { ...stored, version: stored.version + 1, deleted: true }
      room.elements.set(id, deleted)
      return [deleted]
    })
    puts.forEach((element) => room.elements.set(element.id, { ...element }))
    broadcast(room, {
      type: 'elements',
      by: `assistant:${request}`,
      elements: [...puts, ...gone],
    })
  }

  /** The pointer positions sent on a board, oldest first. */
  cursors(boardId: string) {
    return this.room(boardId).cursors
  }

  /** How often a pointer on the board was hidden from the others. */
  hiddenCursors(boardId: string) {
    return this.room(boardId).hiddenCursors
  }

  /** How many changes of rankings came for a board. */
  rankingMessages(boardId: string) {
    return this.room(boardId).rankingMessages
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
        voter: voterOf(connection.person),
        role: connection.role,
        board: { name: room.name, background: room.background },
        elements: this.elements(boardId),
        people: room.connections.map((other) => other.person),
        now: Date.now(),
        elementTimers: [...room.timers].map(([element, timer]) => ({
          element,
          timer,
        })),
        elementVideos: [...room.videos].map(([element, playback]) => ({
          element,
          playback,
        })),
        inboxes: [...room.inboxes].map(([element, open]) => ({
          element,
          open: true,
          ...open,
        })),
        comments: room.comments.filter(
          (comment) => !room.elements.get(comment.element)?.deleted,
        ),
        parkings: [...room.parkings]
          .filter(
            ([lot, people]) =>
              people.length > 0 && !room.elements.get(lot)?.deleted,
          )
          .map(([element, people]) => ({ element, people })),
        breakout: room.breakout,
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
            // A list that is there keeps its entries, as on the real server; a ranking its entries and own orders.
            const kept =
              rest.type === 'ranking' &&
              stored !== undefined &&
              !stored.deleted &&
              stored.type === 'ranking' &&
              !restore
                ? {
                    ...rest,
                    data: {
                      ...rest.data,
                      entries: stored.data?.entries,
                      ranks: stored.data?.ranks,
                    },
                  }
                : rest.type === 'todo' &&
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
            room.stored++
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
      case 'inbox': {
        const element = message.element as string
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        if (room.elements.get(element)?.type !== 'inbox') {
          send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'invalid_inbox',
          })
          return
        }
        if (typeof message.open === 'number') {
          const open = {
            url: `http://localhost/g/token-${element}-${room.stored++}`,
            closesAt: Date.now() + message.open * 60_000,
          }
          room.inboxes.set(element, open)
          broadcast(
            room,
            { type: 'inbox', by, element, open: true, ...open },
            from,
          )
          send(from, {
            type: 'inbox',
            by,
            seq: message.seq,
            element,
            open: true,
            ...open,
          })
        } else {
          room.inboxes.delete(element)
          broadcast(room, { type: 'inbox', by, element, open: false }, from)
          send(from, {
            type: 'inbox',
            by,
            seq: message.seq,
            element,
            open: false,
          })
        }
        break
      }
      case 'comment': {
        const element = message.element as string
        const stored = room.elements.get(element)
        const text = String(message.text ?? '').trim()
        if (
          stored === undefined ||
          stored.deleted ||
          stored.type === 'line' ||
          stored.type === 'pen' ||
          text === ''
        ) {
          send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'invalid_comment',
          })
          return
        }
        room.comments.push({
          id: message.id as string,
          element,
          accountId: from.person.accountId,
          name: from.person.name,
          text,
          at: Date.now(),
        })
        const comments = room.comments.filter(
          (comment) => comment.element === element,
        )
        broadcast(
          room,
          { type: 'comments', by, elements: [element], comments },
          from,
        )
        send(from, {
          type: 'comments',
          by,
          seq: message.seq,
          elements: [element],
          comments,
        })
        break
      }
      case 'uncomment': {
        const comment = room.comments.find((other) => other.id === message.id)
        if (comment === undefined) {
          return
        }
        if (
          comment.accountId !== from.person.accountId &&
          from.role !== 'owner'
        ) {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        room.comments = room.comments.filter((other) => other !== comment)
        const comments = room.comments.filter(
          (other) => other.element === comment.element,
        )
        broadcast(
          room,
          { type: 'comments', by, elements: [comment.element], comments },
          from,
        )
        send(from, {
          type: 'comments',
          by,
          seq: message.seq,
          elements: [comment.element],
          comments,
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
      case 'ranking': {
        // As the real server: the shared list one entry at a time, own orders under the sender's key.
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const stored = room.elements.get(message.element as string)
        if (
          stored === undefined ||
          stored.deleted ||
          stored.type !== 'ranking'
        ) {
          send(from, { type: 'elements', by, seq: message.seq, elements: [] })
          return
        }
        const before = stored.data as unknown as RankingData
        if (before.frozen === true) {
          send(from, { type: 'refused', seq: message.seq, code: 'frozen' })
          return
        }
        const key = sha256(`${voterOf(from.person)}:${stored.id}`).slice(0, 32)
        const after = withRankingOp(
          before,
          message.op as RankingOp,
          key,
          String(from.person.name),
        )
        const next =
          after === before
            ? stored
            : {
                ...stored,
                data: after as unknown as Record<string, unknown>,
                version: stored.version + 1,
              }
        room.elements.set(stored.id, next)
        room.rankingMessages++
        if (next !== stored) {
          broadcast(room, { type: 'elements', by, elements: [next] }, from)
        }
        send(from, { type: 'elements', by, seq: message.seq, elements: [next] })
        break
      }
      case 'poll': {
        // As the real server: the key of the sender's vote follows from their voter value and the poll.
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const stored = room.elements.get(message.element as string)
        if (stored === undefined || stored.deleted || stored.type !== 'poll') {
          send(from, { type: 'elements', by, seq: message.seq, elements: [] })
          return
        }
        const op = message.op as { op: string; choices?: string[] }
        if (op.op !== 'clear' && stored.data?.closed === true) {
          send(from, { type: 'refused', seq: message.seq, code: 'closed' })
          return
        }
        const key = sha256(`${voterOf(from.person)}:${stored.id}`).slice(0, 32)
        const before = (stored.data?.votes ?? []) as PollVote[]
        let votes: PollVote[] = before.filter((vote) => vote.key !== key)
        if (op.op === 'set') {
          const vote: PollVote = { key, choices: [...(op.choices ?? [])] }
          if (stored.data?.named === true) {
            vote.name = String(from.person.name)
          }
          const index = before.findIndex((other) => other.key === key)
          votes =
            index === -1
              ? [...before, vote]
              : before.map((other, at) => (at === index ? vote : other))
        } else if (op.op === 'clear') {
          votes = []
        }
        const next = {
          ...stored,
          data: { ...stored.data, votes },
          version: stored.version + 1,
        }
        room.elements.set(stored.id, next)
        broadcast(room, { type: 'elements', by, elements: [next] }, from)
        send(from, { type: 'elements', by, seq: message.seq, elements: [next] })
        break
      }
      case 'wheel': {
        // As the real server: it picks, and nobody else does.
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const stored = room.elements.get(message.element as string)
        const data =
          stored === undefined || stored.deleted || stored.type !== 'wheel'
            ? null
            : withWheelOp(
                stored.data as unknown as WheelData,
                message.op as WheelOp,
                Date.now(),
              )
        if (stored === undefined || data === null) {
          send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: stored === undefined ? [] : [stored],
          })
          return
        }
        const next = {
          ...stored,
          data: data as unknown as Record<string, unknown>,
          version: stored.version + 1,
        }
        room.elements.set(stored.id, next)
        broadcast(room, { type: 'elements', by, elements: [next] }, from)
        send(from, { type: 'elements', by, seq: message.seq, elements: [next] })
        break
      }
      case 'mood': {
        // As the real server: the key of the sender's slider follows from their voter value and the meter.
        if (from.role === 'viewer') {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        const stored = room.elements.get(message.element as string)
        if (stored === undefined || stored.deleted || stored.type !== 'mood') {
          send(from, { type: 'elements', by, seq: message.seq, elements: [] })
          return
        }
        const key = sha256(`${voterOf(from.person)}:${stored.id}`).slice(0, 32)
        const op = message.op as { op: string; value?: number }
        const before = (stored.data?.votes ?? []) as MoodVote[]
        const others = before.filter((vote) => vote.key !== key)
        let votes: MoodVote[] = others
        if (op.op === 'set') {
          const vote: MoodVote = { key, value: Number(op.value) }
          if (stored.data?.named === true) {
            vote.name = String(from.person.name)
          }
          const index = before.findIndex((other) => other.key === key)
          votes =
            index === -1
              ? [...before, vote]
              : before.map((other, at) => (at === index ? vote : other))
        } else if (op.op === 'clear') {
          votes = []
        }
        const next = {
          ...stored,
          data: { ...stored.data, votes },
          version: stored.version + 1,
        }
        room.elements.set(stored.id, next)
        broadcast(room, { type: 'elements', by, elements: [next] }, from)
        send(from, { type: 'elements', by, seq: message.seq, elements: [next] })
        break
      }
      case 'move':
        // Passed on and not stored, only what is on the board, nothing of a viewer.
        if (from.role !== 'viewer') {
          const elements = (message.elements as StoredElement[]).filter(
            (element) => {
              const stored = room.elements.get(element.id)
              return stored !== undefined && !stored.deleted
            },
          )
          if (elements.length > 0) {
            room.moves++
            broadcast(room, { type: 'move', by, elements }, from)
          }
        }
        break
      case 'cursor':
        if (message.hidden === true) {
          room.hiddenCursors++
          broadcast(room, { type: 'cursor', id: by, hidden: true }, from)
          break
        }
        room.cursors.push({ x: Number(message.x), y: Number(message.y) })
        broadcast(
          room,
          { type: 'cursor', id: by, x: message.x, y: message.y },
          from,
        )
        break
      case 'selection':
        broadcast(room, { type: 'selection', id: by, ids: message.ids }, from)
        break
      case 'chat': {
        const text = String(message.text ?? '').trim()
        if (text === '' || text.length > 1000) {
          send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'invalid_chat',
          })
          return
        }
        const stored = {
          id: message.id as string,
          writer: from.person.accountId,
          name: from.person.name,
          guest: false,
          text,
          at: Date.now(),
        }
        room.chat.push(stored)
        broadcast(room, { type: 'chat', by, messages: [stored] }, from)
        send(from, { type: 'chat', by, seq: message.seq, messages: [stored] })
        break
      }
      case 'unchat': {
        const stored = room.chat.find((other) => other.id === message.id)
        if (
          stored !== undefined &&
          stored.writer !== from.person.accountId &&
          from.role !== 'owner'
        ) {
          send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
          return
        }
        room.chat = room.chat.filter((other) => other !== stored)
        broadcast(room, { type: 'unchatted', by, id: message.id }, from)
        send(from, { type: 'unchatted', by, seq: message.seq, id: message.id })
        break
      }
      case 'chat_more': {
        const before = (message.before as string | null | undefined) ?? null
        const end =
          before === null
            ? room.chat.length
            : room.chat.findIndex((other) => other.id === before)
        const start = Math.max(0, end - 50)
        send(from, {
          type: 'chat_page',
          before,
          more: start > 0,
          messages: room.chat.slice(start, end),
        })
        break
      }
      case 'chat_unread':
        send(from, {
          type: 'chat_unread',
          count: room.chat.filter(
            (other) =>
              other.at > (message.after as number) &&
              other.writer !== from.person.accountId,
          ).length,
        })
        break
      case 'live':
        // Passed on to the others, never stored; viewers may send too.
        if (
          ['👍', '❤️', '👏', '😂', '😮', '🎉'].includes(message.emoji as string)
        ) {
          broadcast(room, { type: 'live', by, emoji: message.emoji }, from)
        }
        break
      case 'highlight': {
        // Passed on to the others with what is on the board, never stored; viewers may send too.
        const ids = (message.ids as string[]).filter((id) => {
          const stored = room.elements.get(id)
          return stored !== undefined && !stored.deleted
        })
        if (ids.length > 0) {
          broadcast(room, { type: 'highlight', by, ids }, from)
        }
        break
      }
      case 'view':
        broadcast(
          room,
          {
            type: 'view',
            id: by,
            x: message.x,
            y: message.y,
            w: message.w,
            h: message.h,
            zoom: message.zoom,
          },
          from,
        )
        break
      case 'follow':
        for (const connection of room.connections) {
          if (connection !== from && connection.person.id === message.id) {
            send(connection, { type: 'followed', by, on: message.on })
          }
        }
        break
      case 'bring': {
        // To those named, or everybody else; only owners and editors bring.
        if (from.role === 'viewer') {
          break
        }
        const ids = message.all === true ? null : (message.ids as string[])
        for (const connection of room.connections) {
          if (
            connection !== from &&
            (ids === null || ids.includes(connection.person.id))
          ) {
            send(connection, { type: 'brought', by })
          }
        }
        break
      }
      case 'ping':
        send(from, { type: 'pong', now: Date.now() })
        break
      case 'timer':
        this.timerCommand(room, from, message)
        break
      case 'breakout':
        this.breakoutCommand(room, from, message)
        break
      case 'video':
        this.videoCommand(room, from, message)
        break
    }
  }

  /** Starts the board with a breakout, as if it had been set up before the page opened. */
  hasBreakout(boardId: string, breakout: MockBreakout) {
    this.room(boardId).breakout = breakout
  }

  /** The breakout of a board, as the server keeps it. */
  breakout(boardId: string): MockBreakout | null {
    return this.room(boardId).breakout
  }

  /**
   * Commands of the breakout (#270), as the real server takes them. "Shuffle"
   * goes round the rooms in the order people joined, so that tests know who goes where.
   */
  private breakoutCommand(room: Room, from: Connection, message: Message) {
    const refuse = (code: string) =>
      send(from, { type: 'refused', seq: message.seq, code })
    if (from.role === 'viewer' || from.person.accountId.startsWith('guest')) {
      refuse('forbidden')
      return
    }
    const now = Date.now()
    const current: MockBreakout = room.breakout ?? {
      state: 'assigning',
      rooms: [],
      members: [],
      timerRun: null,
      startedBy: null,
    }
    const nameOf = (person: string) =>
      room.connections.find((other) => other.person.accountId === person)
        ?.person.name ??
      current.members.find((member) => member.person === person)?.name
    switch (message.action) {
      case 'assign': {
        const person = message.person as string
        const target = message.room as string | null
        const name = nameOf(person)
        if (name === undefined) {
          refuse('invalid_breakout')
          return
        }
        const members = current.members.filter((m) => m.person !== person)
        if (target !== null) {
          members.push({ person, name, room: target })
        }
        room.breakout = {
          ...current,
          members,
          rooms:
            target === null || current.rooms.includes(target)
              ? current.rooms
              : [...current.rooms, target],
        }
        break
      }
      case 'shuffle': {
        const rooms = message.rooms as string[]
        const people = [
          ...new Map(
            room.connections
              .filter(
                (other) => other.person.accountId !== from.person.accountId,
              )
              .map((other) => [other.person.accountId, other.person.name]),
          ),
        ]
        room.breakout = {
          ...current,
          rooms,
          members: people.map(([person, name], index) => ({
            person,
            name,
            room: rooms[index % rooms.length],
          })),
        }
        break
      }
      case 'start': {
        if (current.state === 'running') {
          refuse('breakout_running')
          return
        }
        if (current.members.length === 0) {
          refuse('breakout_empty')
          return
        }
        const seconds = Number(message.seconds)
        let timerRun: string | null = null
        if (seconds > 0) {
          timerRun = `breakout-${now}`
          broadcast(room, {
            type: 'timer',
            now,
            timer: {
              run: timerRun,
              state: 'running',
              durationMs: seconds * 1000,
              remainingMs: seconds * 1000,
              endsAt: now + seconds * 1000,
              startedBy: {
                accountId: from.person.accountId,
                name: from.person.name,
              },
            },
          })
        }
        const rooms = (message.rooms as string[] | undefined) ?? current.rooms
        room.breakout = {
          ...current,
          state: 'running',
          rooms: [...new Set([...rooms, ...current.rooms])],
          timerRun,
          startedBy: from.person.accountId,
        }
        break
      }
      case 'end': {
        if (current.timerRun !== null) {
          broadcast(room, { type: 'timer', now, timer: null })
        }
        room.breakout = null
        broadcast(room, {
          type: 'breakout',
          by: from.person.id,
          seq: message.seq,
          breakout: null,
          back: message.view,
        })
        return
      }
      default:
        refuse('invalid_breakout')
        return
    }
    broadcast(room, {
      type: 'breakout',
      by: from.person.id,
      seq: message.seq,
      breakout: room.breakout,
    })
  }

  /** Where a video of a board is for everybody, or undefined when it does not play for everybody. */
  playback(boardId: string, element: string): Playback | undefined {
    return this.room(boardId).videos.get(element)
  }

  /** Commands for videos played for everybody, as the real server takes them. */
  private videoCommand(room: Room, from: Connection, message: Message) {
    const element = message.element as string
    const stored = room.elements.get(element)
    if (from.role === 'viewer') {
      send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
      return
    }
    if (stored?.type !== 'video' || stored.data?.together !== true) {
      send(from, { type: 'refused', seq: message.seq, code: 'invalid_video' })
      return
    }
    const now = Date.now()
    const playback: Playback = {
      state:
        message.action === 'play'
          ? 'playing'
          : message.action === 'pause'
            ? 'paused'
            : (room.videos.get(element)?.state ?? 'paused'),
      positionMs: Number(message.at),
      since: now,
    }
    room.videos.set(element, playback)
    broadcast(room, {
      type: 'elementVideo',
      element,
      by: from.person.id,
      seq: message.seq,
      now,
      playback,
    })
  }

  /** Commands for timer elements, as the real server takes them, without the checks of stale runs. */
  private timerCommand(room: Room, from: Connection, message: Message) {
    const element = message.element as string
    if (from.role === 'viewer') {
      send(from, { type: 'refused', seq: message.seq, code: 'forbidden' })
      return
    }
    const stored = room.elements.get(element)
    const now = Date.now()
    const current = room.timers.get(element)
    let next: ElementTimer | undefined
    if (message.action === 'start') {
      const run = `run-${now}`
      next =
        stored?.data?.mode === 'stopwatch'
          ? {
              mode: 'stopwatch',
              run,
              state: 'running',
              since: now,
              elapsedMs: 0,
            }
          : {
              mode: 'countdown',
              run,
              state: 'running',
              durationMs: Number(stored?.data?.seconds) * 1000,
              endsAt: now + Number(stored?.data?.seconds) * 1000,
              remainingMs: Number(stored?.data?.seconds) * 1000,
            }
    } else if (message.action !== 'reset' && current !== undefined) {
      if (current.mode === 'stopwatch') {
        const counted =
          current.state === 'running' ? now - current.since! : current.elapsedMs
        next =
          message.action === 'pause'
            ? { ...current, state: 'paused', since: null, elapsedMs: counted }
            : { ...current, state: 'running', since: now - counted }
      } else {
        const left =
          current.state === 'running'
            ? Math.max(0, current.endsAt! - now)
            : current.state === 'paused'
              ? current.remainingMs
              : 0
        next =
          message.action === 'pause'
            ? { ...current, state: 'paused', endsAt: null, remainingMs: left }
            : message.action === 'resume'
              ? { ...current, state: 'running', endsAt: now + left }
              : {
                  ...current,
                  state: 'running',
                  durationMs: current.durationMs + 60_000,
                  endsAt: now + left + 60_000,
                  remainingMs: left + 60_000,
                }
      }
    }
    if (next === undefined) {
      room.timers.delete(element)
    } else {
      room.timers.set(element, next)
    }
    broadcast(room, {
      type: 'elementTimer',
      element,
      by: from.person.id,
      seq: message.seq,
      now,
      timer: next ?? null,
    })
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

export function inbox(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'inbox',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 752,
      h: 568,
      label: 'Add your notes',
      color: 'blue',
      ...data,
    },
  }
}

export function timer(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'timer',
    z: 1,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 200,
      h: 120,
      label: 'Group A',
      color: 'white',
      mode: 'countdown',
      seconds: 300,
      ...data,
    },
  }
}

export function video(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'video',
    z: 1,
    version: 1,
    data: {
      x: -240,
      y: -135,
      w: 480,
      h: 270,
      provider: 'youtube',
      video: 'dQw4w9WgXcQ',
      hash: null,
      start: 0,
      title: 'A song',
      image: null,
      together: false,
      ...data,
    },
  }
}

export function room(
  id: string,
  data: Record<string, unknown> = {},
): StoredElement {
  return {
    id,
    type: 'room',
    z: 0,
    version: 1,
    data: {
      x: 0,
      y: 0,
      w: 1200,
      h: 800,
      label: 'Room',
      color: 'blue',
      ...data,
    },
  }
}

function sha256(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/** The voter value of a person for mood meters: the real server derives it from a secret. */
function voterOf(person: {
  accountId?: unknown
  guestId?: unknown
  id?: unknown
}): string {
  return sha256(
    `voter:${String(person.accountId ?? person.guestId ?? person.id)}`,
  )
}
