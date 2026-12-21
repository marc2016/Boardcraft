/**
 * Ink on sticky notes. A pen stroke drawn on a note names the note in
 * `PenData.note` and stays its own element with its points on the board. It goes
 * where the note goes, is drawn right above it, clipped to it, and a click on it
 * means the note. A stroke whose note is gone is a free stroke where it is.
 */

import {
  boundsOf,
  frameOf,
  intoFrame,
  elementAt,
  moved,
  type Box,
  type Point,
  type Scene,
} from './geometry'
import { branchOf, forestOf } from './mindmap'
import {
  isLocked,
  type BoardElement,
  type NoteElement,
  type TimelineElement,
  type PenElement,
} from './model'
import {
  containersAmong,
  contentsOf,
  isContainer,
  liesInAny,
  type Container,
} from './roomContents'
import type { BoardStore } from './store'
import { isInTable, notesOf } from './tableLayout'
import { isOnTimeline, notesOnTimeline } from './timelineLayout'

/** The note a stroke belongs to, if the stroke names one and it is on the board. */
export function noteOf(
  element: BoardElement,
  scene: Scene,
): NoteElement | undefined {
  if (element.type !== 'pen' || element.data.note === undefined) {
    return undefined
  }
  const note = scene(element.data.note)
  return note?.type === 'note' ? note : undefined
}

/** Whether the element is a stroke that belongs to a note on the board. */
export function isInk(element: BoardElement, scene: Scene): boolean {
  return noteOf(element, scene) !== undefined
}

/** The strokes of every note that has any, each in board order. */
export function inkByNote(
  elements: readonly BoardElement[],
  scene: Scene,
): Map<string, PenElement[]> {
  const ink = new Map<string, PenElement[]>()
  for (const element of elements) {
    const note = noteOf(element, scene)
    if (note !== undefined) {
      const strokes = ink.get(note.id)
      if (strokes === undefined) {
        ink.set(note.id, [element as PenElement])
      } else {
        strokes.push(element as PenElement)
      }
    }
  }
  return ink
}

/** The notes with ink on them. */
export function inkedNotes(
  elements: readonly BoardElement[],
  scene: Scene,
): Set<string> {
  return new Set(inkByNote(elements, scene).keys())
}

/** The strokes of one note, in board order. */
export function inkOf(
  noteId: string,
  elements: readonly BoardElement[],
  scene: Scene,
): PenElement[] {
  return (inkByNote(elements, scene).get(noteId) ?? []).slice()
}

function inside(box: Box, x: number, y: number): boolean {
  return x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h
}

/** Whether more than half of the stroke's points lie inside the note. */
function mostlyInside(stroke: PenElement, note: NoteElement): boolean {
  const box = frameOf(note, () => undefined)
  const { points } = stroke.data
  const total = points.length / 2
  let count = 0
  for (let i = 0; i + 1 < points.length; i += 2) {
    const point = intoFrame(
      note,
      { x: points[i], y: points[i + 1] },
      () => undefined,
    )
    if (inside(box, point.x, point.y)) {
      count++
    }
  }
  return count * 2 > total
}

/**
 * The topmost element at a point as it is drawn: ink above its note, and ink
 * only where it is not hidden, inside its note. `ordered` is from the lowest to
 * the highest.
 */
export function visibleAt(
  ordered: readonly BoardElement[],
  point: Point,
  tolerance: number,
  scene: Scene,
  accept: (element: BoardElement) => boolean = () => true,
): BoardElement | undefined {
  return elementAt(
    drawOrder(ordered, scene),
    point,
    tolerance,
    scene,
    (element) => {
      if (!accept(element)) {
        return false
      }
      const note = noteOf(element, scene)
      return (
        note === undefined ||
        inside(
          frameOf(note, scene),
          intoFrame(note, point, scene).x,
          intoFrame(note, point, scene).y,
        )
      )
    },
  )
}

/**
 * The note a stroke belongs to by where it lies: more than half of its points
 * inside, the topmost such note. With `start`, for a stroke just drawn, it is
 * only the note that is topmost at the point the stroke started, or whose ink is.
 */
export function owningNote(
  stroke: PenElement,
  ordered: readonly BoardElement[],
  scene: Scene,
  start?: { point: Point; tolerance: number },
): NoteElement | undefined {
  if (start !== undefined) {
    const hit = visibleAt(
      ordered,
      start.point,
      start.tolerance,
      scene,
      (element) => element.id !== stroke.id,
    )
    const note = hit?.type === 'note' ? hit : hit && noteOf(hit, scene)
    // A locked note takes no ink: the stroke stays free on the board.
    return note !== undefined && !isLocked(note) && mostlyInside(stroke, note)
      ? note
      : undefined
  }
  for (let i = ordered.length - 1; i >= 0; i--) {
    const element = ordered[i]
    if (
      element.type === 'note' &&
      !isLocked(element) &&
      mostlyInside(stroke, element)
    ) {
      return element
    }
  }
  return undefined
}

/** The stroke naming the note it belongs to by `owningNote`, or none; the same object if nothing changes. */
export function settled(
  stroke: PenElement,
  ordered: readonly BoardElement[],
  scene: Scene,
  start?: { point: Point; tolerance: number },
): PenElement {
  const note = owningNote(stroke, ordered, scene, start)?.id
  if (note === stroke.data.note) {
    return stroke
  }
  const data = { ...stroke.data }
  if (note === undefined) {
    delete data.note
  } else {
    data.note = note
  }
  return { ...stroke, data }
}

/** The ids of the strokes among the elements. */
export function strokeIds(elements: readonly BoardElement[]): string[] {
  return elements
    .filter((element) => element.type === 'pen')
    .map((element) => element.id)
}

/** Gives each of the strokes the note it now lies in, or none. Inside a step. */
export function settleStrokes(store: BoardStore, ids: Iterable<string>) {
  for (const id of ids) {
    const stroke = store.get(id)
    if (stroke?.type === 'pen') {
      const next = settled(stroke, store.all(), store.scene)
      if (next !== stroke) {
        store.set(next)
      }
    }
  }
}

/**
 * The elements with what they carry, without doubles, in board order: the ink of
 * every note among them and the branch of every topic of a mind map among them.
 */
export function withInk(
  elements: readonly BoardElement[],
  all: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  const ids = new Set(elements.map((element) => element.id))
  // A table carries the notes sorted into it, and they their ink.
  for (const element of elements) {
    if (element.type === 'table') {
      notesOf(element, all).forEach((note) => ids.add(note.id))
    } else if (element.type === 'timeline') {
      notesOnTimeline(element, all).forEach((note) => ids.add(note.id))
    }
  }
  if (elements.some((element) => element.type === 'topic')) {
    const forest = forestOf(all)
    for (const element of elements) {
      if (element.type === 'topic') {
        branchOf(forest, element.id).forEach((id) => ids.add(id))
      }
    }
  }
  return all.filter((element) => {
    if (ids.has(element.id)) {
      return true
    }
    const note = noteOf(element, scene)
    return note !== undefined && ids.has(note.id)
  })
}

/** Whether a topic hangs, through any number of topics, from one of `ids`. */
function hangsFrom(
  element: BoardElement,
  ids: ReadonlySet<string>,
  scene: Scene,
): boolean {
  const seen = new Set<string>()
  let at = element
  while (at.type === 'topic' && at.data.parent !== undefined) {
    if (seen.has(at.id)) {
      return false
    }
    seen.add(at.id)
    const above = scene(at.data.parent)
    if (above?.type !== 'topic') {
      return false
    }
    if (ids.has(above.id)) {
      return true
    }
    at = above
  }
  return false
}

/** Whether the element is a note sorted into a table that is one of `ids`. */
function inTableOf(
  element: BoardElement,
  ids: ReadonlySet<string>,
  scene: Scene,
): boolean {
  if (element.type !== 'note') {
    return false
  }
  const dated = element.data.dated
  if (dated !== undefined && ids.has(dated.timeline)) {
    // A note on a timeline goes with its timeline as with a table.
    const timeline = scene(dated.timeline)
    return timeline?.type === 'timeline' && isOnTimeline(element, timeline)
  }
  if (element.data.cell === undefined || !ids.has(element.data.cell.table)) {
    return false
  }
  const table = scene(element.data.cell.table)
  return table?.type === 'table' && isInTable(element, table)
}

/**
 * The elements without what one of them carries: the strokes whose note is
 * among them, the topics whose topic above is, and the notes whose table is.
 */
export function withoutCarried(
  elements: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  const ids = new Set(elements.map((element) => element.id))
  // What lies in a room or a matrix among them goes with it.
  const rooms = containersAmong(elements)
  return elements.filter((element) => {
    const note = noteOf(element, scene)
    return (
      (note === undefined ||
        (!ids.has(note.id) && !inTableOf(note, ids, scene))) &&
      !hangsFrom(element, ids, scene) &&
      !inTableOf(element, ids, scene) &&
      (rooms.length === 0 || !liesInAny(element, rooms, scene))
    )
  })
}

/**
 * What a room or a matrix carries when it moves: what lies in it, without what
 * that in turn carries (the ink of its notes, the notes of its tables, the
 * branches of its maps, what lies in a matrix in a room), which goes along with it.
 */
export function carriedByRoom(
  room: Container,
  all: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  return withoutCarried(contentsOf(room, all, scene), scene)
}

/** Moves an element that a room carries along by as much as the room moved. Locked ones too. Inside a step. */
export function moveCarried(store: BoardStore, next: BoardElement) {
  const now = store.get(next.id)
  if (now !== undefined && isLocked(now)) {
    store.set(next, { layout: true })
    return
  }
  setCarrying(store, next)
}

function middleOf(element: BoardElement): Point {
  const box = boundsOf(element, () => undefined)
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

/**
 * Sets an element, and when it is a note that moved, moves its ink by as much as
 * the middle of the note moved, at its size. A topic of a mind map that moved
 * takes its branch along by as much. Inside a step. A note resized on its own is
 * set without this, so that its ink stays where it is.
 */
export function setCarrying(store: BoardStore, next: BoardElement) {
  const before = store.get(next.id)
  if (isContainer(before) && isContainer(next)) {
    const dx = next.data.x - before.data.x
    const dy = next.data.y - before.data.y
    const carried = carriedByRoom(before, store.everything(), store.scene)
    store.set(next)
    if (dx !== 0 || dy !== 0) {
      for (const element of carried) {
        moveCarried(store, moved(element, dx, dy))
      }
    }
    return
  }
  if (before?.type === 'topic' && next.type === 'topic') {
    const dx = next.data.x - before.data.x
    const dy = next.data.y - before.data.y
    const below = branchOf(store.forest(), next.id).slice(1)
    store.set(next)
    if (dx !== 0 || dy !== 0) {
      for (const id of below) {
        const topic = store.get(id)
        if (topic !== undefined) {
          // The branch follows its topic, a locked topic in it too.
          store.set(moved(topic, dx, dy), { layout: true })
        }
      }
    }
    return
  }
  if (
    (before?.type === 'table' && next.type === 'table') ||
    (before?.type === 'timeline' && next.type === 'timeline')
  ) {
    const dx = next.data.x - before.data.x
    const dy = next.data.y - before.data.y
    const notes =
      before.type === 'table'
        ? notesOf(before, store.everything())
        : notesOnTimeline(before as TimelineElement, store.everything())
    store.set(next)
    if (dx !== 0 || dy !== 0) {
      for (const note of notes) {
        // The notes follow their table, a locked note too, and take their ink along.
        const now = store.get(note.id)
        if (now?.type === 'note') {
          moveNoteWithInk(store, now, moved(now, dx, dy))
        }
      }
    }
    return
  }
  if (before?.type !== 'note' || next.type !== 'note') {
    store.set(next)
    return
  }
  moveNoteWithInk(store, before, next, false)
}

/** Sets a note that moved, and moves its ink by as much as its middle moved. Inside a step. */
function moveNoteWithInk(
  store: BoardStore,
  before: NoteElement,
  next: NoteElement,
  layout = true,
) {
  store.set(next, { layout })
  const from = middleOf(before)
  const to = middleOf(next)
  const dx = to.x - from.x
  const dy = to.y - from.y
  if (dx === 0 && dy === 0) {
    return
  }
  for (const stroke of inkOf(next.id, store.all(), store.scene)) {
    store.set(moved(stroke, dx, dy))
  }
}

/** An element as it is drawn, with the ink of a note right above it. */
export interface DrawGroup {
  element: BoardElement
  /** The strokes of the note, in their order; empty for everything else. */
  ink: PenElement[]
}

/**
 * The elements in the order they are drawn: as `ordered`, from the lowest to the
 * highest, except that the ink of a note comes right after the note.
 */
export function drawGroups(
  ordered: readonly BoardElement[],
  scene: Scene,
): DrawGroup[] {
  const present = new Set(ordered.map((element) => element.id))
  const inNoteScene: Scene = (id) => (present.has(id) ? scene(id) : undefined)
  const ink = inkByNote(ordered, inNoteScene)
  const groups: DrawGroup[] = []
  for (const element of ordered) {
    if (isInk(element, inNoteScene)) {
      continue
    }
    groups.push({ element, ink: ink.get(element.id) ?? [] })
  }
  return groups
}

const orderCache = new WeakMap<readonly BoardElement[], BoardElement[]>()

/** The elements in the order they are drawn, flat. */
export function drawOrder(
  ordered: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  const known = orderCache.get(ordered)
  if (known !== undefined) {
    return known
  }
  const flat = drawGroups(ordered, scene).flatMap((group) => [
    group.element,
    ...group.ink,
  ])
  orderCache.set(ordered, flat)
  return flat
}
