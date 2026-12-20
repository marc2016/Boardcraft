import { vi } from 'vitest'

import type { Role } from '@/lib/api'
import type {
  Background,
  BoardElement,
  Reactor,
  TimerData,
  TodoData,
} from '@/whiteboard/model'
import type { BoardTimer, Person } from '@/whiteboard/store'
import type { ElementTimer } from '@/timer/elementTimer'
import type { Playback } from '@/whiteboard/playback'
import type { SocketLike } from '@/whiteboard/sync'
import { applyTodoOp, type TodoOp } from '@/whiteboard/todo'
import { moodKey, withMoodOp, type MoodOp } from '@/whiteboard/mood'
import type {
  MoodData,
  PollData,
  RankingData,
  WheelData,
} from '@/whiteboard/model'
import { sorts, withRankingOp, type RankingOp } from '@/whiteboard/ranking'
import { withWheelOp, type WheelOp } from '@/whiteboard/wheelSpin'
import { withPollOp, type PollOp } from '@/whiteboard/poll'

import { ADA } from './server'

type Stored =
  | (Omit<BoardElement, 'version'> & { version: number; deleted?: false })
  | { id: string; version: number; deleted: true }

interface Message {
  type: string
  [key: string]: unknown
}

/**
 * Somebody as the real server sends them. The fake keeps a guest under the
 * account id the web app makes up for them, `guest:<id>`; on the wire a guest
 * has no account but a guest id of its own.
 */
/** The voter value of a person for mood meters: the real server derives it from a secret. */
export function voterOf(accountId: string): string {
  return `voter-${accountId}`
}

function onTheWire<T extends { accountId: string }>(person: T) {
  if (!person.accountId.startsWith('guest:')) {
    return person
  }
  const guestId = person.accountId.slice('guest:'.length)
  return { ...person, accountId: null, guestId, guest: true }
}

/** One connection to the fake board server, as the web app sees it. */
export class FakeSocket implements SocketLike {
  onmessage: ((event: { data: string }) => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null
  /** Everything the web app sent on this connection. */
  readonly sent: Message[] = []
  person: Person | null = null
  role: Role = 'editor'
  closed = false
  private readonly server: FakeBoardServer

  constructor(server: FakeBoardServer) {
    this.server = server
  }

  send(data: string) {
    if (this.closed) {
      throw new Error('The connection is closed.')
    }
    const message = JSON.parse(data) as Message
    this.sent.push(message)
    this.server.receive(this, message)
  }

  close() {
    this.server.drop(this)
  }

  /** What was sent of one kind, for example every `put`. */
  sentOf(type: string): Message[] {
    return this.sent.filter((message) => message.type === type)
  }
}

/**
 * Stands in for the server's side of a board: it stores elements with versions
 * and tombstones the way the real one does and passes everything on to
 * everybody connected. A test decides when a connection is accepted and can
 * hold back what the server sends, to play through what happens on a slow line.
 */
export class FakeBoardServer {
  readonly elements = new Map<string, Stored>()
  /** Per note, per emoji, who gave it, the first first. */
  readonly reactions = new Map<string, Map<string, Reactor[]>>()
  /** Per parking lot, who is parked in it, the first first. */
  readonly parkings = new Map<string, Reactor[]>()
  readonly sockets: FakeSocket[] = []
  /** Numbers from 0 to below 1 for the picks of wheels; a test may set them. */
  wheelRandom: () => number = Math.random
  /** Every `mood` message that came in, the first first. */
  readonly moodMessages: Record<string, unknown>[] = []
  readonly rankingMessages: Record<string, unknown>[] = []
  /** Every `poll` message that came in, the first first. */
  readonly pollMessages: Record<string, unknown>[] = []
  name = 'Sprint planning'
  background: Background = 'grid'
  /** The role the next person to connect gets. */
  role: Role = 'editor'
  /** Who the next person to connect is. */
  next: { accountId: string; name: string } = { accountId: 'ada', name: 'Ada' }
  /** Accepts connections by itself a moment after they are opened. */
  autoAccept = false
  /** With a code, connections are closed with it instead of being accepted. */
  refuseWith: number | null = null
  private waiting: FakeSocket[] = []
  private held: (() => void)[] | null = null
  /** How many connections were opened so far. */
  opened = 0
  /** The board's timer, as the real server would send it. */
  timer: BoardTimer | null = null
  /** How the timer elements run, by element, as the real server keeps it. */
  readonly elementTimers = new Map<string, ElementTimer>()
  /** Where the videos played for everybody are, by element, as the real server keeps it. */
  readonly elementVideos = new Map<string, Playback>()
  /** The server's clock; by default the browser's own. */
  now: () => number = () => Date.now()
  private runs = 0

  /** Give this to the sync as `createSocket`. */
  connect = (): FakeSocket => {
    const socket = new FakeSocket(this)
    socket.role = this.role
    socket.person = {
      id: `c${++this.opened}`,
      accountId: this.next.accountId,
      name: this.next.name,
      color: (this.opened - 1) % 8,
    }
    this.waiting.push(socket)
    if (this.autoAccept) {
      setTimeout(() => this.accept(), 0)
    }
    return socket
  }

  /** The connection opened last. */
  get last(): FakeSocket {
    return this.sockets[this.sockets.length - 1]
  }

  /** Puts an element on the board as if it had always been there. */
  has(...elements: BoardElement[]) {
    for (const element of elements) {
      this.elements.set(element.id, { ...element })
    }
  }

  live(): BoardElement[] {
    return [...this.elements.values()].filter(
      (element): element is BoardElement => !element.deleted,
    )
  }

  /** Lets everybody in who is waiting, or turns them away. */
  accept() {
    const waiting = this.waiting
    this.waiting = []
    for (const socket of waiting) {
      if (this.refuseWith !== null) {
        socket.closed = true
        socket.onclose?.({ code: this.refuseWith })
        continue
      }
      const person = socket.person!
      // Like the real server: the list names the others, and they hear of the newcomer.
      this.send(socket, {
        type: 'init',
        you: onTheWire(person),
        voter: voterOf(person.accountId),
        role: socket.role,
        board: { name: this.name, background: this.background },
        elements: this.live(),
        people: this.sockets.map((other) => onTheWire(other.person!)),
        reactions: this.reactionsOf(this.live().map((element) => element.id)),
        parkings: this.parkingsOf(this.live().map((element) => element.id)),
        now: this.now(),
        timer: this.timer,
        elementTimers: [...this.elementTimers].map(([element, timer]) => ({
          element,
          timer,
        })),
        elementVideos: [...this.elementVideos].map(([element, playback]) => ({
          element,
          playback,
        })),
      })
      this.broadcast({ type: 'joined', ...onTheWire(person) })
      this.sockets.push(socket)
    }
  }

  /** Gives a reaction as somebody else would. */
  react(element: string, emoji: string, person: Reactor) {
    const known = this.reactions.get(element) ?? new Map<string, Reactor[]>()
    known.set(emoji, [
      ...(known.get(emoji) ?? []).filter(
        (other) => other.accountId !== person.accountId,
      ),
      person,
    ])
    this.reactions.set(element, known)
    this.broadcast({
      type: 'reactions',
      by: 'somebody',
      reactions: [{ element, emoji, people: known.get(emoji)!.map(onTheWire) }],
    })
  }

  /** Parks somebody else in a lot, as they would, and tells everybody. */
  park(element: string, person: Reactor) {
    const changed = this.placeParking(element, person)
    this.broadcast({
      type: 'parking',
      by: 'somebody',
      lots: changed.map((lot) => ({
        element: lot,
        people: this.parkings.get(lot) ?? [],
      })),
    })
  }

  /** Lots of these elements that have somebody in them. */
  parkingsOf(elements: readonly string[]) {
    return elements.flatMap((element) => {
      const people = this.parkings.get(element) ?? []
      return people.length > 0 ? [{ element, people }] : []
    })
  }

  /** Puts the person into the lot and out of every other; returns the lots that changed. */
  private placeParking(element: string | null, person: Reactor): string[] {
    const changed: string[] = []
    for (const [lot, people] of this.parkings) {
      if (
        lot !== element &&
        people.some((p) => p.accountId === person.accountId)
      ) {
        this.parkings.set(
          lot,
          people.filter((p) => p.accountId !== person.accountId),
        )
        changed.push(lot)
      }
    }
    if (element !== null) {
      const people = this.parkings.get(element) ?? []
      if (!people.some((p) => p.accountId === person.accountId)) {
        this.parkings.set(element, [...people, person])
        changed.push(element)
      }
    }
    return changed
  }

  reactionsOf(elements: readonly string[]) {
    return elements.flatMap((element) =>
      [...(this.reactions.get(element) ?? [])].map(([emoji, people]) => ({
        element,
        emoji,
        people: people.map(onTheWire),
      })),
    )
  }

  /** Sets the board's timer as somebody else would, and tells everybody. */
  setTimer(timer: BoardTimer | null) {
    this.timer = timer
    this.broadcast({ type: 'timer', now: this.now(), timer })
  }

  /** The timer ran out: the server tells everybody. */
  endTimer() {
    if (this.timer !== null) {
      this.setTimer({
        ...this.timer,
        state: 'ended',
        endsAt: this.now(),
        remainingMs: 0,
      })
    }
  }

  private timerCommand(from: FakeSocket, message: Message) {
    const by = from.person!.id
    const refuse = (code: string) =>
      this.send(from, { type: 'refused', seq: message.seq, code })
    if (from.role === 'viewer') {
      refuse('forbidden')
      return
    }
    const now = this.now()
    const current = this.timer
    if (message.action === 'start') {
      if (current !== null) {
        refuse('timer_exists')
        this.send(from, { type: 'timer', now, timer: current })
        return
      }
      const ms = (message.seconds as number) * 1000
      this.timer = {
        run: `run-${++this.runs}`,
        state: 'running',
        durationMs: ms,
        endsAt: now + ms,
        remainingMs: ms,
        startedBy: {
          accountId: from.person!.accountId,
          name: from.person!.name,
        },
      }
    } else if (current === null || current.run !== message.run) {
      this.send(from, {
        type: 'timer',
        by,
        seq: message.seq,
        now,
        timer: current,
      })
      return
    } else {
      const left =
        current.state === 'running'
          ? Math.max(0, current.endsAt! - now)
          : current.state === 'paused'
            ? current.remainingMs
            : 0
      switch (message.action) {
        case 'stop':
          this.timer = null
          break
        case 'pause':
          this.timer = {
            ...current,
            state: 'paused',
            endsAt: null,
            remainingMs: left,
          }
          break
        case 'resume':
          this.timer = {
            ...current,
            state: 'running',
            endsAt: now + left,
            remainingMs: left,
          }
          break
        case 'add':
          this.timer =
            current.state === 'paused'
              ? {
                  ...current,
                  remainingMs: left + 60_000,
                  durationMs: current.durationMs + 60_000,
                }
              : {
                  ...current,
                  state: 'running',
                  endsAt: now + left + 60_000,
                  remainingMs: left + 60_000,
                  durationMs: current.durationMs + 60_000,
                }
          break
      }
    }
    this.broadcast({
      type: 'timer',
      by,
      seq: message.seq,
      now,
      timer: this.timer,
    })
  }

  /** Sets how a timer element runs as somebody else would, and tells everybody. */
  setElementTimer(element: string, timer: ElementTimer | null) {
    if (timer === null) {
      this.elementTimers.delete(element)
    } else {
      this.elementTimers.set(element, timer)
    }
    this.broadcast({ type: 'elementTimer', element, now: this.now(), timer })
  }

  /** Sets where a video played for everybody is, as somebody else would, and tells everybody. */
  setElementVideo(element: string, playback: Playback | null) {
    if (playback === null) {
      this.elementVideos.delete(element)
    } else {
      this.elementVideos.set(element, playback)
    }
    this.broadcast({ type: 'elementVideo', element, now: this.now(), playback })
  }

  private videoCommand(from: FakeSocket, message: Message) {
    const element = message.element as string
    const refuse = (code: string) =>
      this.send(from, { type: 'refused', seq: message.seq, code })
    if (from.role === 'viewer') {
      refuse('forbidden')
      return
    }
    const stored = this.elements.get(element)
    if (
      stored === undefined ||
      stored.deleted === true ||
      stored.type !== 'video' ||
      !(stored.data as { together?: boolean }).together
    ) {
      refuse('invalid_video')
      return
    }
    const now = this.now()
    const playback: Playback = {
      state:
        message.action === 'play'
          ? 'playing'
          : message.action === 'pause'
            ? 'paused'
            : (this.elementVideos.get(element)?.state ?? 'paused'),
      positionMs: message.at as number,
      since: now,
    }
    this.elementVideos.set(element, playback)
    this.broadcast({
      type: 'elementVideo',
      element,
      by: from.person!.id,
      seq: message.seq,
      now,
      playback,
    })
  }

  /** A countdown element ran out: the server tells everybody. */
  endElementTimer(element: string) {
    const timer = this.elementTimers.get(element)
    if (timer?.mode === 'countdown') {
      this.setElementTimer(element, {
        ...timer,
        state: 'ended',
        endsAt: this.now(),
        remainingMs: 0,
      })
    }
  }

  private elementTimerCommand(from: FakeSocket, message: Message) {
    const by = from.person!.id
    const element = message.element as string
    const refuse = (code: string) =>
      this.send(from, { type: 'refused', seq: message.seq, code })
    if (from.role === 'viewer') {
      refuse('forbidden')
      return
    }
    const stored = this.elements.get(element)
    if (stored === undefined || stored.deleted || stored.type !== 'timer') {
      refuse('invalid_timer')
      return
    }
    const now = this.now()
    const data = stored.data as TimerData
    const current = this.elementTimers.get(element) ?? null
    const ended =
      current?.mode === 'countdown' &&
      (current.state === 'ended' ||
        (current.state === 'running' && current.endsAt! <= now))
    const stale =
      message.action === 'start'
        ? !(current === null || ended) ||
          (message.run ?? null) !== (current?.run ?? null)
        : current === null || current.run !== message.run
    if (stale) {
      this.send(from, {
        type: 'elementTimer',
        element,
        by,
        seq: message.seq,
        now,
        timer: current,
      })
      return
    }
    let next: ElementTimer | null = null
    if (message.action === 'start') {
      const run = `run-${++this.runs}`
      if (data.mode === 'stopwatch') {
        next = {
          mode: 'stopwatch',
          run,
          state: 'running',
          since: now,
          elapsedMs: 0,
        }
      } else {
        const ms = data.seconds * 1000
        next = {
          mode: 'countdown',
          run,
          state: 'running',
          durationMs: ms,
          endsAt: now + ms,
          remainingMs: ms,
        }
      }
    } else if (message.action !== 'reset' && current !== null) {
      if (current.mode === 'stopwatch') {
        const counted =
          current.state === 'running' ? now - current.since! : current.elapsedMs
        if (message.action === 'add') {
          refuse('invalid_timer')
          return
        }
        next =
          message.action === 'pause'
            ? { ...current, state: 'paused', since: null, elapsedMs: counted }
            : {
                ...current,
                state: 'running',
                since: now - counted,
                elapsedMs: counted,
              }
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
              ? {
                  ...current,
                  state: 'running',
                  endsAt: now + left,
                  remainingMs: left,
                }
              : current.state === 'paused'
                ? {
                    ...current,
                    remainingMs: left + 60_000,
                    durationMs: current.durationMs + 60_000,
                  }
                : {
                    ...current,
                    state: 'running',
                    endsAt: now + left + 60_000,
                    remainingMs: left + 60_000,
                    durationMs: current.durationMs + 60_000,
                  }
      }
    }
    if (next === null) {
      this.elementTimers.delete(element)
    } else {
      this.elementTimers.set(element, next)
    }
    this.broadcast({
      type: 'elementTimer',
      element,
      by,
      seq: message.seq,
      now,
      timer: next,
    })
  }

  /** From now on nothing reaches the web app until `release`. */
  hold() {
    this.held ??= []
  }

  release() {
    const held = this.held ?? []
    this.held = null
    held.forEach((deliver) => deliver())
  }

  /** The line breaks: the web app notices, the server forgets the connection. */
  cut(socket: FakeSocket = this.last, code = 1006) {
    this.drop(socket)
    socket.onclose?.({ code })
  }

  drop(socket: FakeSocket) {
    if (socket.closed) {
      return
    }
    socket.closed = true
    this.waiting = this.waiting.filter((other) => other !== socket)
    const index = this.sockets.indexOf(socket)
    if (index >= 0) {
      this.sockets.splice(index, 1)
      this.broadcast({ type: 'left', id: socket.person!.id })
    }
  }

  /** Changes the role of somebody who is connected, as an owner would. */
  setRole(socket: FakeSocket, role: Role) {
    socket.role = role
    this.send(socket, { type: 'role', role })
  }

  rename(name: string, background: Background = this.background) {
    this.name = name
    this.background = background
    this.broadcast({ type: 'board', name, background })
  }

  send(socket: FakeSocket, message: Message) {
    const data = JSON.stringify(message)
    const deliver = () => {
      if (!socket.closed) {
        socket.onmessage?.({ data })
      }
    }
    if (this.held !== null) {
      this.held.push(deliver)
    } else {
      deliver()
    }
  }

  broadcast(message: Message, except?: FakeSocket) {
    for (const socket of [...this.sockets]) {
      if (socket !== except) {
        this.send(socket, message)
      }
    }
  }

  receive(from: FakeSocket, message: Message) {
    const by = from.person!.id
    switch (message.type) {
      case 'put':
      case 'delete': {
        if (from.role === 'viewer') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'forbidden',
          })
          return
        }
        const changed: Stored[] = []
        const resets: string[] = []
        if (message.type === 'put') {
          for (const element of message.elements as (BoardElement & {
            restore?: boolean
            copyOf?: string
          })[]) {
            const { restore, copyOf, ...rest } = element
            const stored = this.elements.get(element.id)
            if (stored?.deleted && !restore) {
              continue
            }
            if (stored === undefined && copyOf !== undefined) {
              const original = this.reactions.get(copyOf)
              if (original !== undefined) {
                this.reactions.set(element.id, new Map(original))
              }
            }
            // A list that is there keeps its entries, as on the real server.
            const ranking =
              rest.type === 'ranking' && !restore
                ? stored !== undefined &&
                  !stored.deleted &&
                  stored.type === 'ranking'
                  ? {
                      ...rest,
                      data: {
                        ...rest.data,
                        entries: (stored.data as RankingData).entries,
                        ranks: (stored.data as RankingData).ranks,
                      },
                    }
                  : stored === undefined
                    ? { ...rest, data: { ...rest.data, ranks: [] } }
                    : rest
                : rest
            const kept =
              ranking !== rest
                ? ranking
                : rest.type === 'todo' &&
                    stored !== undefined &&
                    !stored.deleted &&
                    stored.type === 'todo' &&
                    !restore
                  ? {
                      ...rest,
                      data: {
                        ...rest.data,
                        entries: (stored.data as TodoData).entries,
                      },
                    }
                  : rest
            const next = {
              ...kept,
              version: (stored?.version ?? 0) + 1,
            } as Stored
            this.elements.set(element.id, next)
            changed.push(next)
            // A new mode or set time resets a timer that runs, as on the real server.
            if (
              this.elementTimers.has(element.id) &&
              (stored?.deleted ||
                stored?.type !== 'timer' ||
                element.type !== 'timer' ||
                (stored.data as TimerData).mode !== element.data.mode ||
                (stored.data as TimerData).seconds !== element.data.seconds)
            ) {
              resets.push(element.id)
            }
          }
        } else {
          for (const id of message.ids as string[]) {
            const stored = this.elements.get(id)
            if (stored !== undefined && !stored.deleted) {
              const next = { id, version: stored.version + 1, deleted: true }
              this.elements.set(id, next as Stored)
              changed.push(next as Stored)
              this.elementTimers.delete(id)
            }
          }
        }
        if (changed.length > 0) {
          this.broadcast({ type: 'elements', by, elements: changed }, from)
        }
        this.send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: changed,
        })
        const brought = this.reactionsOf(
          changed.filter((element) => !element.deleted).map(({ id }) => id),
        )
        if (message.type === 'put' && brought.length > 0) {
          this.broadcast({ type: 'reactions', by, reactions: brought })
        }
        for (const element of resets) {
          this.setElementTimer(element, null)
        }
        break
      }
      case 'react': {
        const element = message.element as string
        const emoji = message.emoji as string
        const stored = this.elements.get(element)
        if (stored !== undefined && !stored.deleted && stored.type !== 'note') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'invalid_reaction',
          })
          return
        }
        if (stored === undefined || stored.deleted) {
          this.send(from, {
            type: 'reactions',
            by,
            seq: message.seq,
            reactions: [{ element, emoji, people: [] }],
          })
          return
        }
        const person = {
          accountId: from.person!.accountId,
          name: from.person!.name,
        }
        const known =
          this.reactions.get(element) ?? new Map<string, Reactor[]>()
        const others = (known.get(emoji) ?? []).filter(
          (other) => other.accountId !== person.accountId,
        )
        const mine = (known.get(emoji) ?? []).find(
          (other) => other.accountId === person.accountId,
        )
        known.set(
          emoji,
          message.on
            ? mine
              ? known.get(emoji)!
              : [...others, person]
            : others,
        )
        this.reactions.set(element, known)
        const reactions = [
          { element, emoji, people: known.get(emoji)!.map(onTheWire) },
        ]
        this.broadcast({ type: 'reactions', by, reactions }, from)
        this.send(from, { type: 'reactions', by, seq: message.seq, reactions })
        break
      }
      case 'park':
      case 'unpark-all': {
        const element = message.element as string
        const stored = this.elements.get(element)
        if (stored === undefined || stored.deleted) {
          this.send(from, {
            type: 'parking',
            by,
            seq: message.seq,
            lots: [{ element, people: [] }],
          })
          return
        }
        if (
          stored.type !== 'parking' ||
          (message.type === 'unpark-all' && from.role === 'viewer')
        ) {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: stored.type !== 'parking' ? 'invalid_parking' : 'forbidden',
          })
          return
        }
        const person = {
          accountId: from.person!.accountId,
          name: from.person!.name,
        }
        let changed: string[]
        if (message.type === 'unpark-all') {
          changed =
            (this.parkings.get(element) ?? []).length > 0 ? [element] : []
          this.parkings.delete(element)
        } else if (message.on) {
          changed = this.placeParking(element, person)
        } else {
          const people = this.parkings.get(element) ?? []
          changed = people.some((p) => p.accountId === person.accountId)
            ? [element]
            : []
          this.parkings.set(
            element,
            people.filter((p) => p.accountId !== person.accountId),
          )
        }
        const lots = (changed.length > 0 ? changed : [element]).map((lot) => ({
          element: lot,
          people: this.parkings.get(lot) ?? [],
        }))
        if (changed.length > 0) {
          this.broadcast({ type: 'parking', by, lots }, from)
        }
        this.send(from, { type: 'parking', by, seq: message.seq, lots })
        break
      }
      case 'todo': {
        if (from.role === 'viewer') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'forbidden',
          })
          return
        }
        const stored = this.elements.get(message.element as string)
        if (stored === undefined || stored.deleted || stored.type !== 'todo') {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [],
          })
          return
        }
        const before = (stored.data as TodoData).entries
        const entries = applyTodoOp(before, message.op as TodoOp)
        if (entries === before) {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [stored],
          })
          return
        }
        const next = {
          ...stored,
          data: { ...stored.data, entries: [...entries] },
          version: stored.version + 1,
        }
        this.elements.set(stored.id, next)
        this.broadcast({ type: 'elements', by, elements: [next] }, from)
        this.send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: [next],
        })
        break
      }
      case 'poll': {
        if (from.role === 'viewer') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'forbidden',
          })
          return
        }
        this.pollMessages.push(message)
        const stored = this.elements.get(message.element as string)
        if (stored === undefined || stored.deleted || stored.type !== 'poll') {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [],
          })
          return
        }
        const data = stored.data as PollData
        const op = message.op as PollOp
        if (op.op === 'clear' ? data.locked === true : data.closed === true) {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: op.op === 'clear' ? 'locked' : 'closed',
          })
          return
        }
        const votes = withPollOp(
          data,
          op,
          moodKey(voterOf(from.person!.accountId), stored.id),
          from.person!.name,
        )
        const next =
          votes === data.votes
            ? stored
            : {
                ...stored,
                data: { ...data, votes },
                version: stored.version + 1,
              }
        this.elements.set(stored.id, next)
        if (next !== stored) {
          this.broadcast({ type: 'elements', by, elements: [next] }, from)
        }
        this.send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: [next],
        })
        break
      }
      case 'wheel': {
        // As the real server: it picks, and a put never sets the pick.
        if (from.role === 'viewer') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'forbidden',
          })
          return
        }
        const stored = this.elements.get(message.element as string)
        const data =
          stored === undefined || stored.deleted || stored.type !== 'wheel'
            ? null
            : withWheelOp(
                stored.data as WheelData,
                message.op as WheelOp,
                this.now(),
                this.wheelRandom,
              )
        if (stored === undefined || data === null) {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: stored === undefined ? [] : [stored],
          })
          return
        }
        const next = { ...stored, data, version: stored.version + 1 }
        this.elements.set(stored.id, next)
        this.broadcast({ type: 'elements', by, elements: [next] }, from)
        this.send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: [next],
        })
        break
      }
      case 'mood': {
        if (from.role === 'viewer') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'forbidden',
          })
          return
        }
        this.moodMessages.push(message)
        const stored = this.elements.get(message.element as string)
        if (stored === undefined || stored.deleted || stored.type !== 'mood') {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [],
          })
          return
        }
        const data = stored.data as MoodData
        const op = message.op as MoodOp
        if (op.op === 'clear' && data.locked === true) {
          this.send(from, { type: 'refused', seq: message.seq, code: 'locked' })
          return
        }
        const votes = withMoodOp(
          data,
          op,
          moodKey(voterOf(from.person!.accountId), stored.id),
          from.person!.name,
        )
        if (votes === data.votes) {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [stored],
          })
          return
        }
        const next = {
          ...stored,
          data: { ...data, votes },
          version: stored.version + 1,
        }
        this.elements.set(stored.id, next)
        this.broadcast({ type: 'elements', by, elements: [next] }, from)
        this.send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: [next],
        })
        break
      }
      case 'ranking': {
        if (from.role === 'viewer') {
          this.send(from, {
            type: 'refused',
            seq: message.seq,
            code: 'forbidden',
          })
          return
        }
        this.rankingMessages.push(message)
        const stored = this.elements.get(message.element as string)
        if (
          stored === undefined ||
          stored.deleted ||
          stored.type !== 'ranking'
        ) {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [],
          })
          return
        }
        const data = stored.data as RankingData
        const op = message.op as RankingOp
        if (data.frozen === true) {
          this.send(from, { type: 'refused', seq: message.seq, code: 'frozen' })
          return
        }
        if (data.locked === true && !sorts(op)) {
          this.send(from, { type: 'refused', seq: message.seq, code: 'locked' })
          return
        }
        const after = withRankingOp(
          data,
          op,
          moodKey(voterOf(from.person!.accountId), stored.id),
          from.person!.name,
        )
        if (after === data) {
          this.send(from, {
            type: 'elements',
            by,
            seq: message.seq,
            elements: [stored],
          })
          return
        }
        const next = {
          ...stored,
          data: after,
          version: stored.version + 1,
        }
        this.elements.set(stored.id, next)
        this.broadcast({ type: 'elements', by, elements: [next] }, from)
        this.send(from, {
          type: 'elements',
          by,
          seq: message.seq,
          elements: [next],
        })
        break
      }
      case 'move':
        // Passed on and not stored, only what is on the board, nothing of a viewer.
        if (from.role !== 'viewer') {
          const elements = (message.elements as BoardElement[]).filter(
            (element) => {
              const stored = this.elements.get(element.id)
              return stored !== undefined && !stored.deleted
            },
          )
          if (elements.length > 0) {
            this.broadcast({ type: 'move', by, elements }, from)
          }
        }
        break
      case 'cursor':
        this.broadcast(
          message.hidden === true
            ? { type: 'cursor', id: by, hidden: true }
            : { type: 'cursor', id: by, x: message.x, y: message.y },
          from,
        )
        break
      case 'selection':
        this.broadcast({ type: 'selection', id: by, ids: message.ids }, from)
        break
      case 'view':
        this.broadcast(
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
      case 'follow': {
        const target = this.sockets.find(
          (socket) => socket.person?.id === message.id,
        )
        if (target !== undefined && target !== from) {
          this.send(target, { type: 'followed', by, on: message.on })
        }
        break
      }
      case 'bring': {
        // To those named, or everybody else; only owners and editors bring.
        if (from.role === 'viewer') {
          break
        }
        const ids = message.all === true ? null : (message.ids as string[])
        for (const socket of this.sockets) {
          if (
            socket !== from &&
            socket.person !== null &&
            (ids === null || ids.includes(socket.person.id))
          ) {
            this.send(socket, { type: 'brought', by })
          }
        }
        break
      }
      case 'ping':
        this.send(from, { type: 'pong', now: this.now() })
        break
      case 'video':
        this.videoCommand(from, message)
        break
      case 'timer':
        if (message.element !== undefined) {
          this.elementTimerCommand(from, message)
        } else {
          this.timerCommand(from, message)
        }
        break
    }
  }
}

/** The board server of the test that is running. */
export let boardServer = new FakeBoardServer()

/**
 * Puts a fresh fake board server in the place of the browser's WebSocket. It
 * lets everybody in by itself, as Ada, the person signed in by default.
 */
export function installFakeBoardServer() {
  boardServer = new FakeBoardServer()
  boardServer.autoAccept = true
  boardServer.next = { accountId: ADA.id, name: ADA.name }
  vi.stubGlobal('WebSocket', function WebSocket() {
    return boardServer.connect()
  })
}
