/**
 * What a person does to the board apart from gestures with the pointer:
 * placing elements, and everything the bar at the selection and the keys offer.
 */

import {
  boundsOf,
  centerOf,
  dockPoint,
  facingSide,
  frameOf,
  grown,
  grownToFitText,
  intersects,
  moved,
  sideNormal,
  union,
  type Box,
  type Point,
  type Scene,
} from './geometry'
import {
  hasText,
  isLocked,
  withLock,
  isAttachable,
  EMOJI_SIZE,
  ICON_SIZE,
  DEFAULT_NOTE_SIZE,
  OPPOSITE,
  INBOX_LABEL_MAX,
  PARKING_LABEL_MAX,
  isLabelled,
  PARKING_SIZE,
  SHAPE_SIZE,
  TEXT_WIDTH,
  TODO_WIDTH,
  newId,
  dashOf,
  headOf,
  LINE_WIDTHS,
  routeOf,
  withColor,
  type AttachableElement,
  type BoardElement,
  type BoxElement,
  type FillOpacity,
  type EmojiElement,
  type IconElement,
  type InkColor,
  type LineElement,
  type HeadKind,
  type LineDash,
  type LineEndName,
  type LineRoute,
  type LineWidth,
  type NoteColor,
  type NoteElement,
  type ShapeColor,
  type ShapeElement,
  type ShapeKind,
  type Side,
  type TextElement,
  type TodoElement,
  type TextSize,
  TIMER_SECONDS,
  TIMER_SIZE,
  type TimerElement,
  LINE_LABEL_MAX,
} from './model'
import { currentMessages, translated } from '@/i18n'

import { newTodoData } from './todo'
import {
  inkedNotes,
  setCarrying,
  settleStrokes,
  strokeIds,
  withInk,
  withoutCarried,
} from './ink'
import { BEFORE_ANY_CHOICE, type LineStyle } from './lineStyle'
import { copiedTopics, relayoutAround, typeTopicText } from './mindmapActions'
import { regrouped } from './groups'
import { newParking } from './parking'
import { INBOX_SIZE, newInbox } from './inbox'
import { describeElement, readingOrder } from './reading'
import { ROOM_NAME_MAX } from './roomLayout'
import { snapPoint } from './snapping'
import { MAX_ZOOM, MIN_ZOOM, type BoardStore } from './store'
import { copiedCell } from './tableLayout'
import { copiedDate } from './timelineLayout'

/** How far a copy lies from what it was copied from. */
const COPY_OFFSET = 24

/** Moves the top left corner of something being placed, such as onto the grid. */
export type PlaceSnap = (corner: Point) => Point

/** Where placed elements go while the person snaps to the grid and the board shows it; nothing otherwise. */
export function gridPlacement(store: BoardStore): PlaceSnap | undefined {
  if (!store.snapToGrid || store.background !== 'grid') {
    return undefined
  }
  return (corner) =>
    snapPoint(corner, [], { grid: true, elements: false, tolerance: 0 }).point
}

export function cornerAt(corner: Point, snap: PlaceSnap | undefined): Point {
  const rounded = { x: Math.round(corner.x), y: Math.round(corner.y) }
  return snap === undefined ? rounded : snap(rounded)
}

export function newNote(
  center: Point,
  color: NoteColor,
  z: number,
  snap?: PlaceSnap,
  size: { w: number; h: number } = {
    w: DEFAULT_NOTE_SIZE,
    h: DEFAULT_NOTE_SIZE,
  },
): NoteElement {
  const corner = cornerAt(
    { x: center.x - size.w / 2, y: center.y - size.h / 2 },
    snap,
  )
  return {
    id: newId(),
    type: 'note',
    z,
    version: 0,
    data: {
      ...corner,
      w: size.w,
      h: size.h,
      color,
      text: '',
    },
  }
}

export function newShape(
  box: { x: number; y: number; w: number; h: number },
  shape: ShapeKind,
  z: number,
): ShapeElement {
  return {
    id: newId(),
    type: 'shape',
    z,
    version: 0,
    data: {
      ...box,
      shape,
      color: 'ink',
      fill: false,
      fillOpacity: 100,
      text: '',
    },
  }
}

export function newIcon(
  center: Point,
  icon: string,
  color: ShapeColor,
  z: number,
  snap?: PlaceSnap,
): IconElement {
  const corner = cornerAt(
    { x: center.x - ICON_SIZE / 2, y: center.y - ICON_SIZE / 2 },
    snap,
  )
  return {
    id: newId(),
    type: 'icon',
    z,
    version: 0,
    data: { ...corner, w: ICON_SIZE, h: ICON_SIZE, icon, color },
  }
}

/** Puts the icon chosen in the picker on the board, in the picker's colour, and selects it. */
export function placeIcon(
  store: BoardStore,
  center: Point,
  snap?: PlaceSnap,
  from: PlacedFrom = 'board',
): boolean {
  const name = store.iconName
  if (!store.canEdit || name === null) {
    return false
  }
  const icon = newIcon(center, name, store.iconChoice.color, store.top(), snap)
  store.run(() => store.set(icon))
  store.usedIcon(name)
  afterPlacing(store, icon.id, from)
  return true
}

export function newEmoji(
  center: Point,
  emoji: string,
  z: number,
  snap?: PlaceSnap,
): EmojiElement {
  const corner = cornerAt(
    { x: center.x - EMOJI_SIZE / 2, y: center.y - EMOJI_SIZE / 2 },
    snap,
  )
  return {
    id: newId(),
    type: 'emoji',
    z,
    version: 0,
    data: { ...corner, w: EMOJI_SIZE, h: EMOJI_SIZE, emoji },
  }
}

/** Puts the emoji chosen in the picker on the board and selects it. */
export function placeEmoji(
  store: BoardStore,
  center: Point,
  snap?: PlaceSnap,
  from: PlacedFrom = 'board',
): boolean {
  const chosen = store.emojiChosen
  if (!store.canEdit || chosen === null) {
    return false
  }
  const element = newEmoji(center, chosen.emoji, store.top(), snap)
  store.run(() => store.set(element))
  store.usedEmoji(chosen.base)
  afterPlacing(store, element.id, from)
  return true
}

/** Puts what was chosen last in the picker of emoji and icons on the board. */
export function placeGlyph(
  store: BoardStore,
  center: Point,
  snap?: PlaceSnap,
): boolean {
  return store.emojiChosen !== null
    ? placeEmoji(store, center, snap)
    : placeIcon(store, center, snap)
}

/** A new countdown of five minutes without a label, centred on `center`. */
export function newTimer(
  center: Point,
  z: number,
  snap?: PlaceSnap,
): TimerElement {
  const corner = cornerAt(
    { x: center.x - TIMER_SIZE.w / 2, y: center.y - TIMER_SIZE.h / 2 },
    snap,
  )
  return {
    id: newId(),
    type: 'timer',
    z,
    version: 0,
    data: {
      ...corner,
      ...TIMER_SIZE,
      label: '',
      color: 'white',
      mode: 'countdown',
      seconds: TIMER_SECONDS,
    },
  }
}

/** Puts a new timer on the board and selects it. */
export function placeTimer(
  store: BoardStore,
  center: Point,
  snap?: PlaceSnap,
): boolean {
  if (!store.canEdit) {
    return false
  }
  const timer = newTimer(center, store.top(), snap)
  store.run(() => store.set(timer))
  store.select([timer.id])
  store.setTool('select')
  return true
}

export function newText(at: Point, z: number, snap?: PlaceSnap): TextElement {
  return {
    id: newId(),
    type: 'text',
    z,
    version: 0,
    data: {
      ...cornerAt(at, snap),
      w: TEXT_WIDTH,
      color: 'ink',
      size: 'm',
      text: '',
    },
  }
}

export function newLine(
  from: LineElement['data']['from'],
  z: number,
  style: LineStyle = BEFORE_ANY_CHOICE,
): LineElement {
  return {
    id: newId(),
    type: 'line',
    z,
    version: 0,
    data: {
      from,
      to: { x: from.x, y: from.y },
      color: 'ink',
      width: LINE_WIDTHS[style.width],
      startHead: style.start !== 'none',
      endHead: style.end !== 'none',
      ...(style.start !== 'none' && { startKind: style.start }),
      ...(style.end !== 'none' && { endKind: style.end }),
      dash: style.dash,
      route: style.route,
    },
  }
}

/**
 * Where an element is placed from: a click or tap on the board with the tool,
 * or a drag out of the tool's flyout. From a flyout the tool and with it the
 * flyout stay, and the new element is not selected, so that the next one can
 * be dragged out at once.
 */
export type PlacedFrom = 'board' | 'flyout'

/** After placing: selects the element and puts the tool down, unless it came from a flyout. */
function afterPlacing(store: BoardStore, id: string, from: PlacedFrom) {
  if (from === 'flyout') {
    store.select([])
    return
  }
  store.select([id])
  store.setTool('select')
}

/** Puts a sticky note on the board and opens it for typing (not when dragged out of the flyout). */
export function placeNote(
  store: BoardStore,
  center: Point,
  color: NoteColor,
  snap?: PlaceSnap,
  from: PlacedFrom = 'board',
) {
  if (!store.canEdit) {
    return
  }
  const note = newNote(center, color, store.top(), snap, store.newNoteSize())
  store.run(() => store.set(note))
  afterPlacing(store, note.id, from)
  if (from === 'board') {
    store.startEditing(note.id)
  }
}

/** Puts a closed note inbox of the standard size on the board, its middle at the point. */
export function placeInbox(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const inbox = newInbox(
    cornerAt(
      { x: center.x - INBOX_SIZE.w / 2, y: center.y - INBOX_SIZE.h / 2 },
      snap,
    ),
    store.top(),
  )
  store.run(() => store.set(inbox))
  store.select([inbox.id])
  store.setTool('select')
}

/** Puts a parking lot of the standard size on the board, its middle at the point. */
export function placeParking(
  store: BoardStore,
  center: Point,
  snap?: PlaceSnap,
) {
  if (!store.canEdit) {
    return
  }
  const lot = newParking(
    cornerAt(
      { x: center.x - PARKING_SIZE.w / 2, y: center.y - PARKING_SIZE.h / 2 },
      snap,
    ),
    store.top(),
  )
  store.run(() => store.set(lot))
  store.select([lot.id])
  store.setTool('select')
}

/** Puts a new to-do list on the board, yellow with one empty entry, and opens that entry for typing. */
export function placeTodo(store: BoardStore, at: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const entry = newId()
  const corner = cornerAt(at, snap)
  const list: TodoElement = {
    id: newId(),
    type: 'todo',
    z: store.top(),
    version: 0,
    data: newTodoData(corner.x, corner.y, TODO_WIDTH, entry),
  }
  store.run(() => store.set(list))
  store.select([list.id])
  store.setTool('select')
  store.startEditingTodo(list.id, entry)
}

/** Puts a shape of the standard size on the board. */
export function placeShape(
  store: BoardStore,
  center: Point,
  kind: ShapeKind,
  snap?: PlaceSnap,
  from: PlacedFrom = 'board',
) {
  if (!store.canEdit) {
    return
  }
  const size = SHAPE_SIZE[kind]
  const shape = newShape(
    {
      ...cornerAt({ x: center.x - size.w / 2, y: center.y - size.h / 2 }, snap),
      ...size,
    },
    kind,
    store.top(),
  )
  store.run(() => store.set(shape))
  afterPlacing(store, shape.id, from)
}

// ---- Connected copies -----------------------------------------------------------------

/** How far beside an element a copy from a click lies. */
const BESIDE = 80
/** The room a copy from a click keeps from other elements. */
const ROOM = 12
/** The space between a copy and the one it moves on past. */
const MOVE_ON_GAP = 40
const MOVE_ON_TRIES = 20

/** The element again, without its text: the same kind, colour and size, upright and in no group. */
export function blankCopy<T extends BoxElement>(element: T, z: number): T {
  const data = withLock(
    {
      ...element,
      data: hasText(element)
        ? { ...element.data, text: '' }
        : { ...element.data },
    },
    false,
  ).data
  delete data.group
  delete data.rotation
  return { ...element, id: newId(), z, version: 0, data } as T
}

/**
 * What a connected copy of `source` starts as: the element again without its
 * text, or for an image, a timer or a to-do list a sticky note in the colour
 * chosen last, because a second copy of the same picture, clock or list is
 * rarely what is wanted.
 */
export function connectedBlank(
  source: AttachableElement,
  z: number,
  noteColor: NoteColor,
  noteSize?: { w: number; h: number },
): BoxElement {
  return source.type === 'image' ||
    source.type === 'video' ||
    source.type === 'link' ||
    source.type === 'timer' ||
    source.type === 'todo'
    ? newNote({ x: 0, y: 0 }, noteColor, z, undefined, noteSize)
    : blankCopy(source, z)
}

/** The copy moved so that the middle of the side opposite `side` lies at `at`. */
export function placedAt<T extends BoxElement>(
  copy: T,
  side: Side,
  at: Point,
  store: BoardStore,
): T {
  const dock = dockPoint(copy, OPPOSITE[side], store.scene)
  return moved(copy, at.x - dock.x, at.y - dock.y)
}

/**
 * The copy beside the side of its source. Where that place is taken, it moves
 * on below (for left and right) or to the right (for top and bottom).
 */
function besideSource<T extends BoxElement>(
  copy: T,
  source: AttachableElement,
  side: Side,
  store: BoardStore,
): T {
  const dock = dockPoint(source, side, store.scene)
  const out = sideNormal(source, side)
  let placed = placedAt(
    copy,
    side,
    { x: dock.x + out.x * BESIDE, y: dock.y + out.y * BESIDE },
    store,
  )
  const others = store
    .all()
    .filter(isAttachable)
    .map((element) => boundsOf(element, store.scene))
  for (let i = 0; i < MOVE_ON_TRIES; i++) {
    const bounds = boundsOf(placed, store.scene)
    const room = grown(bounds, ROOM)
    if (!others.some((other) => intersects(other, room))) {
      break
    }
    placed =
      side === 'left' || side === 'right'
        ? moved(placed, 0, bounds.h + MOVE_ON_GAP)
        : moved(placed, bounds.w + MOVE_ON_GAP, 0)
  }
  return placed
}

/**
 * Places an empty copy of `source` at the end of an arrow from its `side`, the
 * arrow docked at the copy's opposite side, and opens the copy for typing.
 * With `at` the copy lies there, as after a drag; without, it lies beside the
 * source, as after a click. `line` is the arrow drawn so far, if there is one.
 * Everything up to the end of typing is one step.
 */
export function connectedCopy(
  store: BoardStore,
  source: AttachableElement,
  side: Side,
  at: Point | null,
  line?: LineElement,
) {
  if (!store.canEdit) {
    return
  }
  const blank = connectedBlank(
    source,
    store.top(),
    store.noteColor,
    store.newNoteSize(),
  )
  const copy =
    at === null
      ? besideSource(blank, source, side, store)
      : placedAt(blank, side, at, store)
  const opposite = OPPOSITE[side]
  const end = dockPoint(copy, opposite, store.scene)
  const start = dockPoint(source, side, store.scene)
  const drawn =
    line ??
    newLine(
      { x: start.x, y: start.y, element: source.id, side },
      copy.z + 1,
      store.lineStyle,
    )
  const arrow: LineElement = {
    ...drawn,
    data: {
      ...drawn.data,
      to: { x: end.x, y: end.y, element: copy.id, side: opposite },
    },
  }
  if (hasText(copy)) {
    store.startEditing(copy.id, copy, [arrow.id])
    store.set(arrow)
  } else {
    // Nothing to type: the copy and its arrow are the whole step.
    store.run(() => {
      store.set(copy)
      store.set(arrow)
    })
  }
  store.select([copy.id])
  store.setTool('select')
}

/** The selected elements arrows dock to, in the order they were selected. */
function connectable(store: BoardStore): AttachableElement[] {
  return store.selected().filter(isAttachable)
}

/** Whether "Connect with arrows" has something to connect. */
export function canConnect(store: BoardStore): boolean {
  return store.canEdit && connectable(store).length >= 2
}

/**
 * Draws an arrow from each selected element arrows dock to, to the next one in
 * the order of selecting, docked at the sides that face each other. One step;
 * the arrows are selected afterwards.
 */
export function connectSelection(store: BoardStore) {
  const chain = connectable(store)
  if (!store.canEdit || chain.length < 2) {
    return
  }
  const lines: LineElement[] = []
  let z = store.top()
  for (let i = 1; i < chain.length; i++) {
    const from = chain[i - 1]
    const to = chain[i]
    const fromSide = facingSide(
      from,
      centerOf(frameOf(to, store.scene)),
      store.scene,
    )
    const toSide = facingSide(
      to,
      centerOf(frameOf(from, store.scene)),
      store.scene,
    )
    const start = dockPoint(from, fromSide, store.scene)
    const end = dockPoint(to, toSide, store.scene)
    z += 1
    const line = newLine(
      { x: start.x, y: start.y, element: from.id, side: fromSide },
      z,
      store.lineStyle,
    )
    lines.push({
      ...line,
      data: {
        ...line.data,
        to: { x: end.x, y: end.y, element: to.id, side: toSide },
      },
    })
  }
  store.run(() => lines.forEach((line) => store.set(line)))
  store.select(lines.map((line) => line.id))
  store.announce(currentMessages().board.announce.connected(lines.length))
}

/** Alt+Shift with an arrow key: the connected copy on that side of the one selected element. */
export function connectedCopyTowards(store: BoardStore, side: Side): boolean {
  const selected = store.selected()
  if (!store.canEdit || selected.length !== 1) {
    return false
  }
  const source = selected[0]
  if (!isAttachable(source) || isLocked(source)) {
    return false
  }
  connectedCopy(store, source, side, null)
  return true
}

export function deleteSelection(store: BoardStore) {
  if (!store.canEdit || store.selection.length === 0) {
    return
  }
  // Locked elements stay; the ink of a note goes with it, and the branch of a topic.
  const ids = unlocked(store.selected()).map((element) => element.id)
  if (ids.length === 0) {
    store.announce(currentMessages().board.announce.locked)
    return
  }
  const going = unlocked(
    withInk(unlocked(store.selected()), store.everything(), store.scene),
  ).map((element) => element.id)
  const forest = store.forest()
  store.run(() => {
    store.removeWithLines(going)
    relayoutAround(store, forest, going)
  })
  store.announce(currentMessages().board.announce.deleted(ids.length))
}

/** Copies the selection beside itself. Lines between copied elements connect the copies. */
export function duplicateSelection(store: BoardStore) {
  const selected = inBoardOrder(store)
  if (!store.canEdit || selected.length === 0) {
    return
  }
  // The ink of a note is copied onto the copy of the note, and the branch of a topic with it.
  const originals = withInk(selected, store.everything(), store.scene)
  const forest = store.forest()
  const ids = new Map(originals.map((element) => [element.id, newId()]))
  const end = (lineEnd: LineElement['data']['from']) =>
    lineEnd.element !== undefined && ids.has(lineEnd.element)
      ? { ...lineEnd, element: ids.get(lineEnd.element) }
      : lineEnd
  const top = store.top()
  const made = originals.map((element, index) => {
    const copy = {
      ...withLock(moved(element, COPY_OFFSET, COPY_OFFSET), false),
      id: ids.get(element.id)!,
      z: top + index,
      version: 0,
    }
    if (
      copy.type === 'pen' &&
      copy.data.note !== undefined &&
      ids.has(copy.data.note)
    ) {
      return { ...copy, data: { ...copy.data, note: ids.get(copy.data.note) } }
    }
    if (copy.type === 'note') {
      return copiedDate(copiedCell(copy, ids), ids)
    }
    return copy.type === 'line'
      ? {
          ...copy,
          data: {
            ...copy.data,
            from: end(copy.data.from),
            to: end(copy.data.to),
          },
        }
      : copy
  })
  // Copied groups form groups of their own.
  const copies = regrouped(
    copiedTopics(forest, originals, made as BoardElement[], ids),
  )
  // A copied note takes its reactions along. The server copies them; until it
  // says so, they are shown here.
  originals.forEach((element) => {
    if (element.type === 'note') {
      store.copiedNote(element.id, ids.get(element.id)!)
    }
  })
  store.run(() => {
    copies.forEach((copy) => store.set(copy))
    relayoutAround(
      store,
      store.forest(),
      copies.filter((copy) => copy.type === 'topic').map((copy) => copy.id),
    )
  })
  store.select(selected.map((element) => ids.get(element.id)!))
}

function inBoardOrder(store: BoardStore): BoardElement[] {
  const selected = new Set(store.selection)
  return store.all().filter((element) => selected.has(element.id))
}

export function bringToFront(store: BoardStore) {
  const selected = unlocked(inBoardOrder(store))
  if (!store.canEdit || selected.length === 0) {
    return
  }
  const top = store.top()
  store.run(() =>
    selected.forEach((element, index) =>
      store.set({ ...element, z: top + index }),
    ),
  )
}

export function sendToBack(store: BoardStore) {
  const selected = unlocked(inBoardOrder(store))
  if (!store.canEdit || selected.length === 0) {
    return
  }
  const bottom = store.bottom() - selected.length + 1
  store.run(() =>
    selected.forEach((element, index) =>
      store.set({ ...element, z: bottom + index }),
    ),
  )
}

// ---- The keys on the board ------------------------------------------------------------

/**
 * Moves the focus of the keys to the next element in reading order, or with
 * `forward` false to the previous one, and says where it is. Before the first
 * element and past the last the focus leaves the elements, and false says that
 * Tab may go on from the board: forwards past the last element, backwards when
 * no element had the focus. The selection stays as it is: Space changes it.
 */
export function moveKeyboardFocus(
  store: BoardStore,
  forward: boolean,
): boolean {
  const order = readingOrder(store.all(), store.scene)
  const at =
    store.keyboardFocus === null
      ? -1
      : order.findIndex((element) => element.id === store.keyboardFocus)
  if (at === -1 && !forward) {
    return false
  }
  const next = forward ? at + 1 : at - 1
  const element = order[next]
  if (element === undefined) {
    store.setKeyboardFocus(null)
    return !forward
  }
  store.setKeyboardFocus(element.id)
  const selected = store.selection.includes(element.id)
  store.announce(
    currentMessages().board.announce.focus(
      describeElement(
        element,
        store.scene,
        inkedNotes(store.all(), store.scene),
        store.forest(),
        store.all(),
      ),
      next + 1,
      order.length,
      selected,
    ),
  )
  return true
}

/** Adds the element with the focus of the keys to the selection, or takes it out, and says so. */
export function toggleKeyboardFocus(store: BoardStore): boolean {
  const id = store.keyboardFocus
  if (id === null) {
    return false
  }
  const adding = !store.selection.includes(id)
  store.select(
    adding
      ? [...store.selection, id]
      : store.selection.filter((other) => other !== id),
  )
  const count = store.selection.length
  store.announce(
    adding
      ? currentMessages().board.announce.selected(count)
      : currentMessages().board.announce.notSelected(count),
  )
  return true
}

// ---- Aligning and distributing ------------------------------------------------------

/** Where `alignSelection` puts the elements: an edge or a centre of the box around them. */
export type AlignEdge =
  'left' | 'centerX' | 'right' | 'top' | 'centerY' | 'bottom'

export type Axis = 'x' | 'y'

/** What is said once the elements are aligned. */
const ALIGNED: Record<AlignEdge, string> = translated(
  (texts) => texts.board.announce.aligned,
)

/**
 * The elements that aligning and distributing move. A line attached to an
 * element at either end follows that element instead, and a topic of a mind map
 * other than its centre keeps the place the layout gives it.
 */
export function participants(
  elements: readonly BoardElement[],
  scene?: Scene,
): BoardElement[] {
  return elements.filter(
    (element) =>
      (element.type !== 'line' ||
        (element.data.from.element === undefined &&
          element.data.to.element === undefined)) &&
      !(
        element.type === 'topic' &&
        element.data.parent !== undefined &&
        scene?.(element.data.parent)?.type === 'topic'
      ),
  )
}

function along(element: BoardElement, axis: Axis, by: number): BoardElement {
  return axis === 'x' ? moved(element, by, 0) : moved(element, 0, by)
}

/** Where a box starts and how long it is along an axis. */
function extent(box: Box, axis: Axis): { start: number; size: number } {
  return axis === 'x'
    ? { start: box.x, size: box.w }
    : { start: box.y, size: box.h }
}

/** Puts two or more selected elements on one edge or centre line, each moving along one axis only, as one step. */
export function alignSelection(store: BoardStore, edge: AlignEdge) {
  const elements = withoutCarried(
    participants(unlocked(store.selected()), store.scene),
    store.scene,
  )
  if (!store.canEdit || elements.length < 2) {
    return
  }
  const axis: Axis =
    edge === 'left' || edge === 'centerX' || edge === 'right' ? 'x' : 'y'
  const boxes = elements.map((element) =>
    extent(boundsOf(element, store.scene), axis),
  )
  const start = Math.min(...boxes.map((box) => box.start))
  const end = Math.max(...boxes.map((box) => box.start + box.size))
  // How far along a box the line lies that is aligned: its start, its middle or its end.
  const share =
    edge === 'left' || edge === 'top'
      ? 0
      : edge === 'right' || edge === 'bottom'
        ? 1
        : 0.5
  const target = start + (end - start) * share
  store.run(() => {
    elements.forEach((element, index) => {
      const box = boxes[index]
      const by = Math.round(target - (box.start + box.size * share))
      if (by !== 0) {
        setCarrying(store, along(element, axis, by))
      }
    })
    settleStrokes(store, strokeIds(elements))
  })
  store.announce(ALIGNED[edge])
}

/**
 * Spaces three or more selected elements evenly along an axis, as one step. They are taken in the order
 * of their centres, the first and the last stay, and the gaps between neighbours become equal, negative
 * when they overlap.
 */
export function distributeSelection(store: BoardStore, axis: Axis) {
  const elements = withoutCarried(
    participants(unlocked(store.selected()), store.scene),
    store.scene,
  )
  if (!store.canEdit || elements.length < 3) {
    return
  }
  const items = elements
    .map((element) => ({
      element,
      ...extent(boundsOf(element, store.scene), axis),
    }))
    .sort(
      (a, b) =>
        a.start + a.size / 2 - (b.start + b.size / 2) ||
        (a.element.id < b.element.id
          ? -1
          : a.element.id > b.element.id
            ? 1
            : 0),
    )
  const first = items[0]
  const last = items[items.length - 1]
  const span = last.start + last.size - first.start
  const sizes = items.reduce((sum, item) => sum + item.size, 0)
  const gap = (span - sizes) / (items.length - 1)
  store.run(() => {
    let at = first.start + first.size + gap
    for (const item of items.slice(1, -1)) {
      const by = Math.round(at - item.start)
      if (by !== 0) {
        setCarrying(store, along(item.element, axis, by))
      }
      at += item.size + gap
    }
    settleStrokes(store, strokeIds(elements))
  })
  store.announce(
    axis === 'x'
      ? currentMessages().board.announce.distributedX
      : currentMessages().board.announce.distributedY,
  )
}

/** Changes every selected element. Elements the change leaves as they are do not count as changed. */
export function changeSelection(
  store: BoardStore,
  change: (element: BoardElement) => BoardElement,
) {
  if (!store.canEdit) {
    return
  }
  store.run(() => {
    for (const element of store.selected()) {
      const changed = change(element)
      if (changed !== element) {
        store.set(changed)
      }
    }
  })
}

export function colorSelection(
  store: BoardStore,
  color: NoteColor | InkColor | ShapeColor,
) {
  changeSelection(store, (element) => withColor(element, color))
}

/** Gives the selected shapes a colour from their palette, as background and outline. Other elements stay as they are. */
export function fillSelection(store: BoardStore, color: ShapeColor) {
  changeSelection(store, (element) =>
    element.type === 'shape' &&
    (element.data.color !== color || !element.data.fill)
      ? { ...element, data: { ...element.data, color, fill: true } }
      : element,
  )
}

/** Takes the background away from the selected shapes; their outline and opacity stay. */
export function unfillSelection(store: BoardStore) {
  changeSelection(store, (element) =>
    element.type === 'shape' && element.data.fill
      ? { ...element, data: { ...element.data, fill: false } }
      : element,
  )
}

/**
 * Sets how opaque the background of the selected shapes is. It opens no step
 * of its own: the slider keeps a whole drag in one step.
 */
export function setSelectionOpacity(
  store: BoardStore,
  fillOpacity: FillOpacity,
) {
  if (!store.canEdit) {
    return
  }
  for (const element of store.selected()) {
    if (element.type === 'shape' && element.data.fillOpacity !== fillOpacity) {
      store.set({ ...element, data: { ...element.data, fillOpacity } })
    }
  }
}

/** Gives the selected lines this head at their start or end, or none, and new lines too from now on. */
export function setHead(
  store: BoardStore,
  end: LineEndName,
  head: HeadKind | 'none',
) {
  if (!store.canEdit) {
    return
  }
  store.setLineStyle(end === 'start' ? { start: head } : { end: head })
  const has = end === 'start' ? 'startHead' : 'endHead'
  const kind = end === 'start' ? 'startKind' : 'endKind'
  changeSelection(store, (element) =>
    element.type === 'line' && headOf(element, end) !== head
      ? {
          ...element,
          data: {
            ...element.data,
            [has]: head !== 'none',
            // Without a head the kind stays, so that it comes back with the head.
            ...(head !== 'none' && { [kind]: head }),
          },
        }
      : element,
  )
}

/** Makes the selected lines solid, dashed or dotted, and new lines too from now on. */
export function setDash(store: BoardStore, dash: LineDash) {
  if (!store.canEdit) {
    return
  }
  store.setLineStyle({ dash })
  changeSelection(store, (element) =>
    element.type === 'line' && dashOf(element) !== dash
      ? { ...element, data: { ...element.data, dash } }
      : element,
  )
}

/** Makes the selected lines thin, medium or thick, and new lines too from now on. */
export function setLineWidth(store: BoardStore, width: LineWidth) {
  if (!store.canEdit) {
    return
  }
  store.setLineStyle({ width })
  const value = LINE_WIDTHS[width]
  changeSelection(store, (element) =>
    element.type === 'line' && element.data.width !== value
      ? { ...element, data: { ...element.data, width: value } }
      : element,
  )
}

/** Makes the selected lines straight, elbow or curved, and new lines too from now on. */
export function setRoute(store: BoardStore, route: LineRoute) {
  if (!store.canEdit) {
    return
  }
  store.setLineStyle({ route })
  changeSelection(store, (element) =>
    element.type === 'line' && routeOf(element) !== route
      ? { ...element, data: { ...element.data, route } }
      : element,
  )
}

const NEXT_SIZE: Record<TextSize, TextSize> = { s: 'm', m: 'l', l: 's' }

/** Small, medium, large and round again. */
export function cycleTextSize(store: BoardStore) {
  changeSelection(store, (element) =>
    element.type === 'text'
      ? {
          ...element,
          data: { ...element.data, size: NEXT_SIZE[element.data.size] },
        }
      : element,
  )
}

/**
 * Gives the selected sticky notes the size the instance sets for new notes, in
 * one step, and lets new notes on this device follow the instance again.
 */
export function defaultNoteSize(store: BoardStore) {
  if (!store.canEdit) {
    return
  }
  const side = store.instanceNoteSize
  changeSelection(store, (element) =>
    element.type === 'note' &&
    element.data.locked !== true &&
    (element.data.w !== side || element.data.h !== side)
      ? grownToFitText({
          ...element,
          data: { ...element.data, w: side, h: side },
        })
      : element,
  )
  store.forgetNoteSize()
}

/** Hides the done entries of the selected to-do lists, or shows them again. */
export function setDoneHidden(store: BoardStore, hidden: boolean) {
  changeSelection(store, (element) =>
    element.type === 'todo' && element.data.hideDone !== hidden
      ? { ...element, data: { ...element.data, hideDone: hidden } }
      : element,
  )
}

/** Plays the selected videos for everybody, or lets everybody play them alone again. */
export function setPlayedTogether(store: BoardStore, together: boolean) {
  changeSelection(store, (element) =>
    element.type === 'video' && element.data.together !== together
      ? { ...element, data: { ...element.data, together } }
      : element,
  )
}

/** Moves the selection by a step, as the arrow keys do. */
export function nudgeSelection(store: BoardStore, dx: number, dy: number) {
  if (!store.canEdit) {
    return
  }
  // The ink of a moved note goes with the note, not on its own; topics other than a centre keep their place in the map.
  const elements = withoutCarried(
    participants(unlocked(store.selected()), store.scene),
    store.scene,
  )
  store.run(() => {
    elements.forEach((element) => setCarrying(store, moved(element, dx, dy)))
    settleStrokes(store, strokeIds(elements))
  })
}

/** Selects every element that is not locked. */
export function selectAll(store: BoardStore) {
  store.select(
    store
      .all()
      .filter((element) => !isLocked(element))
      .map((element) => element.id),
  )
}

/** The elements that are not locked. */
export function unlocked<T extends BoardElement>(elements: readonly T[]): T[] {
  return elements.filter((element) => !isLocked(element))
}

/**
 * Whether the selection is locked as a whole: then it offers "Unlock",
 * otherwise "Lock", which locks the rest of a mixed selection.
 */
export function selectionLocked(store: BoardStore): boolean {
  const selected = store.selected()
  return selected.length > 0 && selected.every(isLocked)
}

/**
 * Locks the selected elements, or unlocks them, as one step. The ink of a
 * note shares its lock, so that it does not stay behind or move without it.
 */
export function lockSelection(store: BoardStore, on: boolean) {
  const selected = store.selected()
  if (!store.canEdit || selected.length === 0) {
    return
  }
  const ids = new Set(store.selection)
  // The ink of a note, but not the branch of a topic: each topic is locked on its own.
  const elements = withInk(selected, store.everything(), store.scene).filter(
    (element) => ids.has(element.id) || element.type === 'pen',
  )
  store.run(() => {
    for (const element of elements) {
      const changed = withLock(element, on)
      if (changed !== element) {
        store.set(changed)
      }
    }
  })
  store.announce(
    on
      ? currentMessages().board.announce.locked
      : currentMessages().board.announce.unlocked,
  )
}

/** Locks or unlocks the selection, whichever it is not as a whole: the shortcut and the badge. */
export function toggleLockSelection(store: BoardStore) {
  lockSelection(store, !selectionLocked(store))
}

/** Sets the text of the element that is open for typing. */
/** The label of the parking lot or inbox being edited, as typed: one line, cut at the longest label. */
export function typeLabel(store: BoardStore, label: string) {
  const element = store.editing !== null ? store.get(store.editing) : undefined
  if (!isLabelled(element)) {
    return
  }
  const most =
    element.type === 'inbox'
      ? INBOX_LABEL_MAX
      : element.type === 'room'
        ? ROOM_NAME_MAX
        : PARKING_LABEL_MAX
  store.set({
    ...element,
    data: {
      ...element.data,
      label: label.replace(/[\r\n]+/g, ' ').slice(0, most),
    },
  } as BoardElement)
}

/** Types the label of the line being edited: an empty label is no label. */
export function typeLineLabel(store: BoardStore, label: string) {
  const element = store.editing !== null ? store.get(store.editing) : undefined
  if (element?.type !== 'line') {
    return
  }
  const { label: _old, ...rest } = element.data
  const text = label.replace(/\r\n?/g, '\n').slice(0, LINE_LABEL_MAX)
  store.set({
    ...element,
    data: text === '' ? rest : { ...rest, label: text },
  })
}

export function typeText(store: BoardStore, text: string) {
  const element = store.editing !== null ? store.get(store.editing) : undefined
  if (element === undefined || !('text' in element.data)) {
    return
  }
  if (element.type === 'topic') {
    typeTopicText(store, element.id, text)
    return
  }
  store.set(
    grownToFitText({
      ...element,
      data: { ...element.data, text },
    } as BoardElement),
  )
}

// ---- The view -----------------------------------------------------------------------

const ZOOM_STEP = 1.25

function windowCenter(): Point {
  return { x: window.innerWidth / 2, y: window.innerHeight / 2 }
}

export function zoomIn(store: BoardStore) {
  store.zoomAt(windowCenter(), Math.min(MAX_ZOOM, store.view.zoom * ZOOM_STEP))
}

export function zoomOut(store: BoardStore) {
  store.zoomAt(windowCenter(), Math.max(MIN_ZOOM, store.view.zoom / ZOOM_STEP))
}

export function resetZoom(store: BoardStore) {
  store.zoomAt(windowCenter(), 1)
}

/** Shows everything that is on the board, at 100 % at most. An empty board shows its origin in the middle. */
export function showEverything(store: BoardStore) {
  const all = union(
    store.all().map((element) => boundsOf(element, store.scene)),
  )
  const width = window.innerWidth
  const height = window.innerHeight
  if (all === null) {
    store.setView({ x: width / 2, y: height / 2, zoom: 1 })
    return
  }
  // Room for the islands above and below; at the sides a narrow window has none to give away.
  const marginY = 96
  const marginX = Math.min(96, width * 0.06)
  const zoom = Math.min(
    1,
    (width - 2 * marginX) / Math.max(all.w, 1),
    (height - 2 * marginY) / Math.max(all.h, 1),
  )
  const fitted = Math.max(MIN_ZOOM, zoom)
  store.setView({
    zoom: fitted,
    x: width / 2 - (all.x + all.w / 2) * fitted,
    y: height / 2 - (all.y + all.h / 2) * fitted,
  })
}

/** The room kept free of an edited element at the top and the bottom of the view: the islands lie there. */
export const FREE_ROOM = { top: 64, bottom: 80 }

/**
 * Moves the view up or down just far enough for an element to lie in the part of the view between
 * `top` and `bottom` (pixels from the top of the board): above an on-screen keyboard, say. An
 * element taller than that shows its lower end, where the caret of a growing text is.
 */
export function panIntoView(
  store: BoardStore,
  id: string,
  top: number,
  bottom: number,
) {
  const element = store.get(id)
  if (element === undefined || bottom <= top) {
    return
  }
  const box = store.boxToScreen(boundsOf(element, store.scene))
  let dy = 0
  if (box.y + box.h > bottom || box.h > bottom - top) {
    dy = bottom - (box.y + box.h)
  } else if (box.y < top) {
    dy = top - box.y
  }
  if (dy !== 0) {
    store.panBy(0, dy)
  }
}
