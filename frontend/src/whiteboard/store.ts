/**
 * Everything one open board knows in the browser: its elements, what is
 * selected, the view, the chosen tool, who else is there, and the person's own
 * history for undo and redo. Plain TypeScript; React reads it through
 * `subscribe` and `revision`.
 *
 * Changes to elements are made inside a step: `begin()`, then `set` and
 * `remove`, then `commit()`. A step is what one gesture or action does and what
 * one undo takes back. While a step is open, what others do to the same
 * elements does not disturb it; see design.md of realtime-whiteboard.
 */

import { currentMessages } from '@/i18n'
import type { AssistantAvailability, Role } from '@/lib/api'

import type { Countdown } from '@/timer/countdown'
import { endSound, readTimerSound, storeTimerSound } from '@/timer/endSound'
import { ServerClock } from '@/timer/serverClock'
import type { ElementTimer } from '@/timer/elementTimer'

import { readMinimap, storeMinimap } from './minimap'
import { notesOf, tablesTouched, tableWrites } from './tableLayout'
import {
  notesOnTimeline,
  timelinesTouched,
  timelineWrites,
} from './timelineLayout'
import { detachedFrom, type Box, type Point, type Scene } from './geometry'
import type { OpenInbox } from './inbox'
import type { BoardComment } from './comments'
import type { SuggestedKind } from './assistant'
import { isMine, mergeMessages, type ChatMessage } from './chat'
import {
  freeLane,
  isLiveEmoji,
  LIVE_MOST,
  type LiveEmoji,
  type LiveReaction,
} from './liveReactions'
import {
  GLIDE_DURATION,
  HIGHLIGHT_MOST,
  glideStep,
  type Glow,
  type HighlightNotice,
} from './highlights'
import { moveFor, personKey, roomOf, type Breakout } from './breakout'

/** That someone brought this person to their view, and where the person was before. */
export interface BringNotice {
  /** Unique while the board is open; a newer notice has a greater key. */
  key: number
  /** The connection of the one who brought this person. */
  by: string
  name: string
  color: number
  back: View
}
import {
  DEFAULT_NOTE_SIZE,
  inOrder,
  isQuickReaction,
  MAX_REACTIONS,
  REACTIONS,
  type Background,
  type BoardElement,
  type NoteColor,
  type Parked,
  type Reaction,
  type Reactor,
  type ShapeColor,
  type ShapeKind,
  type MoodVote,
  type PollVote,
  isLocked,
  onlyTheLock,
} from './model'
import { readLineStyle, storeLineStyle, type LineStyle } from './lineStyle'
import { forestOf, hiddenIds, type Forest } from './mindmap'
import {
  readIconChoice,
  storeIconChoice,
  withRecent,
  type IconChoice,
} from './iconChoice'
import {
  readEmojiChoice,
  storeEmojiChoice,
  withRecentEmoji,
  type EmojiChoice,
  type PickerTab,
  type SkinTone,
} from './emojiChoice'
import { readNoteStyle, storeNoteStyle, type Size } from './noteStyle'
import { readPenStyle, storePenStyle, type PenStyle } from './penStyle'
import { readStylus, storeStylus, type StylusSetting } from './stylus'
import type { Playback } from './playback'
import { inverseOf, withTodoOp, type TodoOp } from './todo'
import { canSpin, type WheelOp } from './wheel'
import { moodKey, withMoodOp, type MoodOp } from './mood'
import { withPollOp, type PollOp } from './poll'
import {
  inverseOf as rankingInverse,
  sorts as sortsRanking,
  withRankingOp,
  type RankingOp,
} from './ranking'
import {
  readSnapping,
  SNAP_ELEMENTS_KEY,
  SNAP_GRID_KEY,
  storeSnapping,
} from './snapping'

export type Tool =
  | 'select'
  | 'hand'
  | 'note'
  | 'pad'
  | 'wheel'
  | 'dotpool'
  | 'mood'
  | 'ranking'
  | 'poll'
  | 'table'
  | 'timeline'
  | 'matrix'
  | 'shape'
  | 'text'
  | 'pen'
  | 'eraser'
  | 'arrow'
  | 'icon'
  | 'timer'
  | 'mindmap'
  | 'parking'
  | 'todo'
  | 'inbox'
  | 'anonymous'

export interface View {
  /** Where the board's origin lies on the screen, in pixels. */
  x: number
  y: number
  zoom: number
}

export const MIN_ZOOM = 0.1
export const MAX_ZOOM = 4
const HISTORY_LIMIT = 100

/** Where the view is to glide because of the breakout. */
export interface BreakoutGlide {
  key: number
  to: { kind: 'room'; room: string } | { kind: 'view'; view: SharedView }
}

export interface Person {
  /** The connection, one per open tab. */
  id: string
  accountId: string
  name: string
  /** The address of their profile picture, or null without one. */
  picture?: string | null
  /** An index into the colours of people. */
  color: number
  /** Somebody on the board through a guest link, without an account; their `accountId` is made up. */
  guest?: boolean
}

export interface Cursor extends Point {
  /** When it moved last, in milliseconds. */
  at: number
}

export type Status =
  /** A guest was turned away: the board has as many guests as it takes. */
  | 'full'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  /** The board is not there for this person any more. */
  | 'gone'
  | 'signed-out'

/** The countdown of the whole board, and who started it. */
export interface BoardTimer extends Countdown {
  startedBy: { accountId: string | null; name: string }
}

/** What makes the end of a countdown heard. */
export interface Sound {
  play(): boolean
}

/** What a step did to one element. Null stands for "not there". */
export interface ElementChange {
  id: string
  before: BoardElement | null
  after: BoardElement | null
}
type Change = ElementChange

/**
 * Where a change to elements came from: the person's own gesture or action,
 * their undo or redo, somebody else, or the state of the board after connecting.
 */
export type ChangeCause = 'gesture' | 'history' | 'remote' | 'load'

export type ElementsListener = (
  changes: readonly ElementChange[],
  cause: ChangeCause,
) => void

/** A reaction of the person given (`on`) or taken back: one step of its own in the history. */
interface ReactionStep {
  reaction: { element: string; emoji: Reaction; on: boolean }
}

/** A change of one entry of a to-do list, with the change that takes it back. */
interface TodoStep {
  todo: { element: string; op: TodoOp; inverse: TodoOp }
}

/** A change of the shared list of a ranking, with the change that takes it back. */
interface RankingStep {
  ranking: { element: string; op: RankingOp; inverse: RankingOp }
}

/** One entry of the history: what a step did to elements, one reaction, or a change of one entry of a list or ranking. */
type HistoryEntry = Change[] | ReactionStep | TodoStep | RankingStep

function isRankingStep(entry: HistoryEntry): entry is RankingStep {
  return !Array.isArray(entry) && 'ranking' in entry
}

function isReactionStep(entry: HistoryEntry): entry is ReactionStep {
  return !Array.isArray(entry) && 'reaction' in entry
}

function isTodoStep(entry: HistoryEntry): entry is TodoStep {
  return !Array.isArray(entry) && 'todo' in entry
}

/** The reactions with one emoji on a note, as the board shows them. */
export interface ReactionChip {
  emoji: Reaction
  people: readonly Reactor[]
  /** Whether the person is one of them. */
  mine: boolean
}

/** The person's own parking that is on its way to the server, which wins over what the server says. */
export interface OwnParking {
  element: string
  on: boolean
}

/** How many of the people on the board are parked in a lot. */
export interface LotCount {
  done: number
  total: number
}

/** Told about every local change to an element, so that it can be sent. */
export interface ChangeListener {
  /** The person gave a reaction or took it back. */
  reacted?(element: string, emoji: Reaction, on: boolean): void
  /** The person parked their cursor in a lot (`on`) or took it out. */
  parked?(element: string, on: boolean): void
  /** The person took everybody out of a lot. */
  unparkedAll?(element: string): void
  /** The person spun a wheel of fortune, or brought its entries back. */
  changedWheel?(element: string, op: WheelOp): void
  /** The person changed one entry of a to-do list. */
  changedTodo?(element: string, op: TodoOp): void
  /** The person set or took back their slider on a mood meter, or took all back. */
  changedMood?(element: string, op: MoodOp): void
  /** The person changed a ranking: an entry, their own order, or all own orders. */
  changedRanking?(element: string, op: RankingOp): void
  /** The person voted on a poll, took their vote back, or took all votes back. */
  changedPoll?(element: string, op: PollOp): void
  /**
   * The person changed an element. `created` says that it was not there
   * before this change, so that it can be stored before it is moved.
   */
  changed(id: string, restore: boolean, created?: boolean): void
  /** A step is complete: what is waiting should go out now. */
  committed(): void
  selected(ids: readonly string[]): void
  /** The part of the board the person sees changed. */
  viewChanged?(view: SharedView): void
  /** The person started or stopped following someone's view. */
  follows?(id: string, on: boolean): void
  /** The person sent a live reaction to everybody on the board. */
  live?(emoji: LiveEmoji): void
  /** The person pointed everybody on the board to these elements. */
  highlight?(ids: readonly string[]): void
  /** The person brings the connections `ids`, or everybody else with null, to their view. */
  bring?(ids: readonly string[] | null): void
  /** The person opened the chat. */
  chatOpened?(): void
}

/**
 * The part of the board a person sees: its middle and its size, in board units,
 * and the zoom they see it at (left out by older versions of the app).
 */
export interface SharedView {
  x: number
  y: number
  w: number
  h: number
  zoom?: number
}

const NO_COMMENTS: readonly BoardComment[] = []

export class BoardStore {
  private elements = new Map<string, BoardElement>()
  private ordered: BoardElement[] | null = null
  /** Every element in order, the hidden ones too; `ordered` leaves those out. */
  private everyOrdered: BoardElement[] | null = null
  private forestCache: Forest | null = null
  private hiddenCache: ReadonlySet<string> = new Set()
  private listeners = new Set<() => void>()
  private elementsListeners = new Set<ElementsListener>()
  /**
   * Elements shown as others move them during a gesture, by person: how each
   * was stored before, to go back to if that person leaves before storing it.
   */
  private moved = new Map<string, Map<string, BoardElement>>()
  /** Remote changes that arrived together, reported as one once they are all in. */
  private received: ElementChange[] | null = null
  private undoStack: HistoryEntry[] = []
  private redoStack: HistoryEntry[] = []
  /** Per element, its comments in the order they were written. Elements without any are missing. */
  private comments = new Map<string, readonly BoardComment[]>()
  /** The element whose comments are shown, if any. */
  commentsOf: string | null = null
  /** Whether the chat panel is open. */
  chatOpen = false
  /** Whether the panel of the AI assistant is open. */
  assistantOpen = false
  /** A request to tap that waits for the panel to send it. */
  assistantAsk: SuggestedKind | null = null
  /** Whether the panel of the assistant closed itself to show elements of an answer, which waits behind the board. */
  assistantWaiting = false
  /** What the server says about the assistant on this board; null until it is known, and for guests. */
  assistant: AssistantAvailability | null = null
  /** Per request to the assistant that is being followed: how each element it changed was before. */
  private assistantSteps = new Map<string, Map<string, BoardElement | null>>()
  /** The messages of the chat that are loaded, oldest first. */
  chatMessages: readonly ChatMessage[] = []
  /** Whether the newest messages were loaded since connecting. */
  chatLoaded = false
  /** Whether older messages than the loaded ones are there. */
  chatMore = false
  /** Whether a page of messages is on its way. */
  chatLoading = false
  /** Messages of others since the chat was last open on this device. */
  chatUnread = 0
  /** Per note and emoji, the people who gave it, the first first. */
  private reactions = new Map<string, Map<Reaction, readonly Reactor[]>>()
  /** Per parking lot, the people parked in it, the first first. Lots without anybody are missing. */
  private parkings = new Map<string, readonly Parked[]>()
  /** New notes that were duplicated from another, until they are sent. */
  private copies = new Map<string, string>()
  /** The open step: the state of every touched element before the step. */
  private step: Map<string, BoardElement | null> | null = null
  /** Elements that were deleted by somebody else while the step was open. */
  private goneInStep = new Set<string>()

  /** Counts every change; React re-reads the store when it differs. */
  revision = 0
  selection: readonly string[] = []
  view: View = { x: 0, y: 0, zoom: 1 }
  tool: Tool = 'select'
  /** The colour of the next sticky note, as the person chose it last on this device. */
  noteColor: NoteColor = readNoteStyle().color
  /** The size the person last gave a single note on this device, or null to follow the instance. */
  noteSize: Size | null = readNoteStyle().size ?? null
  /** The side of a new sticky note as the instance sets it, sent with the board. */
  instanceNoteSize: number = DEFAULT_NOTE_SIZE
  shapeKind: ShapeKind = 'rectangle'
  /** The heads, style, width and form of the next line, as the person chose them last on this device. */
  lineStyle: LineStyle = readLineStyle()
  /** The colour and width of the next stroke, as the person chose them last on this device. */
  penStyle: PenStyle = readPenStyle()
  /** Whether a stylus was used on this device, and whether then only it draws. */
  stylus: StylusSetting = readStylus()
  /** The icon the next click places, chosen in the picker; null before a choice. */
  iconName: string | null = null
  /** The colour of the next icon and the icons used last, as the device remembers them. */
  iconChoice: IconChoice = readIconChoice()
  /**
   * The emoji the next click places, chosen in the picker, with its tone and
   * the emoji without tone for "Recent"; null before a choice.
   */
  emojiChosen: { emoji: string; base: string } | null = null
  /** What the picker shows next to the icons: its tab, the skin tone and the emoji used last. */
  emojiChoice: EmojiChoice = readEmojiChoice()
  /**
   * The search the picker opens with when `:` was typed on the board; while it
   * is set, choosing an emoji places it at once. Null otherwise.
   */
  glyphSearch: { query: string; id: number } | null = null
  private glyphSearches = 0
  /** Where the pointer was last on the board, in board units; null before it was there. */
  lastPointer: Point | null = null
  /** Whether what is dragged snaps to the grid and to other elements, as the person chose on this device. */
  snapToGrid = readSnapping(SNAP_GRID_KEY)
  /** Whether the minimap is shown, as chosen on this device. */
  minimap = readMinimap()
  snapToElements = readSnapping(SNAP_ELEMENTS_KEY)
  /** The element whose text is being typed. */
  editing: string | null = null
  /** While the name of a column or a row of a table is typed: which one. The table is `editing`. */
  editingPart: { kind: 'column' | 'row' | 'matrix'; id: string } | null = null
  /** Where typing starts in the to-do list that is opened: an entry's id, or `title`. Null for the last entry. */
  todoFocus: string | null = null
  /** Elements made together with a new text, which go when it is left empty. */
  private companions: readonly string[] = []
  busy = false
  /** Where the menu of the selection is open, in pixels of the window, or null while it is closed. */
  menuAt: Point | null = null
  /** Which menu is open there: the one of the selection, or the one of the empty board. */
  menuKind: 'selection' | 'board' = 'selection'
  /** Whether a tap adds an element to the selection or takes it out, as Shift does: for fingers without a keyboard. */
  multiSelect = false
  /** The element the keys have reached on the board, one at a time with Tab, or null. */
  keyboardFocus: string | null = null
  /** The last thing to be said to people who use a screen reader, and how often something was said. */
  announcement = ''
  announcements = 0
  /** Counts the person's own changes; the preview picture is made anew after them. */
  changes = 0
  role: Role = 'viewer'
  name = ''
  background: Background = 'grid'
  status: Status = 'connecting'
  me: Person | null = null
  /** The person's voter value from the server, from which the keys of their own sliders on mood meters follow. */
  voter: string | null = null
  private moodKeys = new Map<string, string>()
  /** Whether the person looks at their own order or the result, by ranking with own orders. */
  private rankingViews = new Map<string, 'mine' | 'result'>()
  /** The order shown while an entry of a ranking is dragged, before it is let go. */
  rankingPreview: { id: string; entry: string; order: string[] } | null = null

  /** Whether this person is on the board through a guest link, without an account. */
  get isGuest(): boolean {
    return this.me?.guest === true
  }
  people: readonly Person[] = []
  cursors: ReadonlyMap<string, Cursor> = new Map()
  /** What the others see, by connection, as far as they told. */
  views: ReadonlyMap<string, SharedView> = new Map()
  /** The connection whose view this person follows, or null. */
  following: string | null = null
  /** The connections that follow this person's view. */
  followers: ReadonlySet<string> = new Set()
  /** The live reactions shown now, the oldest first. */
  liveReactions: readonly LiveReaction[] = []
  private liveKey = 0
  /** The elements glowing now, the oldest first. */
  glows: readonly Glow[] = []
  /** The newest highlight of someone else that was not answered yet, or null. */
  highlightNotice: HighlightNotice | null = null
  private highlightKey = 0
  /** The notice that someone brought this person to their view, until it is answered, or null. */
  bringNotice: BringNotice | null = null
  private glideFrame: number | null = null
  private gliding = false
  remoteSelections: ReadonlyMap<string, readonly string[]> = new Map()
  /** Whether the first answer of the server has arrived. */
  loaded = false
  /** A board that is only looked at, as in the time machine: nobody selects anything on it. */
  frozen = false
  /** The board's countdown, as the server sent it last, or null. */
  timer: BoardTimer | null = null
  /** The board's breakout (#270), as the server last said, or null. */
  breakout: Breakout | null = null
  /**
   * Where the person's view is to glide because of the breakout: into their
   * room, or back to the facilitator. The breakout bar does it, as it knows the
   * screen; a newer one has a greater key.
   */
  breakoutGlide: BreakoutGlide | null = null
  private breakoutKey = 0
  /** The server's clock, which every countdown is counted against. */
  readonly clock = new ServerClock()
  /** Whether the end of a countdown is heard here, as the person chose on this device. */
  timerSound = readTimerSound()
  /** Something to tell about the timer, such as a start that was refused, or null. */
  timerNotice: string | null = null
  sound: Sound = endSound
  /** The run of the timer that was seen running here: only its end is heard. */
  private timerSeenRunning: string | null = null
  /** The run whose end was signalled here. */
  private timerEndSignalled: string | null = null
  /** The timer whose settings are open in the bar at the selection, or null. */
  timerSettingsFor: string | null = null
  /** The link card whose address is being changed in a dialog, or null. */
  linkEditingFor: string | null = null
  /** How the timer elements run, by element, as the server sent it last. A timer that was reset has none. */
  elementTimers: ReadonlyMap<string, ElementTimer> = new Map()
  /** Where the videos played for everybody are, by element, as the server sent it last. */
  elementVideos: ReadonlyMap<string, Playback> = new Map()
  /** The videos this person plays alone, in this browser only. */
  playingAlone: ReadonlySet<string> = new Set()
  /** Whether videos may be added and played on this instance. */
  videosEnabled = true
  /** The note inboxes that are open for guests, by element, as the server sent it last. */
  inboxes: ReadonlyMap<string, OpenInbox> = new Map()
  /** The runs of timer elements that were seen running here: only their end is heard. */
  private elementRunsSeen = new Set<string>()
  /** The runs of timer elements whose end was signalled here. */
  private elementEndsSignalled = new Set<string>()

  listener: ChangeListener | null = null

  // ---- Reading --------------------------------------------------------------------

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getRevision = () => this.revision

  /**
   * Told what happened to which elements and why, for what only draws them,
   * such as motion. Changes made together are reported together.
   */
  onChange = (listener: ElementsListener) => {
    this.elementsListeners.add(listener)
    return () => {
      this.elementsListeners.delete(listener)
    }
  }

  private report(changes: readonly ElementChange[], cause: ChangeCause) {
    if (cause === 'remote' && this.received !== null) {
      this.received.push(...changes)
      return
    }
    if (changes.length === 0 && cause !== 'load') {
      return
    }
    this.elementsListeners.forEach((listener) => listener(changes, cause))
  }

  /**
   * Runs what arrived from the server in one message, so that it is reported as
   * one change. `request` names the request to the assistant that made it, if
   * one did: what a followed request changes becomes one step of the history.
   */
  receive(apply: () => void, request?: string) {
    if (this.received !== null) {
      apply()
      return
    }
    this.received = []
    try {
      apply()
    } finally {
      const changes = this.received
      this.received = null
      const step =
        request === undefined ? undefined : this.assistantSteps.get(request)
      if (step !== undefined) {
        for (const change of changes) {
          if (!step.has(change.id)) {
            step.set(change.id, change.before)
          }
        }
      }
      this.report(changes, 'remote')
    }
  }

  /** Follows a request of this person to the assistant: its changes are collected for one step. */
  followAssistant(request: string) {
    this.assistantSteps.set(request, new Map())
  }

  /**
   * Lets this tab finish what a request to the assistant built, such as
   * measuring the topics of a new mind map. What `work` sets belongs to the
   * request: it joins the request's step instead of becoming an entry of its own.
   */
  finishAssistant(request: string, work: (ids: readonly string[]) => void) {
    const step = this.assistantSteps.get(request)
    if (
      step === undefined ||
      step.size === 0 ||
      !this.canEdit ||
      this.step !== null
    ) {
      return
    }
    const own = new Map<string, BoardElement | null>()
    this.step = own
    this.goneInStep.clear()
    work([...step.keys()])
    for (const [id, before] of own) {
      if (!step.has(id)) {
        step.set(id, before)
      }
    }
    const top = this.undoStack.at(-1)
    this.commit()
    if (this.undoStack.at(-1) !== top) {
      this.undoStack.pop()
    }
  }

  /**
   * Ends following a request to the assistant. Everything it changed becomes one
   * entry of the history, so that one undo takes the whole request back.
   * Returns the elements it changed that are there.
   */
  closeAssistant(request: string): string[] {
    const step = this.assistantSteps.get(request)
    this.assistantSteps.delete(request)
    if (step === undefined) {
      return []
    }
    const changes: Change[] = []
    for (const [id, before] of step) {
      const after = this.elements.get(id) ?? null
      if (before !== after) {
        changes.push({ id, before, after })
      }
    }
    if (changes.length === 0) {
      return []
    }
    this.undoStack.push(changes)
    if (this.undoStack.length > HISTORY_LIMIT) {
      this.undoStack.shift()
    }
    this.redoStack = []
    this.notify()
    return changes.flatMap((change) => (change.after === null ? [] : change.id))
  }

  get = (id: string): BoardElement | undefined => this.elements.get(id)

  /** For geometry that has to look elements up. */
  scene: Scene = (id) => this.elements.get(id)

  /**
   * All elements that are shown, from the lowest to the highest: everything but
   * the topics in folded branches of mind maps and the lines attached to them.
   */
  all(): readonly BoardElement[] {
    if (this.ordered === null) {
      this.everyOrdered = inOrder(this.elements.values())
      this.forestCache = forestOf(this.everyOrdered)
      this.hiddenCache = hiddenIds(this.everyOrdered, this.forestCache)
      this.ordered =
        this.hiddenCache.size === 0
          ? this.everyOrdered
          : this.everyOrdered.filter(
              (element) => !this.hiddenCache.has(element.id),
            )
    }
    return this.ordered
  }

  /** All elements from the lowest to the highest, the hidden ones too. */
  everything(): readonly BoardElement[] {
    this.all()
    return this.everyOrdered!
  }

  /** The trees of the mind maps on the board. */
  forest(): Forest {
    this.all()
    return this.forestCache!
  }

  /** Whether the element is hidden in a folded branch. */
  isHidden(id: string): boolean {
    this.all()
    return this.hiddenCache.has(id)
  }

  /** Takes what has just been hidden out of the selection, the focus and the typing. */
  private letGoOfHidden() {
    if (this.ordered !== null) {
      return
    }
    this.all()
    if (this.hiddenCache.size === 0) {
      return
    }
    if (this.selection.some((id) => this.hiddenCache.has(id))) {
      this.selection = this.selection.filter((id) => !this.hiddenCache.has(id))
      this.listener?.selected(this.selection)
    }
    if (
      this.keyboardFocus !== null &&
      this.hiddenCache.has(this.keyboardFocus)
    ) {
      this.keyboardFocus = null
    }
  }

  get size(): number {
    return this.elements.size
  }

  get canEdit(): boolean {
    return this.role !== 'viewer'
  }

  /** The reactions of a note: the six quick ones in their order, then the others as they were first given. */
  reactionsOf(id: string): ReactionChip[] {
    const known = this.reactions.get(id)
    if (known === undefined) {
      return []
    }
    const me = this.me?.accountId
    const others = [...known.keys()].filter((emoji) => !isQuickReaction(emoji))
    return [...REACTIONS, ...others].flatMap((emoji) => {
      const people = known.get(emoji) ?? []
      return people.length === 0
        ? []
        : [
            {
              emoji,
              people,
              mine: people.some((person) => person.accountId === me),
            },
          ]
    })
  }

  /** Whether the person has given this reaction to this note. */
  hasReacted(id: string, emoji: Reaction): boolean {
    const me = this.me?.accountId
    return (
      this.reactions
        .get(id)
        ?.get(emoji)
        ?.some((person) => person.accountId === me) ?? false
    )
  }

  get canUndo(): boolean {
    return this.undoStack.length > 0
  }

  get canRedo(): boolean {
    return this.redoStack.length > 0
  }

  selected(): BoardElement[] {
    return this.selection.flatMap((id) => this.elements.get(id) ?? [])
  }

  /** An order above everything that is on the board. */
  top(): number {
    let top = 0
    for (const element of this.elements.values()) {
      top = Math.max(top, element.z)
    }
    return top + 1
  }

  /** An order below everything that is on the board. */
  bottom(): number {
    let bottom = 0
    for (const element of this.elements.values()) {
      bottom = Math.min(bottom, element.z)
    }
    return bottom - 1
  }

  /** Whether the person has a change of their own to this element in the making. */
  isInStep(id: string): boolean {
    return this.step?.has(id) ?? false
  }

  toBoard(screen: Point): Point {
    return {
      x: (screen.x - this.view.x) / this.view.zoom,
      y: (screen.y - this.view.y) / this.view.zoom,
    }
  }

  toScreen(board: Point): Point {
    return {
      x: board.x * this.view.zoom + this.view.x,
      y: board.y * this.view.zoom + this.view.y,
    }
  }

  boxToScreen(box: Box): Box {
    const origin = this.toScreen(box)
    return {
      x: origin.x,
      y: origin.y,
      w: box.w * this.view.zoom,
      h: box.h * this.view.zoom,
    }
  }

  // ---- Steps ----------------------------------------------------------------------

  /** Opens a step. Does nothing if one is open: the outer step keeps everything together. */
  begin() {
    if (this.step === null) {
      this.step = new Map()
      this.goneInStep.clear()
    }
  }

  get stepOpen(): boolean {
    return this.step !== null
  }

  /**
   * Creates the element or replaces it. Only inside a step, only for editors.
   * A locked element takes only its unlocking or a change of nothing but its
   * lock; `layout` lets through what follows from other elements, such as the
   * place of a topic in its map or the free end of a line whose element is gone.
   */
  set(element: BoardElement, options: { layout?: boolean } = {}) {
    if (!this.canEdit || this.goneInStep.has(element.id)) {
      return
    }
    const current = this.elements.get(element.id)
    if (
      current !== undefined &&
      isLocked(current) &&
      options.layout !== true &&
      !onlyTheLock(current, element)
    ) {
      return
    }
    this.touch(element.id)
    const before = this.elements.get(element.id) ?? null
    this.elements.set(element.id, element)
    this.ordered = null
    this.changedHere(element.id, false, before === null)
    this.report([{ id: element.id, before, after: element }], 'gesture')
    this.notify()
  }

  /** Removes the element. Only inside a step, only for editors, never a locked one. */
  remove(id: string) {
    const current = this.elements.get(id)
    if (!this.canEdit || current === undefined || isLocked(current)) {
      return
    }
    this.touch(id)
    const before = this.elements.get(id) ?? null
    this.elements.delete(id)
    this.ordered = null
    this.forget(id)
    this.changedHere(id, false)
    this.report([{ id, before, after: null }], 'gesture')
    this.notify()
  }

  /**
   * Makes the board what `state` holds, as one step that undo takes back:
   * elements not in it are removed, the others are written where they differ
   * and brought back where they are deleted. Locked elements stay as they are.
   * @return how many elements changed
   */
  restoreTo(state: readonly BoardElement[]): number {
    if (!this.canEdit || this.step !== null) {
      return 0
    }
    const wanted = new Map(state.map((element) => [element.id, element]))
    let changed = 0
    this.begin()
    for (const current of this.everything()) {
      if (!wanted.has(current.id) && !isLocked(current)) {
        this.remove(current.id)
        changed++
      }
    }
    for (const element of state) {
      const current = this.elements.get(element.id)
      if (
        current !== undefined &&
        (isLocked(current) || sameContent(current, element))
      ) {
        continue
      }
      this.touch(element.id)
      const next = {
        ...element,
        version: current?.version ?? 0,
      } as BoardElement
      this.elements.set(element.id, next)
      this.changedHere(element.id, true, current === undefined)
      this.report(
        [{ id: element.id, before: current ?? null, after: next }],
        'gesture',
      )
      changed++
    }
    this.ordered = null
    this.commit()
    return changed
  }

  /**
   * Removes elements the way a person does: lines that were attached to them
   * stay and get free ends where they are drawn.
   */
  removeWithLines(ids: readonly string[]) {
    const going = new Set(ids)
    for (const element of this.everything()) {
      if (element.type === 'line' && !going.has(element.id)) {
        const detached = detachedFrom(element, going, this.scene)
        if (detached !== element) {
          this.set(detached, { layout: true })
        }
      }
    }
    ids.forEach((id) => this.remove(id))
  }

  /** Closes the step. What it changed becomes one entry of the history. */
  commit() {
    if (this.step === null) {
      return
    }
    this.layOutTables()
    const changes: Change[] = []
    for (const [id, before] of this.step) {
      const after = this.elements.get(id) ?? null
      if (before !== after && !this.goneInStep.has(id)) {
        changes.push({ id, before, after })
      }
    }
    this.step = null
    this.goneInStep.clear()
    if (changes.length > 0) {
      this.undoStack.push(changes)
      if (this.undoStack.length > HISTORY_LIMIT) {
        this.undoStack.shift()
      }
      this.redoStack = []
    }
    this.listener?.committed()
    this.notify()
  }

  /**
   * Lays out again, inside the step, every table that it changed or whose
   * notes it changed, so that the notes sit in their cells and the table fits
   * them. Every browser computes the same, so this writes nothing new for
   * changes that are already laid out.
   */
  private layOutTables() {
    const step = this.step!
    const changes = [...step].map(([id, before]) => ({
      before,
      after: this.elements.get(id) ?? null,
    }))
    this.layOutTimelines(timelinesTouched(changes))
    const touched = tablesTouched(changes)
    if (touched.size === 0) {
      return
    }
    const elements = [...this.elements.values()]
    for (const id of touched) {
      const table = this.elements.get(id)
      if (table?.type !== 'table') {
        continue
      }
      const notes = notesOf(table, elements)
      for (const write of tableWrites(table, notes)) {
        this.set(write, { layout: true })
      }
      // The notes of a table lie above it, also after it was brought to the front.
      let top = this.top()
      for (const note of notes.sort((a, b) => a.z - b.z)) {
        const now = this.elements.get(note.id)
        if (now !== undefined && now.z <= table.z) {
          this.set({ ...now, z: top++ }, { layout: true })
        }
      }
    }
  }

  /** Lays out the timelines like the tables: their notes at their dates, the timeline fitting them. Inside the step. */
  private layOutTimelines(touched: ReadonlySet<string>) {
    if (touched.size === 0) {
      return
    }
    const elements = [...this.elements.values()]
    for (const id of touched) {
      const timeline = this.elements.get(id)
      if (timeline?.type !== 'timeline') {
        continue
      }
      const notes = notesOnTimeline(timeline, elements)
      for (const write of timelineWrites(timeline, notes)) {
        this.set(write, { layout: true })
      }
      // The notes of a timeline lie above it.
      let top = this.top()
      for (const note of notes.sort((a, b) => a.z - b.z)) {
        const now = this.elements.get(note.id)
        if (now !== undefined && now.z <= timeline.z) {
          this.set({ ...now, z: top++ }, { layout: true })
        }
      }
    }
  }

  /** Closes the step and puts everything back as it was before it. Nothing enters the history. */
  cancel() {
    if (this.step === null) {
      return
    }
    const undone: ElementChange[] = []
    for (const [id, before] of this.step) {
      if (this.goneInStep.has(id)) {
        continue
      }
      undone.push({ id, before: this.elements.get(id) ?? null, after: before })
      if (before === null) {
        this.elements.delete(id)
        this.forget(id)
      } else {
        this.elements.set(id, before)
      }
      this.changedHere(id, false)
    }
    this.step = null
    this.goneInStep.clear()
    this.ordered = null
    this.listener?.committed()
    this.report(undone, 'gesture')
    this.notify()
  }

  /** One step: opens it, runs the changes, closes it. */
  run(changes: () => void) {
    this.begin()
    changes()
    this.commit()
  }

  private changedHere(id: string, restore: boolean, created = false) {
    this.changes++
    this.listener?.changed(id, restore, created)
  }

  private touch(id: string) {
    if (this.step === null) {
      throw new Error('Elements are changed inside a step.')
    }
    if (!this.step.has(id)) {
      this.step.set(id, this.elements.get(id) ?? null)
      // The person's own change counts from here on, not what somebody showed of theirs.
      this.forgetMoved(id)
    }
  }

  // ---- Undo and redo --------------------------------------------------------------

  undo() {
    this.replay(this.undoStack, this.redoStack, (change) => ({
      from: change.after,
      to: change.before,
    }))
  }

  redo() {
    this.replay(this.redoStack, this.undoStack, (change) => ({
      from: change.before,
      to: change.after,
    }))
  }

  /**
   * Takes back or repeats a step. An element the step changed is only written
   * if it is still there: what somebody else deleted in between stays deleted.
   * An element the step itself created or deleted is deleted or brought back.
   */
  private replay(
    source: HistoryEntry[],
    target: HistoryEntry[],
    direction: (change: Change) => {
      from: BoardElement | null
      to: BoardElement | null
    },
  ) {
    if (this.step !== null) {
      return
    }
    const changes = source.at(-1)
    if (changes === undefined || (!isReactionStep(changes) && !this.canEdit)) {
      return
    }
    source.pop()
    if (
      !isTodoStep(changes) &&
      !isReactionStep(changes) &&
      !isRankingStep(changes)
    ) {
      // An element locked since is left as it is, unless the change is its lock.
      const open = changes.filter((change) => {
        const current = this.elements.get(change.id)
        const { to } = direction(change)
        return (
          current === undefined ||
          !isLocked(current) ||
          (to !== null && onlyTheLock(current, to))
        )
      })
      if (open.length === 0) {
        this.notify()
        return
      }
      if (open.length < changes.length) {
        target.push(open)
        this.replayElements(open, direction)
        return
      }
    }
    if (isRankingStep(changes)) {
      // As for lists: undo sends the change that takes it back, redo the change again.
      const { element, op, inverse } = changes.ranking
      const wanted = source === this.undoStack ? inverse : op
      const ranking = this.elements.get(element)
      if (
        ranking?.type === 'ranking' &&
        (ranking.data.frozen === true ||
          (isLocked(ranking) && wanted.op !== 'move'))
      ) {
        this.notify()
        return
      }
      target.push(changes)
      this.applyRanking(element, wanted)
      this.notify()
      return
    }
    if (isTodoStep(changes)) {
      // Undo sends the change that takes it back, redo the change again. On a list that is gone nothing happens.
      const { element, op, inverse } = changes.todo
      const wanted = source === this.undoStack ? inverse : op
      const list = this.elements.get(element)
      if (list !== undefined && isLocked(list) && wanted.op !== 'done') {
        // A list locked since keeps its entries; the step is gone.
        this.notify()
        return
      }
      target.push(changes)
      this.applyTodo(element, wanted)
      this.notify()
      return
    }
    target.push(changes)
    if (isReactionStep(changes)) {
      // Undo takes it back, redo gives it again. On a note that is gone nothing happens.
      const { element, emoji, on } = changes.reaction
      const wanted = source === this.undoStack ? !on : on
      if (this.elements.get(element)?.type === 'note') {
        this.setOwnReaction(element, emoji, wanted)
      }
      this.notify()
      return
    }
    this.replayElements(changes, direction)
  }

  private replayElements(
    changes: Change[],
    direction: (change: Change) => {
      from: BoardElement | null
      to: BoardElement | null
    },
  ) {
    const touched: string[] = []
    const done: ElementChange[] = []
    for (const change of changes) {
      const { from, to } = direction(change)
      const current = this.elements.get(change.id)
      if (to === null) {
        if (current !== undefined) {
          this.elements.delete(change.id)
          this.forget(change.id)
          this.changedHere(change.id, false)
          done.push({ id: change.id, before: current, after: null })
        }
      } else if (from === null || current !== undefined) {
        // The version is the server's business: keep the one that is known.
        // The entries of a list change one at a time: what others ticked meanwhile stays.
        const after =
          to.type === 'todo' && current?.type === 'todo' && from !== null
            ? {
                ...to,
                version: current.version,
                data: { ...to.data, entries: current.data.entries },
              }
            : to.type === 'ranking' &&
                current?.type === 'ranking' &&
                from !== null
              ? {
                  ...to,
                  version: current.version,
                  data: {
                    ...to.data,
                    entries: current.data.entries,
                    ranks: current.data.ranks,
                  },
                }
              : { ...to, version: current?.version ?? to.version }
        this.elements.set(change.id, after)
        this.changedHere(change.id, from === null)
        touched.push(change.id)
        done.push({ id: change.id, before: current ?? null, after })
      }
    }
    this.ordered = null
    this.selection = touched.filter((id) => this.elements.has(id))
    this.listener?.selected(this.selection)
    this.listener?.committed()
    this.report(done, 'history')
    this.notify()
  }

  // ---- What the server says -------------------------------------------------------

  /** The state of the board after connecting. Elements in `keep` stay as they are here. */
  reset(
    elements: readonly BoardElement[],
    keep: ReadonlySet<string>,
    deletedHere: ReadonlySet<string>,
  ) {
    const next = new Map<string, BoardElement>()
    for (const element of elements) {
      if (!deletedHere.has(element.id)) {
        next.set(element.id, element)
      }
    }
    for (const id of keep) {
      const mine = this.elements.get(id)
      if (mine !== undefined) {
        next.set(id, { ...mine, version: next.get(id)?.version ?? 0 })
      } else {
        next.delete(id)
      }
    }
    this.elements = next
    this.moved.clear()
    this.ordered = null
    this.selection = this.selection.filter((id) => next.has(id))
    if (this.editing !== null && !next.has(this.editing)) {
      this.editing = null
    }
    this.loaded = true
    this.report([], 'load')
    this.notify()
  }

  /**
   * An element as the server stored it. `mine` says that the person has changes
   * of their own to it under way, which will reach the server later and win:
   * then only the version is taken. `sameVersion` takes it also at the
   * version that is known, for the server's answer to one's own change.
   */
  applyRemote(element: BoardElement, mine: boolean, sameVersion = false) {
    // From now on what is stored counts, not what somebody showed of their gesture.
    this.forgetMoved(element.id)
    const current = this.elements.get(element.id)
    if (
      current !== undefined &&
      (sameVersion
        ? current.version > element.version
        : current.version >= element.version)
    ) {
      return
    }
    if (mine || this.isInStep(element.id)) {
      if (current !== undefined) {
        this.elements.set(element.id, { ...current, version: element.version })
      }
      return
    }
    this.elements.set(element.id, element)
    this.ordered = null
    this.report(
      [{ id: element.id, before: current ?? null, after: element }],
      'remote',
    )
    this.notify()
  }

  /**
   * Puts text that was merged with what somebody else typed into an element
   * that is being changed here. It is no step of the history; the change goes
   * out like the person's own typing.
   */
  mergeText(id: string, text: string) {
    const current = this.elements.get(id)
    if (current === undefined || !('text' in current.data)) {
      return
    }
    const next = { ...current, data: { ...current.data, text } } as BoardElement
    this.elements.set(id, next)
    this.ordered = null
    this.report([{ id, before: current, after: next }], 'remote')
    this.notify()
  }

  /**
   * An element as another person has it during a gesture, not stored yet. It
   * is shown like a stored change, keeping the version that is known, unless
   * the person has a change of their own to it under way (`mine`).
   */
  applyMove(by: string, element: BoardElement, mine: boolean) {
    const current = this.elements.get(element.id)
    if (current === undefined || mine || this.isInStep(element.id)) {
      return
    }
    let theirs = this.moved.get(by)
    if (theirs === undefined) {
      theirs = new Map()
      this.moved.set(by, theirs)
    }
    if (!theirs.has(element.id)) {
      // Somebody else may have moved it before: what was stored stays what was stored.
      let stored = current
      for (const [other, elements] of this.moved) {
        const before = elements.get(element.id)
        if (other !== by && before !== undefined) {
          stored = before
          elements.delete(element.id)
        }
      }
      theirs.set(element.id, stored)
    }
    const next = { ...element, version: current.version } as BoardElement
    this.elements.set(element.id, next)
    this.ordered = null
    this.report([{ id: element.id, before: current, after: next }], 'remote')
    this.notify()
  }

  private forgetMoved(id: string) {
    for (const elements of this.moved.values()) {
      elements.delete(id)
    }
  }

  /** Somebody deleted the element. That counts whatever the person is doing with it. */
  applyRemoteDeletion(id: string) {
    this.forgetMoved(id)
    // An element the open step removed itself stays a removal of the step, which undo takes back.
    if (this.step?.has(id) && this.elements.has(id)) {
      this.goneInStep.add(id)
    }
    const wasEditing = this.editing === id
    const before = this.elements.get(id)
    if (before !== undefined && this.elements.delete(id)) {
      this.report([{ id, before, after: null }], 'remote')
      this.ordered = null
      this.forget(id)
      if (wasEditing) {
        // The typing has nothing to go to any more.
        this.commit()
      }
      this.notify()
    }
  }

  /** Sets the version the server gave to the person's own change. */
  acknowledge(id: string, version: number) {
    const current = this.elements.get(id)
    if (current !== undefined && current.version < version) {
      this.elements.set(id, { ...current, version })
      this.ordered = null
    }
  }

  private forget(id: string) {
    if (this.selection.includes(id)) {
      this.selection = this.selection.filter((other) => other !== id)
      this.listener?.selected(this.selection)
    }
    if (this.editing === id) {
      this.editing = null
    }
    if (this.keyboardFocus === id) {
      this.keyboardFocus = null
    }
    // A deleted inbox is closed; one brought back stays closed.
    if (this.inboxes.has(id)) {
      const inboxes = new Map(this.inboxes)
      inboxes.delete(id)
      this.inboxes = inboxes
    }
    // The server forgets how a deleted timer ran; one brought back shows its set time.
    if (this.elementTimers.has(id)) {
      const timers = new Map(this.elementTimers)
      timers.delete(id)
      this.elementTimers = timers
    }
    // A deleted video stops, for everybody and here.
    if (this.elementVideos.has(id)) {
      const videos = new Map(this.elementVideos)
      videos.delete(id)
      this.elementVideos = videos
    }
    if (this.playingAlone.has(id)) {
      const alone = new Set(this.playingAlone)
      alone.delete(id)
      this.playingAlone = alone
    }
  }

  // ---- Everything that is not an element ------------------------------------------------

  select(ids: readonly string[]) {
    if (this.frozen) {
      return
    }
    this.mark(ids)
  }

  /**
   * Selects the elements whatever the person may do: for the time machine,
   * which shows the elements of a step this way on a board nobody selects on.
   */
  mark(ids: readonly string[]) {
    const next = ids.filter((id) => this.elements.has(id))
    if (
      next.length === this.selection.length &&
      next.every((id, index) => id === this.selection[index])
    ) {
      return
    }
    this.selection = next
    if (next.length === 0) {
      // Picking several ends with the selection.
      this.multiSelect = false
    }
    this.listener?.selected(next)
    this.notify()
  }

  setMultiSelect(on: boolean) {
    const next = on && this.canEdit
    if (this.multiSelect !== next) {
      this.multiSelect = next
      this.notify()
    }
  }

  /** Moves the focus of the keys to an element, or takes it off the elements (null). */
  setKeyboardFocus(id: string | null) {
    const next = id !== null && this.elements.has(id) ? id : null
    if (next !== this.keyboardFocus) {
      this.keyboardFocus = next
      this.notify()
    }
  }

  // ---- The board's timer ----------------------------------------------------------

  /** The server sent the board's timer. */
  /**
   * The breakout as the server says it now. When it sends the person to a room,
   * or brings everybody back with `back`, the view is to glide there; the
   * facilitator who brought them back stays where they are.
   */
  setBreakout(
    breakout: Breakout | null,
    { back, byMe = false }: { back?: SharedView; byMe?: boolean } = {},
  ) {
    const before = this.breakout
    this.breakout = breakout
    const me = this.me === null ? null : personKey(this.me)
    if (
      breakout === null &&
      before?.state === 'running' &&
      back !== undefined
    ) {
      if (!byMe) {
        this.breakoutGlide = {
          key: ++this.breakoutKey,
          to: { kind: 'view', view: back },
        }
      }
    } else if (me !== null) {
      const move = moveFor(before, breakout, me)
      if (move?.kind === 'room') {
        this.breakoutGlide = {
          key: ++this.breakoutKey,
          to: { kind: 'room', room: move.room },
        }
      }
    }
    this.notify()
  }

  /** Glides into one's room again, as "Back to my room" does. */
  backToRoom() {
    const room =
      this.me === null ? null : roomOf(this.breakout, personKey(this.me))
    if (room !== null) {
      this.breakoutGlide = {
        key: ++this.breakoutKey,
        to: { kind: 'room', room },
      }
      this.notify()
    }
  }

  /** Glides into a room, as a facilitator visiting it does. */
  visitRoom(room: string) {
    this.breakoutGlide = { key: ++this.breakoutKey, to: { kind: 'room', room } }
    this.notify()
  }

  /** The glide asked for was done. */
  breakoutGlided(key: number) {
    if (this.breakoutGlide?.key === key) {
      this.breakoutGlide = null
    }
  }

  setTimer(timer: BoardTimer | null) {
    this.timer = timer
    if (timer !== null && timer.state !== 'ended') {
      this.timerSeenRunning = timer.run
      // After "+1 min" on its end, it may end once more.
      if (this.timerEndSignalled === timer.run) {
        this.timerEndSignalled = null
      }
    }
    if (timer?.state === 'ended') {
      this.timerEnded(timer.run)
    }
    this.notify()
  }

  /**
   * The timer ran out: by this browser's own count or by the server's word,
   * whichever comes first. The end is signalled once, and only where the timer
   * was seen running: who comes after the end sees it without hearing it.
   */
  timerEnded(run: string) {
    if (this.timerSeenRunning !== run || this.timerEndSignalled === run) {
      return
    }
    this.timerEndSignalled = run
    if (this.timerSound) {
      this.sound.play()
    }
    this.announce(currentMessages().board.announce.timesUp(''))
  }

  // ---- Timer elements -------------------------------------------------------------

  /** Opens the settings of a timer in the bar at the selection, or closes them for null. */
  setTimerSettings(id: string | null) {
    const timer = id !== null ? this.get(id) : undefined
    if (
      id !== null &&
      (!this.canEdit || timer?.type !== 'timer' || isLocked(timer))
    ) {
      return
    }
    this.timerSettingsFor = id
    this.notify()
  }

  /** Opens the dialog that changes a link card's address, or closes it with null. */
  setLinkEditing(id: string | null) {
    const card = id !== null ? this.get(id) : undefined
    if (
      id !== null &&
      (!this.canEdit || card?.type !== 'link' || isLocked(card))
    ) {
      return
    }
    this.linkEditingFor = id
    this.notify()
  }

  /** How a timer element runs now, or null when it was reset or is no timer. */
  elementTimerOf(element: string): ElementTimer | null {
    return this.elementTimers.get(element) ?? null
  }

  /** The server sent how all timer elements of the board run, on joining. */
  setElementTimers(
    timers: readonly { element: string; timer: ElementTimer }[],
  ) {
    const next = new Map<string, ElementTimer>()
    for (const { element, timer } of timers) {
      next.set(element, timer)
      this.seeElementTimer(element, timer)
    }
    this.elementTimers = next
    this.notify()
  }

  /** The server sent how one timer element runs, or null when it was reset. */
  setElementTimer(element: string, timer: ElementTimer | null) {
    const next = new Map(this.elementTimers)
    if (timer === null) {
      next.delete(element)
    } else {
      next.set(element, timer)
      this.seeElementTimer(element, timer)
    }
    this.elementTimers = next
    this.notify()
  }

  private seeElementTimer(element: string, timer: ElementTimer) {
    if (timer.state === 'ended') {
      this.elementTimerEnded(element, timer.run)
      return
    }
    this.elementRunsSeen.add(timer.run)
    // After "+1 min" on its end, it may end once more.
    this.elementEndsSignalled.delete(timer.run)
  }

  /**
   * A timer element ran out, by this browser's own count or the server's word,
   * whichever came first. As for the board timer, the end is signalled once
   * per run and only where it was seen running.
   */
  elementTimerEnded(element: string, run: string) {
    if (!this.elementRunsSeen.has(run) || this.elementEndsSignalled.has(run)) {
      return
    }
    this.elementEndsSignalled.add(run)
    if (this.timerSound) {
      this.sound.play()
    }
    const timer = this.elements.get(element)
    const label = timer?.type === 'timer' ? timer.data.label.trim() : ''
    this.announce(currentMessages().board.announce.timesUp(label))
  }

  setTimerSound(on: boolean) {
    this.timerSound = on
    storeTimerSound(on)
    this.notify()
  }

  /** Where a video played for everybody is now, or null when it does not play for everybody. */
  playbackOf(element: string): Playback | null {
    return this.elementVideos.get(element) ?? null
  }

  /** The server sent where all videos played for everybody are, on joining. */
  setElementVideos(
    videos: readonly { element: string; playback: Playback | null }[],
  ) {
    const next = new Map<string, Playback>()
    for (const { element, playback } of videos) {
      if (playback !== null) {
        next.set(element, playback)
      }
    }
    this.elementVideos = next
    this.notify()
  }

  /** The server sent where one video played for everybody is, or null when it stopped. */
  setElementVideo(element: string, playback: Playback | null) {
    const next = new Map(this.elementVideos)
    if (playback === null) {
      next.delete(element)
    } else {
      next.set(element, playback)
    }
    this.elementVideos = next
    this.notify()
  }

  /** Plays a video for this person only, or stops it. */
  setPlayingAlone(element: string, on: boolean) {
    if (this.playingAlone.has(element) === on) {
      return
    }
    const next = new Set(this.playingAlone)
    if (on) {
      next.add(element)
    } else {
      next.delete(element)
    }
    this.playingAlone = next
    this.notify()
  }

  setVideosEnabled(enabled: boolean) {
    if (this.videosEnabled === enabled) {
      return
    }
    this.videosEnabled = enabled
    if (!enabled) {
      this.playingAlone = new Set()
    }
    this.notify()
  }

  setTimerNotice(notice: string | null) {
    this.timerNotice = notice
    this.notify()
  }

  /** Says something to people who use a screen reader, even what was said before. */
  announce(text: string) {
    this.announcement = text
    this.announcements++
    this.notify()
  }

  setTool(tool: Tool) {
    if (!this.canEdit && tool !== 'select' && tool !== 'hand') {
      return
    }
    this.tool = tool
    this.glyphSearch = null
    this.notify()
  }

  /** Adds what was typed on the board to the search opened with a colon. */
  typeIntoEmojiSearch(text: string) {
    if (this.glyphSearch === null) {
      return
    }
    this.glyphSearch = {
      ...this.glyphSearch,
      query: this.glyphSearch.query + text,
    }
    this.notify()
  }

  /** Remembers where the pointer is on the board; nothing is drawn from it. */
  pointerOnBoard(point: Point) {
    this.lastPointer = point
  }

  /** Opens the picker on its emoji tab with `query` in the search; a choice is then placed at once. */
  searchEmojiFor(query: string) {
    if (!this.canEdit) {
      return
    }
    this.setTool('icon')
    this.glyphSearches++
    this.glyphSearch = { query, id: this.glyphSearches }
    this.storeEmoji({ tab: 'emoji' })
  }

  setNoteColor(color: NoteColor) {
    this.noteColor = color
    this.storeNoteStyle()
    this.notify()
  }

  /** The size of the next sticky note: the remembered one, else a square as the instance sets it. */
  newNoteSize(): Size {
    return (
      this.noteSize ?? { w: this.instanceNoteSize, h: this.instanceNoteSize }
    )
  }

  setInstanceNoteSize(side: number) {
    this.instanceNoteSize = side
    this.notify()
  }

  /** New notes take this size from now on, on this device. */
  rememberNoteSize(size: Size) {
    this.noteSize = { w: Math.round(size.w), h: Math.round(size.h) }
    this.storeNoteStyle()
    this.notify()
  }

  /** New notes follow the instance again. */
  forgetNoteSize() {
    this.noteSize = null
    this.storeNoteStyle()
    this.notify()
  }

  private storeNoteStyle() {
    storeNoteStyle(
      this.noteSize === null
        ? { color: this.noteColor }
        : { color: this.noteColor, size: this.noteSize },
    )
  }

  setShapeKind(kind: ShapeKind) {
    this.shapeKind = kind
    this.notify()
  }

  setStylus(change: Partial<StylusSetting>) {
    const next = { ...this.stylus, ...change }
    if (
      next.seen === this.stylus.seen &&
      next.onlyStylus === this.stylus.onlyStylus
    ) {
      return
    }
    this.stylus = next
    storeStylus(next)
    this.notify()
  }

  setPenStyle(change: Partial<PenStyle>) {
    this.penStyle = { ...this.penStyle, ...change }
    storePenStyle(this.penStyle)
    this.notify()
  }

  setIconName(name: string | null) {
    this.iconName = name
    this.emojiChosen = null
    this.notify()
  }

  /** Chooses an emoji for the next click; the icon chosen before is let go. */
  setEmoji(chosen: { emoji: string; base: string } | null) {
    this.emojiChosen = chosen
    this.iconName = null
    this.notify()
  }

  private storeEmoji(change: Partial<EmojiChoice>) {
    this.emojiChoice = { ...this.emojiChoice, ...change }
    storeEmojiChoice(this.emojiChoice)
    this.notify()
  }

  setPickerTab(tab: PickerTab) {
    this.storeEmoji({ tab })
  }

  setSkinTone(tone: SkinTone) {
    this.storeEmoji({ tone })
  }

  /** An emoji was placed or given: its form without tone goes first among the recent ones. */
  usedEmoji(base: string) {
    this.storeEmoji({ recent: withRecentEmoji(this.emojiChoice.recent, base) })
  }

  setIconColor(color: ShapeColor) {
    this.iconChoice = { ...this.iconChoice, color }
    storeIconChoice(this.iconChoice)
    this.notify()
  }

  /** An icon was placed: it goes first among the recent ones. */
  usedIcon(name: string) {
    this.iconChoice = {
      ...this.iconChoice,
      recent: withRecent(this.iconChoice.recent, name),
    }
    storeIconChoice(this.iconChoice)
    this.notify()
  }

  setLineStyle(change: Partial<LineStyle>) {
    this.lineStyle = { ...this.lineStyle, ...change }
    storeLineStyle(this.lineStyle)
    this.notify()
  }

  setMinimap(on: boolean) {
    this.minimap = on
    storeMinimap(on)
    this.notify()
  }

  setSnapToGrid(on: boolean) {
    this.snapToGrid = on
    storeSnapping(SNAP_GRID_KEY, on)
    this.notify()
  }

  setSnapToElements(on: boolean) {
    this.snapToElements = on
    storeSnapping(SNAP_ELEMENTS_KEY, on)
    this.notify()
  }

  /**
   * Opens the text of an element for typing. Everything typed until
   * `stopEditing` is one step. With `create` the element is made in that same
   * step, so that a text left empty leaves nothing behind, not even history.
   * `companions` were made in the same step, such as the arrow to a connected
   * copy, and go together with a text that is left empty.
   */
  startEditing(
    id: string,
    create?: BoardElement,
    companions: readonly string[] = [],
  ) {
    this.stopEditing()
    const current = this.elements.get(id)
    if (
      !this.canEdit ||
      (create === undefined && current !== undefined && isLocked(current))
    ) {
      return
    }
    this.begin()
    if (create !== undefined) {
      this.set(create)
    }
    if (!this.elements.has(id)) {
      this.commit()
      return
    }
    this.editing = id
    this.companions = companions
    this.notify()
  }

  /**
   * Opens a to-do list for writing. Its entries change one at a time, each
   * change a step of its own, so no step is opened here. `focus` is the entry
   * where typing starts, or `title`.
   */
  startEditingPart(
    id: string,
    part: { kind: 'column' | 'row' | 'matrix'; id: string },
  ) {
    const element = this.elements.get(id)
    if (
      (part.kind === 'matrix' ? 'matrix' : 'table') !== element?.type ||
      (element.type === 'matrix' && element.data.locked === true)
    ) {
      return
    }
    this.startEditing(id)
    if (this.editing === id) {
      this.editingPart = part
      this.notify()
    }
  }

  /** The key of the person's own slider on a mood meter, once the server told who they are. */
  moodKey(id: string): string | null {
    if (this.voter === null) {
      return null
    }
    let key = this.moodKeys.get(id)
    if (key === undefined) {
      key = moodKey(this.voter, id)
      this.moodKeys.set(id, key)
    }
    return key
  }

  setVoter(voter: string | null) {
    if (voter !== this.voter) {
      this.voter = voter
      this.moodKeys.clear()
      this.notify()
    }
  }

  /** The person's own slider on a meter, if they placed it. */
  ownVote(id: string): MoodVote | undefined {
    const meter = this.elements.get(id)
    const key = this.moodKey(id)
    return meter?.type === 'mood' && key !== null
      ? meter.data.votes.find((vote) => vote.key === key)
      : undefined
  }

  /**
   * Changes the sliders of a mood meter: shows it at once and has it sent.
   * Editors may; a locked meter still takes answers, but is not cleared. It
   * is no step of the history: one's answer is not undone with the board.
   * With `send` false it is only shown, while the slider is dragged.
   */
  changeMood(id: string, op: MoodOp, send = true) {
    const meter = this.elements.get(id)
    const key = this.moodKey(id)
    if (
      !this.canEdit ||
      meter?.type !== 'mood' ||
      key === null ||
      (op.op === 'clear' && isLocked(meter))
    ) {
      return
    }
    const votes = withMoodOp(meter.data, op, key, this.me?.name)
    if (votes !== meter.data.votes) {
      this.elements.set(id, { ...meter, data: { ...meter.data, votes } })
      this.ordered = null
      this.notify()
    }
    if (send) {
      this.listener?.changedMood?.(id, op)
    }
  }

  /** The person's own order of a ranking, or null before they sorted. */
  ownOrder(id: string): string[] | null {
    const ranking = this.elements.get(id)
    const key = this.moodKey(id)
    if (ranking?.type !== 'ranking' || key === null) {
      return null
    }
    return ranking.data.ranks.find((rank) => rank.key === key)?.order ?? null
  }

  /** What the person chose to see of a ranking with own orders: their own order (the default) or the result. */
  rankingView(id: string): 'mine' | 'result' | undefined {
    return this.rankingViews.get(id)
  }

  setRankingView(id: string, view: 'mine' | 'result') {
    if (this.rankingViews.get(id) !== view) {
      this.rankingViews.set(id, view)
      this.notify()
    }
  }

  /** Shows an order of a ranking while an entry is dragged, or none. Nothing is sent. */
  previewRanking(
    preview: { id: string; entry: string; order: string[] } | null,
  ) {
    this.rankingPreview = preview
    this.notify()
  }

  /**
   * Changes a ranking: shows it at once and has it sent. A change of the shared
   * list is, with `record`, a step of its own in the history; an own order is
   * not, like an answer on a mood meter. Editors may; a frozen ranking takes
   * nothing, a locked one is still sorted.
   */
  changeRanking(id: string, op: RankingOp, record = true) {
    const ranking = this.elements.get(id)
    if (
      !this.canEdit ||
      ranking?.type !== 'ranking' ||
      ranking.data.frozen === true ||
      (isLocked(ranking) && !sortsRanking(op))
    ) {
      return
    }
    const inverse = rankingInverse(ranking.data, op)
    if (!this.applyRanking(id, op)) {
      return
    }
    if (record && inverse !== null) {
      this.recordRanking(id, op, inverse)
    }
    this.notify()
  }

  /** Makes a change of an entry that was shown and sent already one step in the history, such as typing in it. */
  recordRanking(id: string, op: RankingOp, inverse: RankingOp) {
    this.undoStack.push({ ranking: { element: id, op, inverse } })
    if (this.undoStack.length > HISTORY_LIMIT) {
      this.undoStack.shift()
    }
    this.redoStack = []
  }

  private applyRanking(id: string, op: RankingOp): boolean {
    const ranking = this.elements.get(id)
    if (ranking?.type !== 'ranking') {
      return false
    }
    const data = withRankingOp(
      ranking.data,
      op,
      this.moodKey(id),
      this.me?.name,
    )
    if (data === ranking.data) {
      return false
    }
    const after = { ...ranking, data }
    this.elements.set(id, after)
    this.ordered = null
    this.changes++
    this.listener?.changedRanking?.(id, op)
    this.report([{ id, before: ranking, after }], 'gesture')
    return true
  }

  startEditingRanking(id: string, focus: string | null = null) {
    this.stopEditing()
    const ranking = this.elements.get(id)
    if (
      !this.canEdit ||
      ranking?.type !== 'ranking' ||
      isLocked(ranking) ||
      ranking.data.frozen === true
    ) {
      return
    }
    this.editing = id
    this.todoFocus = focus
    this.notify()
  }

  /** The person's own vote on a poll, if they voted. */
  ownPollVote(id: string): PollVote | undefined {
    const poll = this.elements.get(id)
    const key = this.moodKey(id)
    return poll?.type === 'poll' && key !== null
      ? poll.data.votes.find((vote) => vote.key === key)
      : undefined
  }

  /**
   * Changes the votes of a poll: shows it at once and has it sent. Editors
   * may; a closed poll takes no votes, a locked one takes votes but is not
   * cleared. It is no step of the history: one's vote is not undone with the
   * board.
   */
  changePollVotes(id: string, op: PollOp) {
    const poll = this.elements.get(id)
    const key = this.moodKey(id)
    if (
      !this.canEdit ||
      poll?.type !== 'poll' ||
      key === null ||
      (op.op === 'clear' ? isLocked(poll) : poll.data.closed === true)
    ) {
      return
    }
    const votes = withPollOp(poll.data, op, key, this.me?.name)
    if (votes !== poll.data.votes) {
      this.elements.set(id, { ...poll, data: { ...poll.data, votes } })
      this.ordered = null
      this.notify()
    }
    this.listener?.changedPoll?.(id, op)
  }

  /**
   * Asks the server to spin a wheel, or to bring its entries back. Editors
   * may, also on a locked wheel. Nothing changes here: the server picks, and
   * everybody sees the spin when it tells. It is no step of the history.
   */
  changeWheel(id: string, op: WheelOp) {
    const wheel = this.elements.get(id)
    if (
      !this.canEdit ||
      wheel?.type !== 'wheel' ||
      (op.op === 'spin' && !canSpin(wheel.data, this.clock.now()))
    ) {
      return
    }
    this.listener?.changedWheel?.(id, op)
  }

  startEditingTodo(id: string, focus: string | null = null) {
    this.stopEditing()
    const list = this.elements.get(id)
    if (!this.canEdit || list?.type !== 'todo' || isLocked(list)) {
      return
    }
    this.editing = id
    this.todoFocus = focus
    this.notify()
  }

  /**
   * Changes one entry of a to-do list: shows it at once, has it sent, and
   * with `record` makes it a step of its own in the history. Outside a step.
   */
  changeTodo(id: string, op: TodoOp, record = true) {
    const list = this.elements.get(id)
    // A locked list can still be ticked, but not written.
    if (
      !this.canEdit ||
      list?.type !== 'todo' ||
      (isLocked(list) && op.op !== 'done')
    ) {
      return
    }
    const inverse = inverseOf(list.data.entries, op)
    if (inverse === null) {
      return
    }
    this.applyTodo(id, op)
    if (record) {
      this.recordTodo(id, op, inverse)
    }
    this.notify()
  }

  /** Makes a change of an entry that was shown and sent already one step in the history, such as typing in it. */
  recordTodo(id: string, op: TodoOp, inverse: TodoOp) {
    this.undoStack.push({ todo: { element: id, op, inverse } })
    if (this.undoStack.length > HISTORY_LIMIT) {
      this.undoStack.shift()
    }
    this.redoStack = []
  }

  private applyTodo(id: string, op: TodoOp) {
    const list = this.elements.get(id)
    if (list?.type !== 'todo') {
      return
    }
    const after = withTodoOp(list, op)
    if (after === list) {
      return
    }
    this.elements.set(id, after)
    this.ordered = null
    this.changes++
    this.listener?.changedTodo?.(id, op)
    this.report([{ id, before: list, after }], 'gesture')
  }

  stopEditing() {
    const id = this.editing
    if (id === null) {
      return
    }
    const kind = this.elements.get(id)?.type
    if ((kind === 'todo' || kind === 'ranking') && this.step === null) {
      this.editing = null
      this.todoFocus = null
      this.notify()
      return
    }
    const element = this.elements.get(id)
    if (element?.type === 'text' && element.data.text.trim() === '') {
      this.remove(id)
      this.companions.forEach((companion) => this.remove(companion))
    }
    // A label of nothing but spaces is no label.
    if (element?.type === 'line' && element.data.label?.trim() === '') {
      const { label: _blank, ...data } = element.data
      this.set({ ...element, data })
    }
    this.editing = null
    this.editingPart = null
    this.companions = []
    this.commit()
  }

  /** A gesture with the pointer is under way: the bar at the selection steps aside. */
  openMenu(at: Point, kind: 'selection' | 'board' = 'selection') {
    this.menuAt = at
    this.menuKind = kind
    this.notify()
  }

  closeMenu() {
    if (this.menuAt !== null) {
      this.menuAt = null
      this.notify()
    }
  }

  setBusy(busy: boolean) {
    if (this.busy !== busy) {
      this.busy = busy
      this.notify()
    }
  }

  setView(view: View, { followed = false }: { followed?: boolean } = {}) {
    // Any other move of the view ends a glide.
    if (!this.gliding) {
      this.stopGlide()
    }
    // Moving the view oneself ends following someone else's.
    if (!followed && this.following !== null) {
      this.stopFollowing()
    }
    this.view = {
      ...view,
      zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.zoom)),
    }
    this.listener?.viewChanged?.(this.sharedView())
    this.notify()
  }

  /** The part of the board this person sees, as the others are told. */
  sharedView(): SharedView {
    const w = window.innerWidth / this.view.zoom
    const h = window.innerHeight / this.view.zoom
    const corner = this.toBoard({ x: 0, y: 0 })
    return {
      x: corner.x + w / 2,
      y: corner.y + h / 2,
      w,
      h,
      zoom: this.view.zoom,
    }
  }

  /** Starts following the view of the person on connection `id`. */
  follow(id: string) {
    if (id === this.me?.id || !this.people.some((person) => person.id === id)) {
      return
    }
    if (this.following !== null && this.following !== id) {
      this.listener?.follows?.(this.following, false)
    }
    this.following = id
    this.listener?.follows?.(id, true)
    const known = this.views.get(id)
    if (known !== undefined) {
      this.showView(known)
    }
    this.notify()
  }

  stopFollowing() {
    if (this.following === null) {
      return
    }
    const id = this.following
    this.following = null
    this.listener?.follows?.(id, false)
    const name = this.people.find((person) => person.id === id)?.name
    if (name !== undefined) {
      this.announce(currentMessages().board.announce.stoppedFollowing(name))
    }
    this.notify()
  }

  /** Someone told what they see. */
  viewOf(id: string, view: SharedView) {
    const views = new Map(this.views)
    views.set(id, view)
    this.views = views
    if (this.following === id) {
      this.showView(view)
    }
  }

  /** Sends a live reaction to everybody on the board and shows it here at once. */
  sendLive(emoji: string) {
    if (!isLiveEmoji(emoji) || this.me === null) {
      return
    }
    this.listener?.live?.(emoji)
    this.showLive(emoji, this.me, true)
  }

  /** Someone else sent a live reaction. */
  liveArrived(id: string, emoji: string) {
    const person = this.people.find((other) => other.id === id)
    if (!isLiveEmoji(emoji) || person === undefined) {
      return
    }
    this.showLive(emoji, person, false)
  }

  /** Points everybody on the board to these elements; they glow here at once. */
  highlight(ids: readonly string[]) {
    const present = [...new Set(ids)]
      .filter((id) => this.get(id) !== undefined)
      .slice(0, HIGHLIGHT_MOST)
    if (present.length === 0 || this.me === null) {
      return
    }
    this.listener?.highlight?.(present)
    this.glow(present, this.me, true)
    this.announce(currentMessages().highlight.sent)
  }

  /**
   * Someone else pointed everybody to elements; or, with this tab's own id,
   * the assistant did so for this person (#415): then they glow here as for a
   * highlight of one's own, without the notice to jump.
   */
  highlightArrived(id: string, ids: unknown) {
    if (this.me !== null && id === this.me.id && Array.isArray(ids)) {
      const own = ids.filter(
        (one): one is string =>
          typeof one === 'string' && this.get(one) !== undefined,
      )
      if (own.length > 0) {
        this.glow(own, this.me, true)
      }
      return
    }
    const person = this.people.find((other) => other.id === id)
    if (person === undefined || !Array.isArray(ids)) {
      return
    }
    const present = ids.filter(
      (one): one is string =>
        typeof one === 'string' && this.get(one) !== undefined,
    )
    if (present.length === 0) {
      return
    }
    this.glow(present, person, false)
    this.bringNotice = null
    this.highlightNotice = {
      key: ++this.highlightKey,
      ids: present,
      name: person.name,
      color: person.color,
    }
    this.notify()
  }

  /** Whether this person may bring others to their view: owners and editors with an account. */
  get canBring(): boolean {
    return this.role !== 'viewer' && !this.isGuest && this.me !== null
  }

  /**
   * Brings the person with this account, in every window they have the board
   * open in, or everybody else with null, to this person's view.
   */
  bring(accountId: string | null) {
    if (!this.canBring) {
      return
    }
    const others = this.people.filter(
      (person) =>
        person.id !== this.me?.id && person.accountId !== this.me?.accountId,
    )
    const brought =
      accountId === null
        ? others
        : others.filter((person) => person.accountId === accountId)
    if (brought.length === 0) {
      return
    }
    this.listener?.bring?.(
      accountId === null ? null : brought.map((person) => person.id),
    )
    const accounts = new Set(brought.map((person) => person.accountId))
    const messages = currentMessages().bring
    this.announce(
      accounts.size === 1
        ? messages.broughtOne(brought[0].name)
        : messages.broughtMany(accounts.size),
    )
  }

  /** The person on connection `id` brought this person to their view: follow it, and say how to go back. */
  broughtBy(id: string) {
    const person = this.people.find((other) => other.id === id)
    if (person === undefined || id === this.me?.id) {
      return
    }
    // Back to where the person was: before an earlier bring, if one is still open.
    const back =
      this.bringNotice !== null && this.following === this.bringNotice.by
        ? this.bringNotice.back
        : { ...this.view }
    this.highlightNotice = null
    this.follow(id)
    this.bringNotice = {
      key: ++this.highlightKey,
      by: id,
      name: person.name,
      color: person.color,
      back,
    }
    this.announce(currentMessages().bring.title(person.name))
    this.notify()
  }

  /** Closes the notice of being brought, if it is still the one shown; following goes on. */
  dismissBring(key: number) {
    if (this.bringNotice?.key === key) {
      this.bringNotice = null
      this.notify()
    }
  }

  /** Stops following the one who brought this person and goes back to the view from before. */
  goBack(key: number, duration = GLIDE_DURATION) {
    const notice = this.bringNotice
    if (notice === null || notice.key !== key) {
      return
    }
    this.bringNotice = null
    this.stopFollowing()
    this.glideTo(notice.back, duration)
    this.notify()
  }

  /** Elements have glowed long enough. */
  glowDone(key: number) {
    if (this.glows.some((glow) => glow.key === key)) {
      this.glows = this.glows.filter((glow) => glow.key !== key)
      this.notify()
    }
  }

  /** Closes the notice of a highlight, if it is still the one shown. */
  dismissHighlight(key: number) {
    if (this.highlightNotice?.key === key) {
      this.highlightNotice = null
      this.notify()
    }
  }

  /**
   * Moves the view to the elements of the notice, gliding for `duration`
   * milliseconds, and lets them glow again. Ends following someone.
   */
  jumpToHighlight(key: number, target: View, duration = GLIDE_DURATION) {
    const notice = this.highlightNotice
    if (notice === null || notice.key !== key) {
      return
    }
    this.highlightNotice = null
    this.stopFollowing()
    this.glideTo(target, duration)
    const present = notice.ids.filter((id) => this.get(id) !== undefined)
    if (present.length > 0) {
      this.glow(present, { name: notice.name, color: notice.color }, false)
    }
    this.notify()
  }

  /**
   * Leads this person to elements an answer of the assistant is about: the
   * view glides to `target` and the elements glow here. Nobody else is told,
   * and nothing is selected. With `closing` the panel of the assistant gives
   * way, where it covers the board.
   */
  pointTo(
    ids: readonly string[],
    target: View,
    duration = GLIDE_DURATION,
    closing = false,
  ) {
    const present = [...new Set(ids)]
      .filter((id) => this.get(id) !== undefined)
      .slice(0, HIGHLIGHT_MOST)
    if (present.length === 0) {
      return
    }
    this.stopFollowing()
    this.glideTo(target, duration)
    this.glow(present, this.me ?? { name: '', color: 0 }, true)
    if (closing && this.assistantOpen) {
      this.assistantOpen = false
      this.assistantWaiting = true
    }
    this.notify()
  }

  /** Moves the view to `target`, gliding for `duration` milliseconds; at once without one. */
  glideTo(target: View, duration = GLIDE_DURATION) {
    this.stopGlide()
    if (duration <= 0 || typeof requestAnimationFrame !== 'function') {
      this.setView(target)
      return
    }
    const from = { ...this.view }
    let start: number | null = null
    const step = (now: number) => {
      start ??= now
      const t = (now - start) / duration
      this.gliding = true
      try {
        this.setView(glideStep(from, target, t))
      } finally {
        this.gliding = false
      }
      this.glideFrame = t < 1 ? requestAnimationFrame(step) : null
    }
    this.glideFrame = requestAnimationFrame(step)
  }

  private stopGlide() {
    if (this.glideFrame !== null) {
      cancelAnimationFrame(this.glideFrame)
      this.glideFrame = null
    }
  }

  private glow(
    ids: readonly string[],
    person: { name: string; color: number },
    mine: boolean,
  ) {
    this.glows = [
      ...this.glows,
      {
        key: ++this.highlightKey,
        ids,
        name: mine ? '' : person.name,
        color: person.color,
        mine,
      },
    ]
    this.notify()
  }

  /** A live reaction has been shown long enough. */
  liveDone(key: number) {
    if (this.liveReactions.some((reaction) => reaction.key === key)) {
      this.liveReactions = this.liveReactions.filter(
        (reaction) => reaction.key !== key,
      )
      this.notify()
    }
  }

  private showLive(emoji: LiveEmoji, person: Person, mine: boolean) {
    const reaction: LiveReaction = {
      key: ++this.liveKey,
      emoji,
      name: mine ? '' : person.name,
      color: person.color,
      mine,
      lane: freeLane(this.liveReactions),
    }
    this.liveReactions = [...this.liveReactions, reaction].slice(-LIVE_MOST)
    this.notify()
  }

  /** Someone started or stopped following this person. */
  followedBy(id: string, on: boolean) {
    const followers = new Set(this.followers)
    if (on) {
      followers.add(id)
    } else {
      followers.delete(id)
    }
    this.followers = followers
    const name = this.people.find((person) => person.id === id)?.name
    if (on) {
      this.listener?.viewChanged?.(this.sharedView())
      if (name !== undefined) {
        this.announce(currentMessages().board.announce.followsYou(name))
      }
    }
    this.notify()
  }

  /**
   * Shows what someone else sees: the same middle at the same zoom, so that a
   * smaller screen shows less around it instead of zooming far out (#312). A
   * view without its zoom is zoomed so that all of it fits.
   */
  private showView(view: SharedView) {
    const zoom = Math.min(
      MAX_ZOOM,
      Math.max(
        MIN_ZOOM,
        view.zoom ??
          Math.min(window.innerWidth / view.w, window.innerHeight / view.h),
      ),
    )
    this.setView(
      {
        zoom,
        x: window.innerWidth / 2 - view.x * zoom,
        y: window.innerHeight / 2 - view.y * zoom,
      },
      { followed: true },
    )
  }

  panBy(dx: number, dy: number) {
    this.setView({ ...this.view, x: this.view.x + dx, y: this.view.y + dy })
  }

  /** Zooms so that the board point under `anchor` (a screen point) stays where it is. */
  zoomAt(anchor: Point, zoom: number) {
    const next = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))
    const board = this.toBoard(anchor)
    this.setView({
      zoom: next,
      x: anchor.x - board.x * next,
      y: anchor.y - board.y * next,
    })
  }

  setStatus(status: Status) {
    if (this.status === status) {
      return
    }
    this.status = status
    if (status !== 'connected') {
      // Without a connection nobody knows who is there and where their pointers are.
      this.people = this.me === null ? [] : [this.me]
      this.cursors = new Map()
      this.remoteSelections = new Map()
    }
    this.notify()
  }

  setBoard(name: string, background: Background) {
    this.name = name
    this.background = background
    this.notify()
  }

  setRole(role: Role) {
    this.role = role
    if (role === 'viewer') {
      this.step = null
      this.editing = null
      this.busy = false
      // A viewer can still take back their reactions, and nothing else.
      this.undoStack = this.undoStack.filter(isReactionStep)
      this.redoStack = this.redoStack.filter(isReactionStep)
      this.todoFocus = null
      if (this.tool !== 'hand') {
        this.tool = 'select'
      }
    }
    this.notify()
  }

  /** Who is on the board: the person themselves first, then the others. */
  setPeople(me: Person, others: readonly Person[]) {
    this.me = me
    this.people = [me, ...others.filter((other) => other.id !== me.id)]
    this.cursors = new Map()
    this.remoteSelections = new Map()
    this.notify()
  }

  personJoined(person: Person) {
    this.people = [
      ...this.people.filter((other) => other.id !== person.id),
      person,
    ]
    this.notify()
  }

  personLeft(id: string) {
    if (this.following === id) {
      this.stopFollowing()
    }
    this.people = this.people.filter((person) => person.id !== id)
    const views = new Map(this.views)
    views.delete(id)
    this.views = views
    if (this.followers.has(id)) {
      const followers = new Set(this.followers)
      followers.delete(id)
      this.followers = followers
    }
    // What they moved and did not store goes back to how it is stored.
    const theirs = this.moved.get(id)
    this.moved.delete(id)
    if (theirs !== undefined) {
      const back: ElementChange[] = []
      for (const [elementId, stored] of theirs) {
        const current = this.elements.get(elementId)
        if (current !== undefined && !this.isInStep(elementId)) {
          const after = { ...stored, version: current.version } as BoardElement
          this.elements.set(elementId, after)
          back.push({ id: elementId, before: current, after })
        }
      }
      if (back.length > 0) {
        this.ordered = null
        this.report(back, 'remote')
      }
    }
    const cursors = new Map(this.cursors)
    cursors.delete(id)
    this.cursors = cursors
    const selections = new Map(this.remoteSelections)
    selections.delete(id)
    this.remoteSelections = selections
    this.notify()
  }

  /** Somebody hid their pointer, while they take an anonymous dot. */
  cursorHidden(id: string) {
    if (!this.cursors.has(id)) {
      return
    }
    const cursors = new Map(this.cursors)
    cursors.delete(id)
    this.cursors = cursors
    this.notify()
  }

  cursorMoved(id: string, point: Point, at: number) {
    const cursors = new Map(this.cursors)
    cursors.set(id, { ...point, at })
    this.cursors = cursors
    this.notify()
  }

  remoteSelected(id: string, ids: readonly string[]) {
    const selections = new Map(this.remoteSelections)
    if (ids.length === 0) {
      selections.delete(id)
    } else {
      selections.set(id, ids)
    }
    this.remoteSelections = selections
    this.notify()
  }

  // ---- Reactions --------------------------------------------------------------------

  /**
   * The person gives a reaction to a note or takes it back. One step of its own
   * in the history; every role may do it.
   */
  react(element: string, emoji: Reaction, on: boolean) {
    // Guests react, too (#308).
    if (
      this.me === null ||
      this.elements.get(element)?.type !== 'note' ||
      this.hasReacted(element, emoji) === on
    ) {
      return
    }
    const known = this.reactions.get(element)
    if (on && !known?.has(emoji) && (known?.size ?? 0) >= MAX_REACTIONS) {
      this.announce(
        currentMessages().board.announce.tooManyReactions(MAX_REACTIONS),
      )
      return
    }
    this.setOwnReaction(element, emoji, on)
    this.undoStack.push({ reaction: { element, emoji, on } })
    if (this.undoStack.length > HISTORY_LIMIT) {
      this.undoStack.shift()
    }
    this.redoStack = []
    this.notify()
  }

  /** Gives a reaction or takes it back, shows it at once and has it sent. */
  private setOwnReaction(element: string, emoji: Reaction, on: boolean) {
    const me = this.me
    if (me === null) {
      return
    }
    const others = (this.reactions.get(element)?.get(emoji) ?? []).filter(
      (person) => person.accountId !== me.accountId,
    )
    this.putReaction(
      element,
      emoji,
      on ? [...others, { accountId: me.accountId, name: me.name }] : others,
    )
    this.listener?.reacted?.(element, emoji, on)
  }

  /** A note was duplicated: the copy shows the reactions of the original, and the server is told. */
  copiedNote(original: string, copy: string) {
    this.copies.set(copy, original)
    const known = this.reactions.get(original)
    if (known !== undefined) {
      this.reactions.set(copy, new Map(known))
    }
  }

  /** The note a new note was duplicated from, once: it is sent with the note's first change. */
  takeCopyOf(id: string): string | undefined {
    const original = this.copies.get(id)
    this.copies.delete(id)
    return original
  }

  /** The comments on an element, in the order they were written. */
  commentsOn(id: string): readonly BoardComment[] {
    return this.comments.get(id) ?? NO_COMMENTS
  }

  /** Shows the comments of an element, or closes them with null. */
  showComments(id: string | null) {
    if (this.commentsOf === id) {
      return
    }
    this.commentsOf = id
    // One panel at a time at the right edge.
    if (id !== null) {
      this.chatOpen = false
      this.assistantOpen = false
    }
    this.notify()
  }

  /** Takes what the server says about the assistant on this board. */
  setAssistant(assistant: AssistantAvailability | null) {
    this.assistant = assistant
    if (assistant === null || !(assistant.available || assistant.setUp)) {
      this.assistantOpen = false
    }
    this.notify()
  }

  /** Whether people voted on this board in some way: with dots, reactions, the sliders of a mood meter or a poll. */
  get hasVotes(): boolean {
    for (const emoji of this.reactions.values()) {
      for (const people of emoji.values()) {
        if (people.length > 0) {
          return true
        }
      }
    }
    return this.everything().some(
      (element) =>
        element.type === 'dot' ||
        (element.type === 'mood' && element.data.votes.length > 0) ||
        (element.type === 'poll' && element.data.votes.length > 0) ||
        (element.type === 'ranking' && element.data.ranks.length > 0),
    )
  }

  /**
   * Opens the panel of the assistant with one of its requests to tap, which it
   * sends once it can (#360: the results document from the board's menu).
   */
  askAssistant(kind: SuggestedKind) {
    this.assistantAsk = kind
    this.showAssistant(true)
    this.notify()
  }

  /** Takes the request that `askAssistant` left for the panel. */
  takeAssistantAsk(): SuggestedKind | null {
    const kind = this.assistantAsk
    this.assistantAsk = null
    return kind
  }

  /** Opens the panel of the assistant, closing the chat and the comments, or closes it. */
  showAssistant(open: boolean) {
    if (this.assistantOpen === open) {
      return
    }
    this.assistantOpen = open
    if (open) {
      this.assistantWaiting = false
      this.commentsOf = null
      this.chatOpen = false
    }
    this.notify()
  }

  /** Opens the chat, closing the comments, or closes it. */
  showChat(open: boolean) {
    if (this.chatOpen === open) {
      return
    }
    this.chatOpen = open
    if (open) {
      this.commentsOf = null
      this.assistantOpen = false
      this.chatUnread = 0
    }
    this.notify()
    if (open) {
      this.listener?.chatOpened?.()
    }
  }

  /** Messages written just now, by anybody. Those of others count as unread while the chat is closed. */
  applyChat(messages: readonly ChatMessage[]) {
    const known = new Set(this.chatMessages.map((message) => message.id))
    const fresh = messages.filter(
      (message) => !known.has(message.id) && !isMine(message, this.me),
    )
    this.chatMessages = mergeMessages(this.chatMessages, messages)
    if (!this.chatOpen) {
      this.chatUnread += fresh.length
    }
    if (fresh.length > 0) {
      // Who wrote, not what: the panel may be closed, and the text may be long.
      this.announce(
        currentMessages().chat.arrived(fresh[fresh.length - 1].name),
      )
    } else {
      this.notify()
    }
  }

  /** A page of messages: the newest when before is null, else those older than that message. */
  applyChatPage(
    before: string | null,
    messages: readonly ChatMessage[],
    more: boolean,
  ) {
    if (before === null) {
      // The newest page replaces what was loaded; what arrived after it stays.
      const newest = messages.at(-1)?.at ?? -Infinity
      this.chatMessages = mergeMessages(
        this.chatMessages.filter((message) => message.at > newest),
        messages,
      )
      this.chatMore = more
      this.chatLoaded = true
    } else {
      this.chatMessages = mergeMessages(this.chatMessages, messages)
      this.chatMore = more
    }
    this.chatLoading = false
    this.notify()
  }

  /** A page of messages was asked for. */
  loadingChat() {
    this.chatLoading = true
    this.notify()
  }

  /** A message was deleted. */
  removeChat(id: string) {
    this.chatMessages = this.chatMessages.filter((message) => message.id !== id)
    this.notify()
  }

  /** How many messages of others came while the person was away, after connecting. */
  setChatUnread(count: number) {
    if (this.chatOpen) {
      return
    }
    this.chatUnread = count
    this.notify()
  }

  /** All comments as the server has them, after connecting. */
  resetComments(comments: readonly BoardComment[]) {
    this.comments = new Map()
    this.putComments(comments)
    this.notify()
  }

  /** The comments on these elements, all of them, as the server has them. */
  applyComments(
    elements: readonly string[],
    comments: readonly BoardComment[],
  ) {
    for (const element of elements) {
      this.comments.delete(element)
    }
    this.putComments(comments)
    this.notify()
  }

  private putComments(comments: readonly BoardComment[]) {
    for (const comment of comments) {
      this.comments.set(comment.element, [
        ...(this.comments.get(comment.element) ?? []),
        comment,
      ])
    }
  }

  /** All reactions as the server has them, after connecting. */
  resetReactions(
    reactions: readonly {
      element: string
      emoji: Reaction
      people: readonly Reactor[]
    }[],
  ) {
    this.reactions = new Map()
    for (const reaction of reactions) {
      this.putReaction(reaction.element, reaction.emoji, reaction.people)
    }
    this.notify()
  }

  /**
   * The people behind one emoji on one note, as the server has them. With
   * `own`, the person's reaction is still on its way: it is shown as given
   * (true) or taken back (false), whatever the list says.
   */
  applyReactions(
    element: string,
    emoji: Reaction,
    people: readonly Reactor[],
    own?: boolean,
  ) {
    const me = this.me
    let next = people
    if (own !== undefined && me !== null) {
      next = people.filter((person) => person.accountId !== me.accountId)
      if (own) {
        next = [
          ...next,
          people.find((person) => person.accountId === me.accountId) ?? {
            accountId: me.accountId,
            name: me.name,
          },
        ]
      }
    }
    this.putReaction(element, emoji, next)
    this.notify()
  }

  private putReaction(
    element: string,
    emoji: Reaction,
    people: readonly Reactor[],
  ) {
    const known = new Map(this.reactions.get(element))
    if (people.length === 0) {
      known.delete(emoji)
    } else {
      known.set(emoji, people)
    }
    if (known.size === 0) {
      this.reactions.delete(element)
    } else {
      this.reactions.set(element, known)
    }
  }

  // ---- Note inboxes ------------------------------------------------------------------

  /** The link of an open inbox and when it closes, or null while it is closed. */
  inboxOf(element: string): OpenInbox | null {
    return this.inboxes.get(element) ?? null
  }

  /** The server sent every open inbox of the board, on joining. */
  setInboxes(inboxes: readonly ({ element: string } & OpenInbox)[]) {
    this.inboxes = new Map(
      inboxes.map(({ element, url, closesAt }) => [element, { url, closesAt }]),
    )
    this.notify()
  }

  /** The server sent that an inbox opened, with its link, or closed for null. */
  setInbox(element: string, open: OpenInbox | null) {
    const next = new Map(this.inboxes)
    if (open === null) {
      next.delete(element)
    } else {
      next.set(element, open)
    }
    this.inboxes = next
    this.notify()
  }

  // ---- Parking lots ------------------------------------------------------------------

  /** The people parked in a lot, the first first. */
  parkedIn(id: string): readonly Parked[] {
    return this.parkings.get(id) ?? []
  }

  /** The lot the person is parked in, or null. */
  get myLot(): string | null {
    const me = this.me?.accountId
    for (const [lot, people] of this.parkings) {
      if (people.some((person) => person.accountId === me)) {
        return lot
      }
    }
    return null
  }

  /** The person on the board with this account, the first of their tabs, or undefined if they are away. */
  present(accountId: string): Person | undefined {
    return this.people.find((person) => person.accountId === accountId)
  }

  /** How many different people are on the board, and how many of them are parked in the lot. */
  lotCount(id: string): LotCount {
    const here = new Set(this.people.map((person) => person.accountId))
    const done = this.parkedIn(id).filter((person) =>
      here.has(person.accountId),
    ).length
    return { done, total: here.size }
  }

  /**
   * The person parks their cursor in a lot, which takes it out of any other
   * lot, or takes it out again. Every role may; it is no step in the history.
   */
  park(element: string, on: boolean) {
    // Reactions and parking belong to accounts; guests have none.
    if (this.isGuest) {
      return
    }
    const me = this.me
    if (
      me === null ||
      this.elements.get(element)?.type !== 'parking' ||
      (this.myLot === element) === on
    ) {
      return
    }
    this.placeOwnParking({ element, on })
    this.listener?.parked?.(element, on)
    this.notify()
  }

  /** Editors and the owner take everybody out of a lot. It is no step in the history. */
  unparkAll(element: string) {
    // Reactions and parking belong to accounts; guests have none.
    if (this.isGuest) {
      return
    }
    if (
      !this.canEdit ||
      this.elements.get(element)?.type !== 'parking' ||
      this.parkedIn(element).length === 0
    ) {
      return
    }
    this.parkings.delete(element)
    this.listener?.unparkedAll?.(element)
    this.notify()
  }

  /** Every lot as the server has it, after connecting; `own` is the person's parking on its way. */
  resetParkings(
    lots: readonly { element: string; people: readonly Parked[] }[],
    own?: OwnParking,
  ) {
    this.parkings = new Map()
    for (const lot of lots) {
      this.putParking(lot.element, lot.people)
    }
    if (own !== undefined) {
      this.placeOwnParking(own)
    }
    this.notify()
  }

  /**
   * The people in one lot, as the server has them. With `own`, the person's
   * parking is still on its way: it is shown as it will be, whatever the list says.
   */
  applyParking(element: string, people: readonly Parked[], own?: OwnParking) {
    const me = this.me
    let next = people
    if (own !== undefined && me !== null) {
      next = people.filter((person) => person.accountId !== me.accountId)
      if (own.on && own.element === element) {
        next = [...next, { accountId: me.accountId, name: me.name }]
      }
    }
    this.putParking(element, next)
    this.notify()
  }

  /** Shows the person parked in a lot and in no other, or in none. */
  private placeOwnParking(own: OwnParking) {
    const me = this.me
    if (me === null) {
      return
    }
    for (const [lot, people] of [...this.parkings]) {
      this.putParking(
        lot,
        people.filter((person) => person.accountId !== me.accountId),
      )
    }
    if (own.on) {
      this.putParking(own.element, [
        ...this.parkedIn(own.element),
        { accountId: me.accountId, name: me.name },
      ])
    }
  }

  private putParking(element: string, people: readonly Parked[]) {
    if (people.length === 0) {
      this.parkings.delete(element)
    } else {
      this.parkings.set(element, people)
    }
  }

  /** Tells React that something changed. Called by everything above. */
  notify() {
    this.letGoOfHidden()
    this.revision++
    this.listeners.forEach((listener) => listener())
  }
}

/** Whether two elements look the same: type, place in the order and data. */
function sameContent(a: BoardElement, b: BoardElement): boolean {
  return (
    a.type === b.type &&
    a.z === b.z &&
    JSON.stringify(a.data) === JSON.stringify(b.data)
  )
}
