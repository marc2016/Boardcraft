/**
 * Keeps an open board in step with the server over one WebSocket.
 *
 * What the person changes is shown at once and sent a moment later, at most 20
 * times a second. During a gesture (an open step of the store) it goes out as a
 * `move`, which the server passes on without storing; what the gesture did is
 * stored when it ends, and every two seconds while it lasts. What is created or
 * deleted during a gesture is stored at once. Every stored change stays in an
 * outbox until the server's echo with its number comes back; after a lost
 * connection the outbox is sent again.
 * While a change of one's own to an element is under way, what others did to
 * that element is not shown: one's own change reaches the server later and
 * wins there. A deletion always counts.
 */

import { currentMessages, translated } from '@/i18n'
import type { Role } from '@/lib/api'

import type { Point } from './geometry'
import type { InboxDuration } from './inbox'
import type { Breakout, BreakoutCommand } from './breakout'
import { COMMENT_REFUSALS, type BoardComment } from './comments'
import {
  CHAT_REFUSALS,
  readMark,
  storeReadMark,
  type ChatMessage,
} from './chat'
import { mergeTexts } from './textMerge'
import {
  isReaction,
  newId,
  type Background,
  type BoardElement,
  type Parked,
  type Reaction,
  type Reactor,
} from './model'
import type {
  BoardStore,
  BoardTimer,
  ChangeListener,
  OwnParking,
  Person,
  SharedView,
} from './store'
import type { ElementTimer } from '@/timer/elementTimer'
import {
  anonymousAreas,
  inAnonymousArea,
  liesInAnonymousArea,
} from './anonymousAreas'
import { isAnonymousDot } from './dots'
import { isAnonymousMood, onAnonymousMeter, type MoodOp } from './mood'
import {
  isAnonymousRanking,
  onAnonymousRanking,
  type RankingOp,
} from './ranking'
import type { WheelOp } from './wheel'
import { isAnonymousPoll, onAnonymousPoll, type PollOp } from './poll'
import type { TodoOp } from './todo'
import type { Playback } from './playback'

/** The part of a WebSocket that is used, so that tests can stand in for it. */
export interface SocketLike {
  send(data: string): void
  close(): void
  onmessage: ((event: { data: string }) => void) | null
  onclose: ((event: { code: number }) => void) | null
}

export interface SyncOptions {
  url: string
  createSocket?: (url: string) => SocketLike
  /**
   * Asked when a connection could not be opened: whether the board is still
   * there for the person. A browser does not say why a WebSocket was refused.
   */
  probe?: () => Promise<'ok' | 'gone' | 'signed-out'>
  /** The board, to remember on this device until when its chat was read. */
  chatBoard?: string
}

interface WireElement {
  id: string
  version: number
  deleted?: boolean
  type?: BoardElement['type']
  z?: number
  data?: BoardElement['data']
}

interface WireLot {
  element: string
  people: Parked[]
}

interface WireInbox {
  element: string
  open: boolean
  url?: string
  closesAt?: number
}

interface WireReaction {
  element: string
  emoji: string
  people: WireReactor[]
}

/** Somebody who gave a reaction as the server sends them: a guest has no account, but an id of its own (#308). */
interface WireReactor {
  accountId: string | null
  guestId?: string
  name: string
  guest?: boolean
}

/** A guest who reacted is known by the same made-up account id as the guest on the board. */
function reactorOf(wire: WireReactor): Reactor {
  return {
    accountId:
      wire.guest === true || wire.accountId === null
        ? `guest:${wire.guestId}`
        : wire.accountId,
    name: wire.name,
  }
}

/** A person as the server sends them: a guest has no account, but an id of its own. */
type WirePerson = Omit<Person, 'accountId'> & {
  accountId: string | null
  guestId?: string
}

/** Guests are told apart by their guest id where people are by their account. */
function personOf(wire: WirePerson): Person {
  const { guestId, ...person } = wire
  return wire.guest === true || wire.accountId === null
    ? { ...person, accountId: `guest:${guestId ?? wire.id}`, guest: true }
    : { ...person, accountId: wire.accountId }
}

type ServerMessage =
  | {
      type: 'init'
      you: WirePerson
      /** The person's voter value for mood meters; missing from a server before them. */
      voter?: string
      role: Role
      board: { name: string; background: Background }
      elements: WireElement[]
      people: WirePerson[]
      /** Missing from a server before reactions. */
      reactions?: WireReaction[]
      /** Missing from a server before comments. */
      comments?: BoardComment[]
      /** Missing from a server before parking lots. */
      parkings?: WireLot[]
      /** The server's time and the board's timer; missing from a server before timers. */
      now?: number
      timer?: BoardTimer | null
      /** How the timer elements run; missing from a server before timer elements. */
      elementTimers?: { element: string; timer: ElementTimer }[]
      /** Where the videos played for everybody are; missing from a server before videos. */
      elementVideos?: { element: string; playback: Playback | null }[]
      /** The open note inboxes; missing from a server before inboxes. */
      inboxes?: WireInbox[]
      /** The board's breakout; missing from a server before breakout rooms. */
      breakout?: Breakout | null
    }
  | {
      type: 'elementVideo'
      element: string
      by?: string
      seq?: number
      now: number
      playback: Playback | null
    }
  | ({ type: 'inbox'; by?: string; seq?: number } & WireInbox)
  | {
      type: 'elementTimer'
      element: string
      by?: string
      seq?: number
      now: number
      timer: ElementTimer | null
    }
  | {
      type: 'timer'
      by?: string
      seq?: number
      now: number
      timer: BoardTimer | null
    }
  | { type: 'reactions'; by: string; seq?: number; reactions: WireReaction[] }
  | {
      type: 'comments'
      by: string
      seq?: number
      elements: string[]
      comments: BoardComment[]
    }
  | { type: 'parking'; by: string; seq?: number; lots: WireLot[] }
  | { type: 'parkings'; parkings: WireLot[] }
  | { type: 'elements'; by: string; seq?: number; elements: WireElement[] }
  | { type: 'move'; by: string; elements: Omit<WireElement, 'version'>[] }
  | ({ type: 'joined' } & WirePerson)
  | { type: 'left'; id: string }
  | { type: 'cursor'; id: string; x: number; y: number; hidden?: undefined }
  | { type: 'cursor'; id: string; hidden: true }
  | {
      type: 'view'
      id: string
      x: number
      y: number
      w: number
      h: number
      zoom?: number
    }
  | { type: 'followed'; by: string; on: boolean }
  | { type: 'live'; by: string; emoji: string }
  | { type: 'highlight'; by: string; ids: string[] }
  | { type: 'brought'; by: string }
  | { type: 'chat'; by: string; seq?: number; messages: ChatMessage[] }
  | { type: 'unchatted'; by: string; seq?: number; id: string }
  | {
      type: 'chat_page'
      seq?: number
      before: string | null
      more: boolean
      messages: ChatMessage[]
    }
  | { type: 'chat_unread'; seq?: number; count: number }
  | { type: 'selection'; id: string; ids: string[] }
  | { type: 'board'; name: string; background: Background }
  | { type: 'role'; role: Role }
  | { type: 'refused'; seq?: number; code: string }
  | {
      type: 'breakout'
      by?: string
      seq?: number
      breakout: Breakout | null
      back?: SharedView
    }
  | { type: 'pong'; now?: number }

interface OutboxEntry {
  seq: number
  message: string
  puts: string[]
  deletes: string[]
  /** The note and emoji of a reaction, as `reactionKey` makes it. */
  reaction?: string
  /** Whether it parks or unparks the person. */
  park?: boolean
}

function reactionKey(element: string, emoji: string): string {
  return `${element} ${emoji}`
}

const SEND_EVERY = 50
/** How often a gesture that goes on is stored in between. */
const CHECKPOINT_EVERY = 2_000
/** How often typing into an entry of a list goes out. */
const SEND_TYPED_EVERY = 300
const PING_EVERY = 25_000
const RETRY_AFTER = [500, 1_000, 2_000, 4_000, 8_000]
/** A message stays well below what the server accepts. */
const MAX_MESSAGE_LENGTH = 150_000
const MAX_BATCH = 200

export type TimerCommand =
  | { action: 'start'; seconds: number }
  | { action: 'pause' | 'resume' | 'add' | 'stop'; run: string }

/** A command for a timer element, naming the run the sender saw, or null for one that was reset. */
export interface ElementTimerCommand {
  element: string
  action: 'start' | 'pause' | 'resume' | 'reset' | 'add'
  run: string | null
}

/** A command for a video played for everybody, with the position the sender's player was at or jumps to. */
export interface VideoCommand {
  element: string
  action: 'play' | 'pause' | 'seek'
  /** In milliseconds. */
  at: number
}

const TIMER_REFUSALS: Record<string, string> = translated(
  (texts) => texts.board.announce.timerRefusals,
)

const BREAKOUT_REFUSALS: Record<string, string> = translated((texts) => ({
  breakout_running: texts.board.breakout.refused.breakout_running,
  breakout_empty: texts.board.breakout.refused.breakout_empty,
}))

/** Closing codes with which the server says why. */
const GONE = 4404
const SIGNED_OUT = 4401
const TOO_MANY_GUESTS = 4429

export function boardSocketUrl(boardId: string): string {
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${scheme}://${window.location.host}/ws/boards/${boardId}`
}

/** The live connection of a guest, through the guest link. */
export function guestSocketUrl(token: string): string {
  const scheme = window.location.protocol === 'https:' ? 'wss' : 'ws'
  return `${scheme}://${window.location.host}/ws/guest/${encodeURIComponent(token)}`
}

/** The mark of changes an assistant made, before the id of the request that asked for them. */
const BY_ASSISTANT = 'assistant:'

/** The request to the in-app assistant that changes by `by` belong to, if any. */
function assistantRequest(by: string | undefined): string | undefined {
  return by?.startsWith(BY_ASSISTANT)
    ? by.slice(BY_ASSISTANT.length)
    : undefined
}

/** The text of an element's data, for the elements that have one. */
function textOf(data: unknown): string | undefined {
  const text = (data as { text?: unknown } | undefined)?.text
  return typeof text === 'string' ? text : undefined
}

function fromWire(wire: WireElement): BoardElement {
  return {
    id: wire.id,
    type: wire.type,
    z: wire.z,
    data: wire.data,
    version: wire.version,
  } as BoardElement
}

export class BoardSync implements ChangeListener {
  private socket: SocketLike | null = null
  /** Whether the server's first answer on this connection has arrived. */
  private ready = false
  private stopped = false
  private attempts = 0
  private seq = 0
  private outbox: OutboxEntry[] = []
  private pending = new Map<string, number>()
  /** The person's own reactions that are on their way: whether given, and how many messages. */
  private pendingReactions = new Map<string, { on: boolean; count: number }>()
  /** The person's latest parking that is on its way, and how many parking messages are. */
  private pendingPark: (OwnParking & { count: number }) | null = null
  /** Text typed into entries of lists and not sent yet, by list and entry. */
  private typed = new Map<
    string,
    | { type: 'todo'; element: string; op: TodoOp }
    | { type: 'ranking'; element: string; op: RankingOp }
  >()
  /**
   * The text of each element with text as the server last had it: what one's
   * own typing started from, so that text somebody else typed meanwhile can be
   * merged into it instead of being overwritten.
   */
  private serverTexts = new Map<string, string>()
  private typedTimer: ReturnType<typeof setTimeout> | undefined
  /** Elements changed here and not sent yet; the value says whether to restore. */
  private dirty = new Map<string, boolean>()
  private sendTimer: ReturnType<typeof setTimeout> | undefined
  /** Whether what is dirty has to be stored at once rather than moved. */
  private urgent = false
  /** When the first move since the last stored change went out. */
  private movingSince: number | null = null
  private checkpointTimer: ReturnType<typeof setTimeout> | undefined
  private retryTimer: ReturnType<typeof setTimeout> | undefined
  private pingTimer: ReturnType<typeof setInterval> | undefined
  private cursorTimer: ReturnType<typeof setTimeout> | undefined
  private cursor: Point | null = null
  private cursorSentAt = 0
  /** Until when the pointer is hidden from the others, as `Date.now()` counts; 0 when it is not. */
  private pointerHiddenUntil = 0
  /** Whether the pointer is in an anonymous area, and hidden from the others for it. */
  private pointerInArea = false
  /** The ids of the selection as last shared, to share it again when that changes. */
  private sharedSelection = ''
  private viewTimer: ReturnType<typeof setTimeout> | undefined
  private view: SharedView | null = null
  private viewSentAt = 0
  private settledListeners = new Set<() => void>()
  /** The numbers of timer commands on their way: their refusal is no reason to reconnect. */
  private timerCommands = new Set<number>()
  /** Breakout commands on their way: their refusal is told, not a reason to reconnect. */
  private breakoutCommands = new Set<number>()
  /** Video commands that were sent and not answered yet. */
  private videoCommands = new Set<number>()
  /** The seqs of inbox commands on their way, to tell their refusal from that of a change. */
  private inboxCommands = new Set<number>()
  /** Comments written or deleted whose answer has not come yet. */
  private commentCommands = new Set<number>()
  private chatCommands = new Set<number>()
  /** When the pings that wait for their pong went out, by this browser's clock. */
  private pingsSent: number[] = []

  private readonly store: BoardStore
  private readonly options: SyncOptions

  constructor(store: BoardStore, options: SyncOptions) {
    this.store = store
    this.options = options
  }

  start() {
    this.stopped = false
    this.attempts = 0
    this.store.listener = this
    this.connect()
  }

  stop() {
    this.stopped = true
    this.flushTyped()
    this.flush()
    clearTimeout(this.sendTimer)
    clearTimeout(this.checkpointTimer)
    clearTimeout(this.typedTimer)
    clearTimeout(this.retryTimer)
    clearTimeout(this.cursorTimer)
    clearTimeout(this.viewTimer)
    clearInterval(this.pingTimer)
    if (this.store.listener === this) {
      this.store.listener = null
    }
    this.socket?.close()
    this.socket = null
  }

  /** Whether everything the person did has reached the server. */
  get settled(): boolean {
    return (
      this.outbox.length === 0 && this.dirty.size === 0 && this.typed.size === 0
    )
  }

  /** Calls back whenever `settled` may have changed; returns the unsubscribe. */
  onSettledChange(listener: () => void): () => void {
    this.settledListeners.add(listener)
    return () => this.settledListeners.delete(listener)
  }

  private reportSettled() {
    for (const listener of [...this.settledListeners]) {
      listener()
    }
  }

  /**
   * Sends a command for the board's timer. It is not kept for later: a pause
   * played after a lost connection would be wrong, so it is dropped with a word.
   */
  /**
   * Sends a command of the breakout (#270). Like a timer command it is not kept
   * for later, and is dropped with a word while not connected.
   */
  breakout(command: BreakoutCommand) {
    if (!this.ready || this.socket === null) {
      this.store.setTimerNotice(
        currentMessages().board.breakout.refused.offline,
      )
      return
    }
    const seq = ++this.seq
    this.breakoutCommands.add(seq)
    this.socket.send(JSON.stringify({ type: 'breakout', seq, ...command }))
  }

  timer(command: TimerCommand) {
    if (!this.ready || this.socket === null) {
      this.store.setTimerNotice(currentMessages().board.announce.timerOffline)
      return
    }
    const seq = ++this.seq
    this.timerCommands.add(seq)
    this.socket.send(JSON.stringify({ type: 'timer', seq, ...command }))
  }

  /**
   * Sends a command for a timer element. Like one for the board's timer it is
   * not kept for later, and is dropped with a word while not connected.
   */
  elementTimer(command: ElementTimerCommand) {
    if (!this.ready || this.socket === null) {
      this.store.setTimerNotice(currentMessages().board.announce.timersOffline)
      return
    }
    const seq = ++this.seq
    this.timerCommands.add(seq)
    this.socket.send(JSON.stringify({ type: 'timer', seq, ...command }))
  }

  /**
   * Sends a command for a video played for everybody. Like a timer command it
   * is not kept for later, and is dropped with a word while not connected.
   */
  video(command: VideoCommand) {
    if (!this.ready || this.socket === null) {
      this.store.setTimerNotice(currentMessages().board.announce.videosOffline)
      return
    }
    const seq = ++this.seq
    this.videoCommands.add(seq)
    this.socket.send(
      JSON.stringify({
        type: 'video',
        seq,
        ...command,
        at: Math.round(command.at),
      }),
    )
  }

  /**
   * Opens a note inbox for guests for so many minutes, or closes it for false.
   * Like a timer command it is not kept for later, and is dropped with a word
   * while not connected.
   */
  inbox(element: string, open: InboxDuration | false) {
    if (!this.ready || this.socket === null) {
      this.store.announce(currentMessages().board.announce.inboxOffline)
      return
    }
    const seq = ++this.seq
    this.inboxCommands.add(seq)
    this.socket.send(JSON.stringify({ type: 'inbox', seq, element, open }))
  }

  /** Writes a comment on an element. @return whether it went out */
  comment(element: string, text: string): boolean {
    return this.sendComment({ type: 'comment', element, id: newId(), text })
  }

  /** Deletes a comment. @return whether it went out */
  uncomment(id: string): boolean {
    return this.sendComment({ type: 'uncomment', id })
  }

  /** Writes a message in the chat. @return whether it went out */
  chat(text: string): boolean {
    return this.sendChat({ type: 'chat', id: newId(), text })
  }

  /** Deletes a message of the chat. @return whether it went out */
  unchat(id: string): boolean {
    return this.sendChat({ type: 'unchat', id })
  }

  /** Loads the messages before the oldest that is loaded. */
  chatMore() {
    const oldest = this.store.chatMessages[0]
    if (
      this.store.chatLoading ||
      !this.store.chatMore ||
      oldest === undefined
    ) {
      return
    }
    this.askChatPage(oldest.id)
  }

  chatOpened() {
    if (!this.store.chatLoaded) {
      this.askChatPage(null)
    }
    this.markChatRead()
  }

  /**
   * After connecting: how many messages came since the chat was last read on this
   * device, and the newest again where they were loaded before.
   */
  private greetChat(now: number | undefined) {
    const board = this.options.chatBoard
    if (board !== undefined) {
      const mark = readMark(board)
      if (mark === null) {
        // A first visit starts with nothing unread.
        storeReadMark(board, now ?? Date.now())
      } else if (!this.store.chatOpen) {
        this.socket?.send(JSON.stringify({ type: 'chat_unread', after: mark }))
      }
    }
    if (this.store.chatLoaded || this.store.chatOpen) {
      this.askChatPage(null)
    }
  }

  private askChatPage(before: string | null) {
    if (!this.ready || this.socket === null) {
      return
    }
    this.store.loadingChat()
    this.socket.send(JSON.stringify({ type: 'chat_more', before }))
  }

  /** While the chat is open, what is loaded counts as read on this device. */
  private markChatRead() {
    const newest = this.store.chatMessages.at(-1)
    if (this.store.chatOpen && newest !== undefined && this.options.chatBoard) {
      storeReadMark(this.options.chatBoard, newest.at)
    }
  }

  private sendChat(command: object): boolean {
    if (!this.ready || this.socket === null) {
      this.store.announce(currentMessages().chat.offline)
      return false
    }
    const seq = ++this.seq
    this.chatCommands.add(seq)
    this.socket.send(JSON.stringify({ ...command, seq }))
    return true
  }

  private sendComment(command: object): boolean {
    if (!this.ready || this.socket === null) {
      this.store.announce(currentMessages().board.announce.commentsOffline)
      return false
    }
    // What waits for its turn goes first, so that a comment never overtakes its element.
    this.flush()
    const seq = ++this.seq
    this.commentCommands.add(seq)
    this.socket.send(JSON.stringify({ ...command, seq }))
    return true
  }

  reacted(element: string, emoji: Reaction, on: boolean) {
    // What waits for its turn goes first, so that a reaction never overtakes its note.
    this.flush()
    const key = reactionKey(element, emoji)
    const known = this.pendingReactions.get(key)
    this.pendingReactions.set(key, { on, count: (known?.count ?? 0) + 1 })
    this.enqueue({ type: 'react', element, emoji, on }, [], [], key)
  }

  parked(element: string, on: boolean) {
    // What waits for its turn goes first, so that parking never overtakes its lot.
    this.flush()
    this.pendingPark = {
      element,
      on,
      count: (this.pendingPark?.count ?? 0) + 1,
    }
    this.enqueue({ type: 'park', element, on }, [], [], undefined, true)
  }

  unparkedAll(element: string) {
    this.flush()
    this.enqueue({ type: 'unpark-all', element }, [], [])
  }

  /** The person's own parking on its way, without the count. */
  private get ownParking(): OwnParking | undefined {
    return this.pendingPark === null
      ? undefined
      : { element: this.pendingPark.element, on: this.pendingPark.on }
  }

  /**
   * One entry of a to-do list changed. What waits for its turn goes first, so
   * that a change of an entry never overtakes the list. The list counts as
   * changed here until the echo comes, so that others' versions wait for it.
   */
  changedTodo(element: string, op: TodoOp) {
    if (op.op === 'text') {
      // Typing goes out a little later, with the text it has by then.
      this.typed.set(`${element} ${op.entry}`, { type: 'todo', element, op })
      this.typedTimer ??= setTimeout(() => this.flushTyped(), SEND_TYPED_EVERY)
      this.reportSettled()
      return
    }
    this.flushTyped()
    this.flush()
    this.enqueue({ type: 'todo', element, op }, [element], [])
    this.reportSettled()
  }

  /**
   * The person set or took back their slider on a mood meter. What waits for
   * its turn goes first, so that the change never overtakes the meter.
   */
  changedMood(element: string, op: MoodOp) {
    this.flush()
    this.enqueue({ type: 'mood', element, op }, [element], [])
    this.reportSettled()
  }

  /**
   * A ranking changed. Typing goes out a little later, as for lists; every
   * other change after what waits for its turn, so that it never overtakes the
   * ranking.
   */
  changedRanking(element: string, op: RankingOp) {
    if (op.op === 'text') {
      this.typed.set(`${element} ${op.entry}`, {
        type: 'ranking',
        element,
        op,
      })
      this.typedTimer ??= setTimeout(() => this.flushTyped(), SEND_TYPED_EVERY)
      this.reportSettled()
      return
    }
    this.flushTyped()
    this.flush()
    this.enqueue({ type: 'ranking', element, op }, [element], [])
    this.reportSettled()
  }

  /** The person voted on a poll or took votes back. What waits for its turn goes first. */
  changedPoll(element: string, op: PollOp) {
    this.flush()
    this.enqueue({ type: 'poll', element, op }, [element], [])
    this.reportSettled()
  }

  /** The person spun a wheel or brought its entries back. What waits for its turn goes first. */
  changedWheel(element: string, op: WheelOp) {
    this.flush()
    this.enqueue({ type: 'wheel', element, op }, [element], [])
    this.reportSettled()
  }

  /** Sends what was typed into entries of lists. Every other change of entries waits behind it. */
  private flushTyped() {
    clearTimeout(this.typedTimer)
    this.typedTimer = undefined
    if (this.typed.size === 0) {
      return
    }
    this.flush()
    for (const typed of this.typed.values()) {
      this.enqueue(typed, [typed.element], [])
    }
    this.typed.clear()
  }

  // ---- What the person does -------------------------------------------------------

  changed(id: string, restore: boolean, created = false) {
    this.dirty.set(id, restore || this.dirty.get(id) === true)
    if (created || restore || this.store.get(id) === undefined) {
      // A move names only stored elements, and cannot delete or restore: store it now.
      this.urgent = true
      clearTimeout(this.sendTimer)
      this.sendTimer = setTimeout(() => this.tick(), 0)
    } else {
      this.sendTimer ??= setTimeout(() => this.tick(), SEND_EVERY)
    }
    this.reportSettled()
  }

  /** Stores what changed, or during a gesture passes it on as a move. */
  private tick() {
    this.sendTimer = undefined
    if (this.urgent || !this.store.stepOpen) {
      this.flush()
      return
    }
    const now = Date.now()
    this.movingSince ??= now
    if (now - this.movingSince >= CHECKPOINT_EVERY) {
      this.flush()
      return
    }
    this.sendMoves()
    // A gesture that holds still is stored all the same.
    this.checkpointTimer ??= setTimeout(
      () => {
        this.checkpointTimer = undefined
        this.flush()
      },
      this.movingSince + CHECKPOINT_EVERY - now,
    )
  }

  /** Passes the dirty elements on to the others without storing them; they stay dirty. */
  private sendMoves() {
    if (!this.ready) {
      return
    }
    let batch: unknown[] = []
    let length = 0
    const sendBatch = () => {
      if (batch.length > 0) {
        this.sendNow({ type: 'move', elements: batch })
        batch = []
        length = 0
      }
    }
    for (const id of this.dirty.keys()) {
      const element = this.store.get(id)
      if (element === undefined) {
        continue
      }
      const wire = { id, type: element.type, z: element.z, data: element.data }
      const size = JSON.stringify(wire).length
      if (length + size > MAX_MESSAGE_LENGTH || batch.length >= MAX_BATCH) {
        sendBatch()
      }
      batch.push(wire)
      length += size
    }
    sendBatch()
  }

  committed() {
    this.flushTyped()
    this.flush()
    // What was moved into an anonymous area, or out of one, is shown selected or no longer.
    if (
      this.sharedIds(this.store.selection).join(' ') !== this.sharedSelection
    ) {
      this.selected(this.store.selection)
    }
  }

  selected(ids: readonly string[]) {
    const shared = this.sharedIds(ids)
    this.sharedSelection = shared.join(' ')
    this.sendNow({ type: 'selection', ids: shared })
  }

  /**
   * The part of a selection the others see. Who selected an anonymous dot would
   * tell who placed it, and so for a slider on an anonymous meter; what lies in an anonymous area is worked on unseen.
   */
  private sharedIds(ids: readonly string[]): string[] {
    const areas = anonymousAreas(this.store.all())
    return ids.filter((id) => {
      const element = this.store.get(id)
      return (
        !isAnonymousDot(element) &&
        !isAnonymousMood(element) &&
        !isAnonymousRanking(element) &&
        !isAnonymousPoll(element) &&
        !liesInAnonymousArea(element, areas, this.store.scene)
      )
    })
  }

  /**
   * Hides the person's pointer from the others until the time `until` (as
   * `Date.now()` counts; `Infinity` until told otherwise): they stop seeing it
   * at once, and see it again with the first move after that time.
   */
  hidePointer(until: number) {
    const hidden = Date.now() < this.pointerHiddenUntil
    this.pointerHiddenUntil = until
    if (!hidden && !this.pointerInArea && Date.now() < until) {
      this.sendHidden()
    }
  }

  /** The others stop seeing the pointer at once. */
  private sendHidden() {
    clearTimeout(this.cursorTimer)
    this.cursorTimer = undefined
    this.cursor = null
    this.sendNow({ type: 'cursor', hidden: true })
  }

  /** Where the person's pointer is on the board. Sent at most 20 times a second. */
  pointerAt(point: Point) {
    // In an anonymous area or over an anonymous mood meter, the others do not see the pointer, until it leaves.
    const elements = this.store.all()
    const inArea =
      inAnonymousArea(point, anonymousAreas(elements)) ||
      onAnonymousMeter(point, elements) ||
      onAnonymousPoll(point, elements) ||
      onAnonymousRanking(point, elements)
    if (inArea !== this.pointerInArea) {
      this.pointerInArea = inArea
      if (inArea && Date.now() >= this.pointerHiddenUntil) {
        this.sendHidden()
      }
    }
    if (inArea || Date.now() < this.pointerHiddenUntil) {
      return
    }
    this.cursor = point
    const wait = this.cursorSentAt + SEND_EVERY - Date.now()
    if (wait <= 0) {
      this.sendCursor()
    } else {
      this.cursorTimer ??= setTimeout(() => this.sendCursor(), wait)
    }
  }

  /** What the person sees. Sent at most 20 times a second, the last one always. */
  viewChanged(view: SharedView) {
    this.view = view
    const wait = this.viewSentAt + SEND_EVERY - Date.now()
    if (wait <= 0) {
      this.sendView()
    } else {
      this.viewTimer ??= setTimeout(() => this.sendView(), wait)
    }
  }

  private sendView() {
    clearTimeout(this.viewTimer)
    this.viewTimer = undefined
    if (this.view !== null) {
      this.viewSentAt = Date.now()
      this.sendNow({ type: 'view', ...this.view })
      this.view = null
    }
  }

  follows(id: string, on: boolean) {
    this.sendNow({ type: 'follow', id, on })
  }

  live(emoji: string) {
    this.sendNow({ type: 'live', emoji })
  }

  highlight(ids: readonly string[]) {
    this.sendNow({ type: 'highlight', ids })
  }

  bring(ids: readonly string[] | null) {
    this.sendNow(
      ids === null ? { type: 'bring', all: true } : { type: 'bring', ids },
    )
  }

  private sendCursor() {
    clearTimeout(this.cursorTimer)
    this.cursorTimer = undefined
    if (this.cursor !== null) {
      this.cursorSentAt = Date.now()
      this.sendNow({ type: 'cursor', x: this.cursor.x, y: this.cursor.y })
      this.cursor = null
    }
  }

  /** Puts what changed since the last time into the outbox and sends it. */
  private flush() {
    clearTimeout(this.sendTimer)
    this.sendTimer = undefined
    clearTimeout(this.checkpointTimer)
    this.checkpointTimer = undefined
    this.urgent = false
    this.movingSince = null
    if (this.dirty.size === 0) {
      return
    }
    const deletes: string[] = []
    let batch: unknown[] = []
    let ids: string[] = []
    let length = 0
    const sendBatch = () => {
      if (batch.length > 0) {
        this.enqueue({ type: 'put', elements: batch }, ids, [])
        batch = []
        ids = []
        length = 0
      }
    }
    for (const [id, restore] of this.dirty) {
      const element = this.store.get(id)
      if (element === undefined) {
        deletes.push(id)
        continue
      }
      const copyOf = this.store.takeCopyOf(id)
      const wire = {
        id,
        type: element.type,
        z: element.z,
        data: element.data,
        ...(restore ? { restore: true } : {}),
        ...(copyOf !== undefined ? { copyOf } : {}),
      }
      const size = JSON.stringify(wire).length
      if (length + size > MAX_MESSAGE_LENGTH || batch.length >= MAX_BATCH) {
        sendBatch()
      }
      batch.push(wire)
      ids.push(id)
      length += size
    }
    this.dirty.clear()
    sendBatch()
    for (let i = 0; i < deletes.length; i += MAX_BATCH) {
      const part = deletes.slice(i, i + MAX_BATCH)
      this.enqueue({ type: 'delete', ids: part }, [], part)
    }
  }

  private enqueue(
    message: object,
    puts: string[],
    deletes: string[],
    reaction?: string,
    park?: boolean,
  ) {
    const seq = ++this.seq
    const entry: OutboxEntry = {
      seq,
      message: JSON.stringify({ ...message, seq }),
      puts,
      deletes,
      reaction,
      park,
    }
    this.outbox.push(entry)
    for (const id of [...puts, ...deletes]) {
      this.pending.set(id, (this.pending.get(id) ?? 0) + 1)
    }
    if (this.ready) {
      this.socket?.send(entry.message)
    }
  }

  /** Called after the entry has left the outbox. */
  private settle(entry: OutboxEntry) {
    if (entry.park === true && this.pendingPark !== null) {
      this.pendingPark =
        this.pendingPark.count > 1
          ? { ...this.pendingPark, count: this.pendingPark.count - 1 }
          : null
    }
    if (entry.reaction !== undefined) {
      const known = this.pendingReactions.get(entry.reaction)
      if (known !== undefined && known.count > 1) {
        this.pendingReactions.set(entry.reaction, {
          ...known,
          count: known.count - 1,
        })
      } else {
        this.pendingReactions.delete(entry.reaction)
      }
    }
    for (const id of [...entry.puts, ...entry.deletes]) {
      const left = (this.pending.get(id) ?? 1) - 1
      if (left <= 0) {
        this.pending.delete(id)
      } else {
        this.pending.set(id, left)
      }
    }
    this.reportSettled()
  }

  private ping() {
    if (this.ready) {
      this.pingsSent.push(this.store.clock.local())
      this.sendNow({ type: 'ping' })
    }
  }

  private sendNow(message: object) {
    if (this.ready) {
      this.socket?.send(JSON.stringify(message))
    }
  }

  private isMine(id: string): boolean {
    return (
      this.pending.has(id) ||
      this.dirty.has(id) ||
      [...this.typed.values()].some((typed) => typed.element === id)
    )
  }

  // ---- The connection -------------------------------------------------------------

  private connect() {
    if (this.stopped) {
      return
    }
    const create =
      this.options.createSocket ??
      ((url: string) => new WebSocket(url) as unknown as SocketLike)
    const socket = create(this.options.url)
    this.socket = socket
    socket.onmessage = (event) => {
      if (this.socket === socket) {
        this.receive(JSON.parse(event.data) as ServerMessage)
      }
    }
    socket.onclose = (event) => {
      if (this.socket === socket) {
        this.closed(event.code)
      }
    }
  }

  private closed(code: number) {
    const wasReady = this.ready
    this.ready = false
    this.timerCommands.clear()
    this.breakoutCommands.clear()
    this.inboxCommands.clear()
    this.commentCommands.clear()
    this.chatCommands.clear()
    this.pingsSent = []
    this.socket = null
    clearInterval(this.pingTimer)
    if (this.stopped) {
      return
    }
    if (code === GONE || code === SIGNED_OUT) {
      this.store.setStatus(code === GONE ? 'gone' : 'signed-out')
      return
    }
    if (code === TOO_MANY_GUESTS) {
      this.store.setStatus('full')
      return
    }
    if (this.store.loaded) {
      this.store.setStatus('reconnecting')
    }
    const retry = () => {
      const wait = RETRY_AFTER[Math.min(this.attempts, RETRY_AFTER.length - 1)]
      this.attempts++
      this.retryTimer = setTimeout(() => this.connect(), wait)
    }
    if (wasReady || this.options.probe === undefined) {
      retry()
      return
    }
    // The connection was not opened at all. Maybe the board is not there any more.
    void this.options.probe().then((answer) => {
      if (this.stopped) {
        return
      }
      if (answer === 'ok') {
        retry()
      } else {
        this.store.setStatus(answer)
      }
    })
  }

  private receive(message: ServerMessage) {
    const store = this.store
    switch (message.type) {
      case 'init': {
        const keep = new Set<string>()
        const deletedHere = new Set<string>()
        for (const id of [
          ...this.pending.keys(),
          ...this.dirty.keys(),
          ...[...this.typed.values()].map((typed) => typed.element),
        ]) {
          ;(store.get(id) !== undefined ? keep : deletedHere).add(id)
        }
        for (const element of store.everything()) {
          if (store.isInStep(element.id)) {
            keep.add(element.id)
          }
        }
        store.setRole(message.role)
        store.setVoter(message.voter ?? null)
        store.setBoard(message.board.name, message.board.background)
        store.setPeople(
          personOf(message.you),
          message.people.map((person) => personOf(person)),
        )
        // Text typed here while the line was down is merged with what others typed meanwhile.
        const merged = new Map<string, string>()
        for (const wire of message.elements) {
          const text = textOf(wire.data)
          const local = textOf(store.get(wire.id)?.data)
          const base = this.serverTexts.get(wire.id)
          if (
            keep.has(wire.id) &&
            text !== undefined &&
            local !== undefined &&
            base !== undefined &&
            text !== base
          ) {
            merged.set(wire.id, mergeTexts(base, local, text))
          }
        }
        this.serverTexts = new Map(
          message.elements.flatMap((wire) => {
            const text = textOf(wire.data)
            return text === undefined ? [] : [[wire.id, text] as const]
          }),
        )
        store.reset(message.elements.map(fromWire), keep, deletedHere)
        for (const [id, text] of merged) {
          store.mergeText(id, text)
          this.changed(id, false)
        }
        store.resetComments(message.comments ?? [])
        store.resetReactions(
          (message.reactions ?? []).flatMap((reaction) =>
            isReaction(reaction.emoji)
              ? [
                  {
                    element: reaction.element,
                    emoji: reaction.emoji,
                    people: reaction.people.map(reactorOf),
                  },
                ]
              : [],
          ),
        )
        // One's own reactions on their way are sent again below and count as given.
        for (const [key, { on }] of this.pendingReactions) {
          const [element, emoji] = key.split(' ')
          if (isReaction(emoji)) {
            store.applyReactions(
              element,
              emoji,
              store.reactionsOf(element).find((chip) => chip.emoji === emoji)
                ?.people ?? [],
              on,
            )
          }
        }
        store.resetParkings(message.parkings ?? [], this.ownParking)
        if (message.now !== undefined) {
          store.clock.heard(message.now)
        }
        if (message.timer !== undefined) {
          store.setTimer(message.timer)
        }
        store.setBreakout(message.breakout ?? null)
        store.setElementTimers(message.elementTimers ?? [])
        store.setElementVideos(message.elementVideos ?? [])
        store.setInboxes(
          (message.inboxes ?? []).flatMap((inbox) =>
            inbox.open &&
            inbox.url !== undefined &&
            inbox.closesAt !== undefined
              ? [
                  {
                    element: inbox.element,
                    url: inbox.url,
                    closesAt: inbox.closesAt,
                  },
                ]
              : [],
          ),
        )
        store.setStatus('connected')
        this.ready = true
        this.attempts = 0
        this.greetChat(message.now)
        for (const entry of [...this.outbox]) {
          this.socket?.send(entry.message)
        }
        this.flush()
        this.selected(store.selection)
        clearInterval(this.pingTimer)
        this.pingsSent = []
        // A first ping at once measures the server's clock more closely than the greeting.
        this.ping()
        this.pingTimer = setInterval(() => this.ping(), PING_EVERY)
        break
      }
      case 'elements': {
        const own = message.by === store.me?.id
        if (own && message.seq !== undefined) {
          while (this.outbox.length > 0 && this.outbox[0].seq <= message.seq) {
            this.settle(this.outbox.shift()!)
          }
        }
        store.receive(() => {
          for (const element of message.elements) {
            const mine = this.isMine(element.id)
            const text = element.deleted ? undefined : textOf(element.data)
            const base = this.serverTexts.get(element.id)
            if (text !== undefined) {
              this.serverTexts.set(element.id, text)
            }
            // Somebody else typed into a text that is being typed here too: both are kept.
            if (
              mine &&
              !own &&
              text !== undefined &&
              base !== undefined &&
              text !== base
            ) {
              const local = textOf(store.get(element.id)?.data)
              store.applyRemote(fromWire(element), mine)
              if (local !== undefined) {
                const merged = mergeTexts(base, local, text)
                if (merged !== local) {
                  store.mergeText(element.id, merged)
                }
                this.changed(element.id, false)
              }
              continue
            }
            if (!element.deleted) {
              // The server's answer to one's own change of a list is how the list is,
              // with what others did meanwhile: taken even when its version is known.
              store.applyRemote(
                fromWire(element),
                mine,
                own &&
                  !mine &&
                  (element.type === 'todo' || element.type === 'ranking'),
              )
            } else if (!(own && mine)) {
              // One's own deletion that was taken back since does not count any more.
              store.applyRemoteDeletion(element.id)
            }
          }
        }, assistantRequest(message.by))
        break
      }
      case 'move':
        store.receive(() => {
          for (const element of message.elements) {
            store.applyMove(
              message.by,
              fromWire({ ...element, version: 0 }),
              this.isMine(element.id),
            )
          }
        })
        break
      case 'comments':
        if (message.seq !== undefined && message.by === store.me?.id) {
          this.commentCommands.delete(message.seq)
        }
        store.applyComments(message.elements, message.comments)
        break
      case 'reactions': {
        if (message.by === store.me?.id && message.seq !== undefined) {
          while (this.outbox.length > 0 && this.outbox[0].seq <= message.seq) {
            this.settle(this.outbox.shift()!)
          }
        }
        for (const reaction of message.reactions) {
          if (isReaction(reaction.emoji)) {
            store.applyReactions(
              reaction.element,
              reaction.emoji,
              reaction.people.map(reactorOf),
              this.pendingReactions.get(
                reactionKey(reaction.element, reaction.emoji),
              )?.on,
            )
          }
        }
        break
      }
      case 'parking': {
        if (message.by === store.me?.id && message.seq !== undefined) {
          while (this.outbox.length > 0 && this.outbox[0].seq <= message.seq) {
            this.settle(this.outbox.shift()!)
          }
        }
        for (const lot of message.lots) {
          store.applyParking(lot.element, lot.people, this.ownParking)
        }
        break
      }
      case 'parkings':
        store.resetParkings(message.parkings, this.ownParking)
        break
      case 'inbox':
        if (message.seq !== undefined) {
          this.inboxCommands.delete(message.seq)
        }
        store.setInbox(
          message.element,
          message.open &&
            message.url !== undefined &&
            message.closesAt !== undefined
            ? { url: message.url, closesAt: message.closesAt }
            : null,
        )
        break
      case 'refused': {
        if (
          message.seq !== undefined &&
          this.breakoutCommands.delete(message.seq)
        ) {
          store.setTimerNotice(
            BREAKOUT_REFUSALS[message.code] ??
              currentMessages().board.breakout.refused.failed,
          )
          break
        }
        if (
          message.seq !== undefined &&
          this.timerCommands.delete(message.seq)
        ) {
          // Not a change of the board: what is current comes with the next message.
          store.setTimerNotice(
            TIMER_REFUSALS[message.code] ??
              currentMessages().board.announce.timerFailed,
          )
          break
        }
        if (
          message.seq !== undefined &&
          this.videoCommands.delete(message.seq)
        ) {
          // Not a change of the board either: the video stays as the server last said.
          store.setTimerNotice(currentMessages().board.announce.videoFailed)
          break
        }
        if (
          message.seq !== undefined &&
          this.chatCommands.delete(message.seq)
        ) {
          store.announce(
            CHAT_REFUSALS[message.code] ?? currentMessages().chat.failed,
          )
          break
        }
        if (
          message.seq !== undefined &&
          this.commentCommands.delete(message.seq)
        ) {
          store.announce(
            COMMENT_REFUSALS[message.code] ??
              currentMessages().board.announce.commentFailed,
          )
          break
        }
        if (
          message.seq !== undefined &&
          this.inboxCommands.delete(message.seq)
        ) {
          store.announce(currentMessages().board.announce.inboxFailed)
          break
        }
        // The server did not take a change. Forget it and take the board as the server has it.
        const index = this.outbox.findIndex(
          (entry) => entry.seq === message.seq,
        )
        if (index >= 0) {
          this.settle(this.outbox.splice(index, 1)[0])
        }
        const socket = this.socket
        this.closed(1000)
        socket?.close()
        break
      }
      case 'joined':
        store.personJoined(
          personOf({
            id: message.id,
            accountId: message.accountId,
            guestId: message.guestId,
            guest: message.guest,
            name: message.name,
            picture: message.picture ?? null,
            color: message.color,
          }),
        )
        break
      case 'left':
        store.personLeft(message.id)
        break
      case 'cursor':
        // A pointer in an anonymous area or over an anonymous meter is not shown, also when an older app still sends it.
        if (
          message.hidden === true ||
          inAnonymousArea(message, anonymousAreas(store.all())) ||
          onAnonymousMeter(message, store.all()) ||
          onAnonymousPoll(message, store.all()) ||
          onAnonymousRanking(message, store.all())
        ) {
          store.cursorHidden(message.id)
          break
        }
        store.cursorMoved(
          message.id,
          { x: message.x, y: message.y },
          Date.now(),
        )
        break
      case 'selection':
        store.remoteSelected(message.id, message.ids)
        break
      case 'view':
        store.viewOf(message.id, {
          x: message.x,
          y: message.y,
          w: message.w,
          h: message.h,
          ...(typeof message.zoom === 'number' ? { zoom: message.zoom } : {}),
        })
        break
      case 'followed':
        store.followedBy(message.by, message.on)
        break
      case 'live':
        store.liveArrived(message.by, message.emoji)
        break
      case 'highlight':
        store.highlightArrived(message.by, message.ids)
        break
      case 'brought':
        store.broughtBy(message.by)
        break
      case 'chat':
        if (message.seq !== undefined && message.by === store.me?.id) {
          this.chatCommands.delete(message.seq)
        }
        store.applyChat(message.messages)
        this.markChatRead()
        break
      case 'unchatted':
        if (message.seq !== undefined && message.by === store.me?.id) {
          this.chatCommands.delete(message.seq)
        }
        store.removeChat(message.id)
        break
      case 'chat_page':
        store.applyChatPage(message.before, message.messages, message.more)
        this.markChatRead()
        break
      case 'chat_unread':
        store.setChatUnread(message.count)
        break
      case 'board':
        store.setBoard(message.name, message.background)
        break
      case 'role':
        store.setRole(message.role)
        break
      case 'pong': {
        const sentAt = this.pingsSent.shift()
        if (message.now !== undefined) {
          store.clock.heard(message.now, sentAt)
        }
        break
      }
      case 'breakout': {
        const mine = message.by !== undefined && message.by === store.me?.id
        if (message.seq !== undefined && mine) {
          this.breakoutCommands.delete(message.seq)
        }
        store.setBreakout(message.breakout, { back: message.back, byMe: mine })
        break
      }
      case 'timer':
        if (message.seq !== undefined && message.by === store.me?.id) {
          this.timerCommands.delete(message.seq)
        }
        store.setTimer(message.timer)
        break
      case 'elementTimer':
        if (message.seq !== undefined && message.by === store.me?.id) {
          this.timerCommands.delete(message.seq)
        }
        store.setElementTimer(message.element, message.timer)
        break
      case 'elementVideo':
        if (message.seq !== undefined && message.by === store.me?.id) {
          this.videoCommands.delete(message.seq)
        }
        store.setElementVideo(message.element, message.playback)
        break
    }
  }
}
