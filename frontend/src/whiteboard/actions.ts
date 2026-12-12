/**
 * What a person does to the board apart from gestures with the pointer:
 * placing elements, and everything the bar at the selection and the keys offer.
 */

import {
  boundsOf,
  dockPoint,
  grown,
  grownToFitText,
  intersects,
  moved,
  SIDE_NORMAL,
  union,
  type Point,
} from './geometry'
import {
  isBox,
  NOTE_SIZE,
  OPPOSITE,
  SHAPE_SIZE,
  STROKE_WIDTH,
  TEXT_WIDTH,
  newId,
  routeOf,
  withColor,
  type BoardElement,
  type BoxElement,
  type InkColor,
  type LineElement,
  type LineRoute,
  type NoteColor,
  type NoteElement,
  type ShapeElement,
  type ShapeKind,
  type Side,
  type TextElement,
  type TextSize,
} from './model'
import { MAX_ZOOM, MIN_ZOOM, type BoardStore } from './store'

/** How far a copy lies from what it was copied from. */
const COPY_OFFSET = 24

export function newNote(
  center: Point,
  color: NoteColor,
  z: number,
): NoteElement {
  return {
    id: newId(),
    type: 'note',
    z,
    version: 0,
    data: {
      x: Math.round(center.x - NOTE_SIZE / 2),
      y: Math.round(center.y - NOTE_SIZE / 2),
      w: NOTE_SIZE,
      h: NOTE_SIZE,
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
    data: { ...box, shape, color: 'ink', fill: false, text: '' },
  }
}

export function newText(at: Point, z: number): TextElement {
  return {
    id: newId(),
    type: 'text',
    z,
    version: 0,
    data: {
      x: Math.round(at.x),
      y: Math.round(at.y),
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
  route: LineRoute = 'straight',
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
      width: STROKE_WIDTH,
      startHead: false,
      endHead: true,
      route,
    },
  }
}

/** Puts a sticky note on the board and opens it for typing. */
export function placeNote(store: BoardStore, center: Point, color: NoteColor) {
  if (!store.canEdit) {
    return
  }
  const note = newNote(center, color, store.top())
  store.run(() => store.set(note))
  store.select([note.id])
  store.setTool('select')
  store.startEditing(note.id)
}

/** Puts a shape of the standard size on the board. */
export function placeShape(store: BoardStore, center: Point, kind: ShapeKind) {
  if (!store.canEdit) {
    return
  }
  const size = SHAPE_SIZE[kind]
  const shape = newShape(
    {
      x: Math.round(center.x - size.w / 2),
      y: Math.round(center.y - size.h / 2),
      ...size,
    },
    kind,
    store.top(),
  )
  store.run(() => store.set(shape))
  store.select([shape.id])
  store.setTool('select')
}

// ---- Connected copies -----------------------------------------------------------------

/** How far beside an element a copy from a click lies. */
const BESIDE = 80
/** The room a copy from a click keeps from other elements. */
const ROOM = 12
/** The space between a copy and the one it moves on past. */
const MOVE_ON_GAP = 40
const MOVE_ON_TRIES = 20

/** The element again, without its text: the same kind, colour and size. */
export function blankCopy<T extends BoxElement>(element: T, z: number): T {
  return {
    ...element,
    id: newId(),
    z,
    version: 0,
    data: { ...element.data, text: '' },
  }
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
  source: BoxElement,
  side: Side,
  store: BoardStore,
): T {
  const dock = dockPoint(source, side, store.scene)
  const out = SIDE_NORMAL[side]
  let placed = placedAt(
    copy,
    side,
    { x: dock.x + out.x * BESIDE, y: dock.y + out.y * BESIDE },
    store,
  )
  const others = store
    .all()
    .filter(isBox)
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
  source: BoxElement,
  side: Side,
  at: Point | null,
  line?: LineElement,
) {
  if (!store.canEdit) {
    return
  }
  const blank = blankCopy(source, store.top())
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
      store.lineRoute,
    )
  const arrow: LineElement = {
    ...drawn,
    data: {
      ...drawn.data,
      to: { x: end.x, y: end.y, element: copy.id, side: opposite },
    },
  }
  store.startEditing(copy.id, copy, [arrow.id])
  store.set(arrow)
  store.select([copy.id])
  store.setTool('select')
}

export function deleteSelection(store: BoardStore) {
  if (!store.canEdit || store.selection.length === 0) {
    return
  }
  const ids = [...store.selection]
  store.run(() => store.removeWithLines(ids))
}

/** Copies the selection beside itself. Lines between copied elements connect the copies. */
export function duplicateSelection(store: BoardStore) {
  const originals = inBoardOrder(store)
  if (!store.canEdit || originals.length === 0) {
    return
  }
  const ids = new Map(originals.map((element) => [element.id, newId()]))
  const end = (lineEnd: LineElement['data']['from']) =>
    lineEnd.element !== undefined && ids.has(lineEnd.element)
      ? { ...lineEnd, element: ids.get(lineEnd.element) }
      : lineEnd
  const top = store.top()
  const copies = originals.map((element, index) => {
    const copy = {
      ...moved(element, COPY_OFFSET, COPY_OFFSET),
      id: ids.get(element.id)!,
      z: top + index,
      version: 0,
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
  // A copied note takes its reactions along. The server copies them; until it
  // says so, they are shown here.
  originals.forEach((element) => {
    if (element.type === 'note') {
      store.copiedNote(element.id, ids.get(element.id)!)
    }
  })
  store.run(() => copies.forEach((copy) => store.set(copy)))
  store.select(copies.map((copy) => copy.id))
}

function inBoardOrder(store: BoardStore): BoardElement[] {
  const selected = new Set(store.selection)
  return store.all().filter((element) => selected.has(element.id))
}

export function bringToFront(store: BoardStore) {
  const selected = inBoardOrder(store)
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
  const selected = inBoardOrder(store)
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

export function colorSelection(store: BoardStore, color: NoteColor | InkColor) {
  changeSelection(store, (element) => withColor(element, color))
}

export function toggleFill(store: BoardStore) {
  const fill = !store
    .selected()
    .every((element) => element.type !== 'shape' || element.data.fill)
  changeSelection(store, (element) =>
    element.type === 'shape' && element.data.fill !== fill
      ? { ...element, data: { ...element.data, fill } }
      : element,
  )
}

export function toggleArrowhead(store: BoardStore) {
  const endHead = !store
    .selected()
    .every((element) => element.type !== 'line' || element.data.endHead)
  changeSelection(store, (element) =>
    element.type === 'line' && element.data.endHead !== endHead
      ? { ...element, data: { ...element.data, endHead } }
      : element,
  )
}

/** Makes the selected lines straight or elbow, and new lines too from now on. */
export function setRoute(store: BoardStore, route: LineRoute) {
  if (!store.canEdit) {
    return
  }
  store.setLineRoute(route)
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

/** Moves the selection by a step, as the arrow keys do. */
export function nudgeSelection(store: BoardStore, dx: number, dy: number) {
  changeSelection(store, (element) => moved(element, dx, dy))
}

export function selectAll(store: BoardStore) {
  store.select(store.all().map((element) => element.id))
}

/** Sets the text of the element that is open for typing. */
export function typeText(store: BoardStore, text: string) {
  const element = store.editing !== null ? store.get(store.editing) : undefined
  if (element === undefined || !('text' in element.data)) {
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
