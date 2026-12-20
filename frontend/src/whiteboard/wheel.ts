/**
 * Wheels of fortune (#388). A wheel holds entries, drawn as equal slices,
 * the first starting at the top and going clockwise; a pointer on top shows
 * the pick. The server spins it: it picks an entry and writes `spin`, from
 * which every browser computes the same resting angle, so that everybody sees
 * the wheel stop on the same slice. With `once`, picked entries are taken out
 * (`out`); the last winner keeps its slice until the next spin.
 */

import type { PlaceSnap } from './actions'
import { candidatesOf, isOut, isSpinning } from './wheelSpin'

export {
  SPIN_MS,
  candidatesOf,
  isSpinning,
  withWheelOp,
  type WheelOp,
} from './wheelSpin'
import type { Point } from './geometry'
import {
  newId,
  type BoardElement,
  type NoteElement,
  type WheelData,
  type WheelElement,
  type WheelEntry,
} from './model'
import type { BoardStore } from './store'

/** The most entries a wheel holds, as the server allows it. */
export const WHEEL_MAX_ENTRIES = 100

/** The longest text of an entry, as the server allows it. */
export const WHEEL_TEXT_MAX = 80

/** How a new wheel compares to a new note. */
const NEW_WIDTH = 2.5
const NEW_HEIGHT = 2.85

/** The light colours of the slices, in turn. */
export const SLICE_COLORS = [
  '#fde68a',
  '#bfdbfe',
  '#fbcfe8',
  '#bbf7d0',
  '#fed7aa',
  '#ddd6fe',
  '#a5f3fc',
  '#fecaca',
] as const

/** Where the parts of a wheel lie, in board units. */
export interface WheelLayout {
  /** The middle of the disc and its radius. */
  cx: number
  cy: number
  r: number
  /** The radius of the spin button in the middle. */
  hub: number
  /** The middle of the line below the disc, and the size of its text. */
  lineY: number
  lineSize: number
}

export function wheelLayout(wheel: WheelElement): WheelLayout {
  const { x, y, w, h } = wheel.data
  const lineSize = Math.max(8, Math.min(28, Math.min(w, h) * 0.075))
  const line = lineSize * 2
  const pad = Math.max(3, Math.min(w, h) * 0.04)
  const r = Math.max(4, Math.min(w - pad * 2, h - line - pad * 2) / 2)
  const cy = y + pad + r
  return {
    cx: x + w / 2,
    cy,
    r,
    hub: Math.max(6, r * 0.16),
    lineY: Math.min(y + h - line / 2, cy + r + pad + line / 2),
    lineSize,
  }
}

/** Whether a point of the board lies on the spin button of a wheel. */
export function onWheelHub(wheel: WheelElement, point: Point): boolean {
  const { cx, cy, hub } = wheelLayout(wheel)
  return Math.hypot(point.x - cx, point.y - cy) <= hub * 1.15
}

/**
 * The entries drawn as slices: those not taken out, and the last winner even
 * when it is, so that it keeps its slice until the next spin.
 */
export function slicesOf(data: WheelData): WheelEntry[] {
  return data.entries.filter(
    (entry) => !isOut(data, entry.id) || entry.id === data.spin?.winner,
  )
}

/** The entry of the last spin, if it is still on the wheel. */
export function winnerOf(data: WheelData): WheelEntry | undefined {
  const winner = data.spin?.winner
  return winner === undefined
    ? undefined
    : data.entries.find((entry) => entry.id === winner)
}

/**
 * The angle, in degrees clockwise, at which a wheel rests after its last spin:
 * the pointer at the top then points into the winner's slice, at `offset`.
 */
export function restAngle(data: WheelData): number {
  const slices = slicesOf(data)
  const winner = data.spin?.winner
  const index = slices.findIndex((entry) => entry.id === winner)
  if (data.spin === undefined || index === -1) {
    return 0
  }
  const slice = 360 / slices.length
  return mod360(360 - (index + data.spin.offset) * slice)
}

export function mod360(angle: number): number {
  return ((angle % 360) + 360) % 360
}

/** Fast at first and slowing down to a stop. */
export function easeOut(t: number): number {
  const clamped = Math.max(0, Math.min(1, t))
  return 1 - (1 - clamped) ** 4
}

/**
 * The angle of a spinning wheel: from where it rested before, `turns` full
 * turns and on to its new rest, `progress` of the way from 0 to 1.
 */
export function spinAngle(
  from: number,
  rest: number,
  turns: number,
  progress: number,
): number {
  const total = turns * 360 + mod360(rest - from)
  return mod360(from + total * easeOut(progress))
}

/** Whether a spin of the wheel would pick something now. */
export function canSpin(data: WheelData, serverNow: number): boolean {
  return candidatesOf(data).length > 0 && !isSpinning(data, serverNow)
}

/** An entry's text as the server keeps it: one line, trimmed, not too long. */
export function cleanEntry(text: string): string {
  return text.replace(/\s+/g, ' ').trim().slice(0, WHEEL_TEXT_MAX)
}

/** The entries as text, one per line, for editing. */
export function wheelText(entries: readonly WheelEntry[]): string {
  return entries.map((entry) => entry.text).join('\n')
}

/**
 * Entries from text, one per line. A line keeps the id of an entry that had
 * the same text, so that the last pick and the entries taken out stay.
 */
export function entriesFromText(
  text: string,
  before: readonly WheelEntry[],
): WheelEntry[] {
  const free = [...before]
  return text
    .split('\n')
    .map(cleanEntry)
    .filter((line) => line !== '')
    .slice(0, WHEEL_MAX_ENTRIES)
    .map((line) => {
      const at = free.findIndex((entry) => entry.text === line)
      if (at === -1) {
        return { id: newId(), text: line }
      }
      const [kept] = free.splice(at, 1)
      return kept
    })
}

/** The entries with texts added at the end; a text already on the wheel, in any case, is not added again. */
export function withAdded(
  entries: readonly WheelEntry[],
  texts: readonly string[],
): WheelEntry[] {
  const seen = new Set(entries.map((entry) => entry.text.toLowerCase()))
  const added: WheelEntry[] = []
  for (const raw of texts) {
    const text = cleanEntry(raw)
    if (text !== '' && !seen.has(text.toLowerCase())) {
      seen.add(text.toLowerCase())
      added.push({ id: newId(), text })
    }
  }
  return [...entries, ...added].slice(0, WHEEL_MAX_ENTRIES)
}

export function newWheel(
  corner: Point,
  size: { w: number; h: number },
  z: number,
): WheelElement {
  return {
    id: newId(),
    type: 'wheel',
    z,
    version: 0,
    data: { x: corner.x, y: corner.y, w: size.w, h: size.h, entries: [] },
  }
}

/** The size of a new wheel. */
export function newWheelSize(store: BoardStore): { w: number; h: number } {
  const note = store.newNoteSize()
  return {
    w: Math.round(note.w * NEW_WIDTH),
    h: Math.round(note.h * NEW_HEIGHT),
  }
}

/** Puts an empty wheel on the board, its middle at the point. */
export function placeWheel(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const size = newWheelSize(store)
  // As `cornerAt` does it; this module stays free of the board's actions, for the end-to-end server.
  const rounded = {
    x: Math.round(center.x - size.w / 2),
    y: Math.round(center.y - size.h / 2),
  }
  const wheel = newWheel(
    snap === undefined ? rounded : snap(rounded),
    size,
    store.top(),
  )
  store.run(() => store.set(wheel))
  store.select([wheel.id])
  store.setTool('select')
}

/** The one selected wheel, alone or with sticky notes, and those notes. */
export function selectedWheel(
  store: BoardStore,
): { wheel: WheelElement; notes: NoteElement[] } | undefined {
  const selected = store.selected()
  const wheels = selected.filter(
    (element): element is WheelElement => element.type === 'wheel',
  )
  const notes = selected.filter(
    (element): element is NoteElement => element.type === 'note',
  )
  return wheels.length === 1 && wheels.length + notes.length === selected.length
    ? { wheel: wheels[0], notes }
    : undefined
}

/** Changes what an editor may change of a wheel: its entries and whether picks are taken out. */
export function changeWheel(
  store: BoardStore,
  id: string,
  change: Partial<Pick<WheelData, 'entries' | 'once'>>,
) {
  const wheel = store.get(id)
  if (wheel?.type !== 'wheel' || !store.canEdit || wheel.data.locked === true) {
    return
  }
  const data: WheelData = { ...wheel.data, ...change }
  if (change.once === false) {
    delete data.once
  }
  store.run(() => store.set({ ...wheel, data }))
}

/** The names of everybody on the board, each once. */
export function peopleNames(store: BoardStore): string[] {
  return store.people.map((person) => person.name)
}

/** The texts of sticky notes, each as one entry. */
export function noteTexts(notes: readonly NoteElement[]): string[] {
  return notes.map((note) => note.data.text)
}

export function isWheel(
  element: BoardElement | undefined,
): element is WheelElement {
  return element?.type === 'wheel'
}
