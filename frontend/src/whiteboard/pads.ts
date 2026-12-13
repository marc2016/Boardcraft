/**
 * Note pads: a pile of empty sticky notes of one colour. A drag on the sheet
 * of a pad tears off a new note of its colour and size, which then moves as a
 * dragged note does; the pad stays. The glued strip at its top is where the
 * pad itself is held and moved.
 */

import { cornerAt, type PlaceSnap } from './actions'
import { boundsOf, intersects, type Point, type Scene } from './geometry'
import {
  newId,
  type BoardElement,
  type NoteColor,
  type NoteElement,
  type PadElement,
} from './model'
import type { BoardStore } from './store'

/** The glued strip is a sixth of the pad's height, and never thinner than this, in board units. */
export const PAD_STRIP_MIN = 14

/** How far the edge of each sheet below the top one shows under it, in board units. */
export const PAD_SHEET_EDGE = 3

/** The gap between a pad and a note torn off beside it. */
export const PAD_GAP = 24

/** How far down from its top the glued strip of a pad reaches, in board units. */
export function stripHeight(pad: PadElement): number {
  return Math.min(pad.data.h / 2, Math.max(PAD_STRIP_MIN, pad.data.h / 6))
}

/** Whether a point on the board lies on the glued strip of an upright pad, rather than on its sheet. */
export function onStrip(pad: PadElement, point: Point): boolean {
  return point.y < pad.data.y + stripHeight(pad)
}

export function newPad(
  corner: Point,
  color: NoteColor,
  size: { w: number; h: number },
  z: number,
): PadElement {
  return {
    id: newId(),
    type: 'pad',
    z,
    version: 0,
    data: { x: corner.x, y: corner.y, w: size.w, h: size.h, color },
  }
}

/** Puts a pad of the colour and size of a new note on the board, its middle at the point. */
export function placePad(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const size = store.newNoteSize()
  const pad = newPad(
    cornerAt({ x: center.x - size.w / 2, y: center.y - size.h / 2 }, snap),
    store.noteColor,
    size,
    store.top(),
  )
  store.run(() => store.set(pad))
  store.select([pad.id])
  store.setTool('select')
}

/** A new empty note of the pad's colour and size, lying on the pad: what a tear starts with. */
export function tornNote(pad: PadElement, z: number): NoteElement {
  return {
    id: newId(),
    type: 'note',
    z,
    version: 0,
    data: {
      x: pad.data.x,
      y: pad.data.y,
      w: pad.data.w,
      h: pad.data.h,
      color: pad.data.color,
      text: '',
    },
  }
}

/** The one selected pad, if exactly one element is selected and it is a pad. */
export function selectedPad(store: BoardStore): PadElement | undefined {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'pad'
    ? selected[0]
    : undefined
}

/**
 * Where a note torn off beside the pad goes: to its right, past whatever lies
 * there already, so that notes torn off one after another line up.
 */
export function placeBeside(
  pad: PadElement,
  elements: readonly BoardElement[],
  scene: Scene,
): Point {
  const step = pad.data.w + PAD_GAP
  const others = elements
    .filter((element) => element.id !== pad.id)
    .map((element) => boundsOf(element, scene))
  for (let i = 1; i <= 50; i += 1) {
    const box = {
      x: pad.data.x + i * step,
      y: pad.data.y,
      w: pad.data.w,
      h: pad.data.h,
    }
    if (!others.some((other) => intersects(box, other))) {
      return { x: box.x, y: box.y }
    }
  }
  return { x: pad.data.x + step, y: pad.data.y }
}

/** Tears a note off the one selected pad and lays it beside the pad, selected and open for writing. */
export function tearOffBeside(store: BoardStore): boolean {
  const pad = selectedPad(store)
  if (pad === undefined || !store.canEdit) {
    return false
  }
  const at = placeBeside(pad, store.all(), store.scene)
  const note = tornNote(pad, store.top())
  const placed: NoteElement = { ...note, data: { ...note.data, ...at } }
  store.run(() => store.set(placed))
  store.select([placed.id])
  store.startEditing(placed.id)
  return true
}
