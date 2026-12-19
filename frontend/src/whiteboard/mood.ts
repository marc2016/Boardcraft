/**
 * Mood meters (#323). A meter is a tray with a strip on top, which holds and
 * moves it, and below it a scale from a sad face on the left to a happy face on
 * the right. Everybody who can edit has their own slider on it: a press on the
 * scale puts it there, a drag moves it, letting go sends it. The sliders are
 * kept in the meter and change one at a time, through the `mood` message, like
 * the entries of a to-do list.
 *
 * Whose slider is whose: the server gives every person a `voter` value that
 * only their own browsers know. The key of their slider on a meter is the
 * first 32 hex digits of SHA-256 of `voter:meter id`; the server computes the
 * same for every change, so nobody moves another person's slider, and a key
 * tells nobody else whose it is.
 */

import { sha256Hex } from '@/lib/sha256'

import { cornerAt, type PlaceSnap } from './actions'
import type { Point } from './geometry'
import {
  newId,
  type BoardElement,
  type MoodData,
  type MoodElement,
  type MoodVote,
} from './model'
import type { BoardStore } from './store'

/** One change of the sliders of a meter. */
export type MoodOp =
  { op: 'set'; value: number } | { op: 'unset' } | { op: 'clear' }

/** The strip is a sixth of the meter's height, and never thinner than this, in board units. */
export const MOOD_STRIP_MIN = 14

/** The highest value of a slider; the lowest is 0. */
export const MOOD_MAX = 100

/** The longest name a slider carries, as the server allows it. */
export const MOOD_NAME_MAX = 80

/** How a new meter compares to a new note: wider than high. */
const NEW_WIDTH = 2.5
const NEW_HEIGHT = 0.85

/** How far down from its top the strip of a meter reaches, in board units. */
export function moodStripHeight(meter: MoodElement): number {
  return Math.min(meter.data.h / 2, Math.max(MOOD_STRIP_MIN, meter.data.h / 6))
}

/** Whether a point on the board lies on the strip of a meter, rather than on its scale. */
export function onMoodStrip(meter: MoodElement, point: Point): boolean {
  return point.y < meter.data.y + moodStripHeight(meter)
}

/** Where the parts of a meter lie, in board units. */
export interface MoodLayout {
  /** The scale runs from `left` to `right` at the height `y`. */
  left: number
  right: number
  y: number
  /** The thickness of the scale. */
  thickness: number
  /** The middles of the sad and the happy face, and their radius. */
  sad: Point
  happy: Point
  face: number
  /** The radius of a slider. */
  knob: number
  /** The top and bottom of the room below the strip. */
  top: number
  bottom: number
}

export function moodLayout(meter: MoodElement): MoodLayout {
  const { x, y, w, h } = meter.data
  const top = y + moodStripHeight(meter)
  const bottom = y + h
  const body = bottom - top
  const pad = Math.max(4, Math.min(12, body * 0.08, w * 0.03))
  const face = Math.max(4, Math.min(body * 0.22, w * 0.06))
  const middle = top + body / 2
  const left = x + pad + face * 2 + pad
  const right = Math.max(left + 1, x + w - pad - face * 2 - pad)
  const knob = Math.max(4, Math.min(body * 0.13, (right - left) / 16, 14))
  return {
    left,
    right,
    y: middle,
    thickness: Math.max(2, Math.min(knob * 0.7, 10)),
    sad: { x: x + pad + face, y: middle },
    happy: { x: x + w - pad - face, y: middle },
    face,
    knob,
    top,
    bottom,
  }
}

/** The value a point on the scale stands for. */
export function moodValueAt(meter: MoodElement, point: Point): number {
  const { left, right } = moodLayout(meter)
  const share = (point.x - left) / (right - left)
  return Math.round(Math.max(0, Math.min(1, share)) * MOOD_MAX)
}

/** Where on the board a value lies along the scale. */
export function moodX(layout: MoodLayout, value: number): number {
  return layout.left + ((layout.right - layout.left) * value) / MOOD_MAX
}

/** One slider as it is drawn. */
export interface Knob {
  key: string
  value: number
  name?: string
  x: number
  y: number
  mine: boolean
}

/**
 * The sliders of a meter as they are drawn: on the scale, or, where they would
 * hide one another, in rows above and below it in turn, as far as there is
 * room. The person's own slider comes last, so that it lies on top.
 */
export function knobsOf(
  meter: MoodElement,
  mine: string | null,
  layout = moodLayout(meter),
): Knob[] {
  const { knob } = layout
  const step = knob * 2 + 2
  const room = Math.max(0, Math.floor((layout.bottom - layout.top) / step - 1))
  const rows: number[] = [0]
  for (let i = 1; i <= room; i++) {
    rows.push(i % 2 === 1 ? -Math.ceil(i / 2) : i / 2)
  }
  const lastX = new Map<number, number>()
  const sorted = [...meter.data.votes].sort((a, b) => a.value - b.value)
  const knobs = sorted.map((vote) => {
    const x = moodX(layout, vote.value)
    let row = rows.find(
      (candidate) =>
        lastX.get(candidate) === undefined ||
        x - lastX.get(candidate)! >= knob * 2,
    )
    if (row === undefined) {
      // No room left: where the last slider lies furthest away.
      row = rows.reduce((best, candidate) =>
        lastX.get(candidate)! < lastX.get(best)! ? candidate : best,
      )
    }
    lastX.set(row, x)
    return {
      key: vote.key,
      value: vote.value,
      ...(vote.name === undefined ? {} : { name: vote.name }),
      x,
      y: layout.y + row * step,
      mine: vote.key === mine,
    }
  })
  return [
    ...knobs.filter((one) => !one.mine),
    ...knobs.filter((one) => one.mine),
  ]
}

/** The average of the sliders, or null without any. */
export function moodAverage(meter: MoodElement): number | null {
  const { votes } = meter.data
  if (votes.length === 0) {
    return null
  }
  return Math.round(
    votes.reduce((sum, vote) => sum + vote.value, 0) / votes.length,
  )
}

/** The key of the slider of the person with this voter value on a meter. */
export function moodKey(voter: string, meterId: string): string {
  return sha256Hex(`${voter}:${meterId}`).slice(0, 32)
}

/** A meter's sliders after one change, as the server makes it; the same list when nothing changes. */
export function withMoodOp(
  data: MoodData,
  op: MoodOp,
  key: string,
  name: string | undefined,
): MoodVote[] {
  const { votes } = data
  switch (op.op) {
    case 'set': {
      const value = Math.max(0, Math.min(MOOD_MAX, Math.round(op.value)))
      const named = name
        ?.replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, MOOD_NAME_MAX)
      const vote: MoodVote = { key, value }
      if (data.named === true && named !== undefined && named !== '') {
        vote.name = named
      }
      const index = votes.findIndex((other) => other.key === key)
      if (index === -1) {
        return [...votes, vote]
      }
      const before = votes[index]
      if (before.value === vote.value && before.name === vote.name) {
        return votes
      }
      return votes.map((other, at) => (at === index ? vote : other))
    }
    case 'unset':
      return votes.some((other) => other.key === key)
        ? votes.filter((other) => other.key !== key)
        : votes
    case 'clear':
      return votes.length === 0 ? votes : []
  }
}

export function newMeter(
  corner: Point,
  size: { w: number; h: number },
  z: number,
): MoodElement {
  return {
    id: newId(),
    type: 'mood',
    z,
    version: 0,
    data: {
      x: corner.x,
      y: corner.y,
      w: size.w,
      h: size.h,
      votes: [],
    },
  }
}

/** Puts an anonymous meter on the board, its middle at the point. */
export function placeMeter(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const note = store.newNoteSize()
  const size = {
    w: Math.round(note.w * NEW_WIDTH),
    h: Math.round(note.h * NEW_HEIGHT),
  }
  const meter = newMeter(
    cornerAt({ x: center.x - size.w / 2, y: center.y - size.h / 2 }, snap),
    size,
    store.top(),
  )
  store.run(() => store.set(meter))
  store.select([meter.id])
  store.setTool('select')
}

/** Whether a meter's sliders carry no names. */
export function isAnonymousMood(element: BoardElement | undefined): boolean {
  return element?.type === 'mood' && element.data.named !== true
}

/** How far around an anonymous meter the pointer is hidden already, in board units, so that nobody sees it come close. */
export const HIDE_AROUND = 16

/**
 * Whether a point of the board lies on, or just around, an anonymous meter:
 * there the others do not see the pointer, before a press as well.
 */
export function onAnonymousMeter(
  point: Point,
  elements: readonly BoardElement[],
): boolean {
  return elements.some(
    (element) =>
      isAnonymousMood(element) &&
      element.type === 'mood' &&
      point.x >= element.data.x - HIDE_AROUND &&
      point.x <= element.data.x + element.data.w + HIDE_AROUND &&
      point.y >= element.data.y - HIDE_AROUND &&
      point.y <= element.data.y + element.data.h + HIDE_AROUND,
  )
}

/** The one selected meter, if exactly one element is selected and it is a meter. */
export function selectedMeter(store: BoardStore): MoodElement | undefined {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'mood'
    ? selected[0]
    : undefined
}

/** Makes the selected meter named or anonymous. */
export function setMoodNamed(store: BoardStore, named: boolean) {
  const meter = selectedMeter(store)
  if (
    meter === undefined ||
    !store.canEdit ||
    meter.data.locked === true ||
    (meter.data.named === true) === named
  ) {
    return
  }
  const data = { ...meter.data }
  if (named) {
    data.named = true
  } else {
    delete data.named
  }
  store.run(() => store.set({ ...meter, data }))
}
