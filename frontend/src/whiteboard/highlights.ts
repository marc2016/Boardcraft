/**
 * Highlights: elements somebody points everybody on the board to. They glow
 * for a moment; whoever does not see them gets a notice to jump there. Nothing
 * is stored. Plain TypeScript, so that the arithmetic can be tested alone.
 */

import type { Box } from './geometry'
import type { ElementType } from './model'

/** How long elements glow, in milliseconds. */
export const GLOW_DURATION = 3000

/** How long the notice stays when nobody answers it, in milliseconds. */
export const NOTICE_DURATION = 12000

/** How long the view glides to highlighted elements, in milliseconds. */
export const GLIDE_DURATION = 400

/** How many elements one highlight may point at; the server takes no more. */
export const HIGHLIGHT_MOST = 50

/** The room kept free around the elements when jumping, on the screen. */
const MARGIN = 48

export interface Glow {
  /** Unique while the board is open. */
  key: number
  ids: readonly string[]
  /** The sender's name, empty for one's own. */
  name: string
  /** An index into the colours of people. */
  color: number
  mine: boolean
}

export interface HighlightNotice {
  /** Unique while the board is open; a newer notice has a greater key. */
  key: number
  ids: readonly string[]
  name: string
  color: number
}

/** The part of the screen that islands leave free, in screen pixels. */
export interface Room {
  top: number
  bottom: number
  left: number
  right: number
}

export interface ViewPlace {
  x: number
  y: number
  zoom: number
}

/** Whether the whole box (on the board) lies inside the free room of the screen at this view. */
export function inView(box: Box, view: ViewPlace, room: Room): boolean {
  const left = box.x * view.zoom + view.x
  const top = box.y * view.zoom + view.y
  return (
    left >= room.left &&
    top >= room.top &&
    left + box.w * view.zoom <= room.right &&
    top + box.h * view.zoom <= room.bottom
  )
}

/**
 * The view that puts the box in the middle of the free room: at the current
 * zoom when it fits there, otherwise zoomed out just enough, never below
 * `least` and never in.
 */
export function viewAround(
  box: Box,
  view: ViewPlace,
  room: Room,
  least: number,
): ViewPlace {
  const width = Math.max(1, room.right - room.left - 2 * MARGIN)
  const height = Math.max(1, room.bottom - room.top - 2 * MARGIN)
  const fits = Math.min(width / Math.max(box.w, 1), height / Math.max(box.h, 1))
  const zoom = Math.max(least, Math.min(view.zoom, fits))
  const middle = {
    x: (room.left + room.right) / 2,
    y: (room.top + room.bottom) / 2,
  }
  return {
    zoom,
    x: middle.x - (box.x + box.w / 2) * zoom,
    y: middle.y - (box.y + box.h / 2) * zoom,
  }
}

/** A step of a glide from `from` to `to`, with `t` from 0 to 1, easing out. */
export function glideStep(
  from: ViewPlace,
  to: ViewPlace,
  t: number,
): ViewPlace {
  const eased = 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3)
  return {
    x: from.x + (to.x - from.x) * eased,
    y: from.y + (to.y - from.y) * eased,
    zoom: from.zoom + (to.zoom - from.zoom) * eased,
  }
}

/** The toolbar's name for each type, to say what is shown. */
const NAMES = {
  note: 'note',
  shape: 'shape',
  text: 'text',
  pen: 'pen',
  line: 'arrow',
  icon: 'icon',
  emoji: 'icon',
  image: 'image',
  timer: 'timer',
  video: 'video',
  link: 'link',
  topic: 'mindmap',
  parking: 'parking',
  todo: 'todo',
  inbox: 'inbox',
  pad: 'pad',
  dotpool: 'dotpool',
  dot: 'dotpool',
  wheel: 'wheel',
  mood: 'mood',
  ranking: 'ranking',
  poll: 'poll',
  table: 'table',
  timeline: 'timeline',
  room: 'room',
  matrix: 'matrix',
} as const satisfies Record<ElementType, string>

export type ShownKind = (typeof NAMES)[ElementType]

/** What is shown: one kind when all are of it, else null (say how many). */
export function shownKind(types: readonly ElementType[]): ShownKind | null {
  const kinds = new Set(types.map((type) => NAMES[type]))
  return kinds.size === 1 ? [...kinds][0] : null
}
