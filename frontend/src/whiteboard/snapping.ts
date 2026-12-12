/**
 * Snapping: what is dragged catches on the grid and on the edges and centres
 * of the elements around it. Everything here is worked out from boxes alone,
 * so the canvas only feeds it and draws the guide lines it returns.
 */

import {
  boundsOf,
  intersects,
  type Box,
  type Point,
  type Scene,
} from './geometry'
import type { BoardElement } from './model'

/** The fine lines of the grid lie this far apart, in board units. */
export const GRID = 24
/** How close, in pixels of the screen, an edge has to come to another to catch on it. */
export const SNAP_DISTANCE = 8

/** One of the three lines of a box along an axis: its start, its centre, its end. */
export type Edge = 'start' | 'centre' | 'end'
const ALL_EDGES: readonly Edge[] = ['start', 'centre', 'end']

/** The lines of a box that follow the pointer, on each axis. */
export interface Moving {
  x: readonly Edge[]
  y: readonly Edge[]
}
/** A move: the whole box goes along. */
export const WHOLE: Moving = { x: ALL_EDGES, y: ALL_EDGES }

export interface SnapOptions {
  grid: boolean
  elements: boolean
  /** How close counts, in board units: `SNAP_DISTANCE` divided by the zoom. */
  tolerance: number
}

/** An element to catch on: its box and its lines, left, centre and right, top, centre and bottom. */
export interface SnapTarget {
  box: Box
  xs: readonly [number, number, number]
  ys: readonly [number, number, number]
}

/** A guide line along a shared edge or centre, in board units. */
export interface Guide {
  x1: number
  y1: number
  x2: number
  y2: number
}

/** The elements in the window to catch on: notes, shapes, text and strokes, not lines and not those excluded. */
export function snapTargets(
  elements: Iterable<BoardElement>,
  exclude: ReadonlySet<string>,
  window: Box,
  scene: Scene,
): SnapTarget[] {
  const targets: SnapTarget[] = []
  for (const element of elements) {
    if (element.type === 'line' || exclude.has(element.id)) {
      continue
    }
    const box = boundsOf(element, scene)
    if (!intersects(box, window)) {
      continue
    }
    targets.push({
      box,
      xs: [box.x, box.x + box.w / 2, box.x + box.w],
      ys: [box.y, box.y + box.h / 2, box.y + box.h],
    })
  }
  return targets
}

interface Axis {
  start: number
  size: number
}

function lineOf({ start, size }: Axis, edge: Edge): number {
  return edge === 'start'
    ? start
    : edge === 'centre'
      ? start + size / 2
      : start + size
}

/** The axis with its moving lines carried by `d`: shifted when both ends move, stretched when one does. */
function carried(
  { start, size }: Axis,
  moving: readonly Edge[],
  d: number,
): Axis {
  const fromStart = moving.includes('start')
  const fromEnd = moving.includes('end')
  if (fromStart && !fromEnd) {
    return { start: start + d, size: size - d }
  }
  if (fromEnd && !fromStart) {
    return { start, size: size + d }
  }
  return { start: start + d, size }
}

/** How far two boxes lie apart; 0 when they touch or overlap. */
function gap(a: Box, b: Box): number {
  const dx = Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w))
  const dy = Math.max(0, a.y - (b.y + b.h), b.y - (a.y + a.h))
  return Math.hypot(dx, dy)
}

interface Match {
  d: number
  line: number
  near: number
}

/** The nearest line of a target that one of the moving lines comes close enough to. */
function nearestMatch(
  axis: Axis,
  moving: readonly Edge[],
  lines: (target: SnapTarget) => readonly number[],
  box: Box,
  targets: readonly SnapTarget[],
  tolerance: number,
): Match | null {
  let best: Match | null = null
  for (const target of targets) {
    const near = gap(box, target.box)
    for (const edge of moving) {
      const value = lineOf(axis, edge)
      for (const line of lines(target)) {
        const d = line - value
        if (Math.abs(d) > tolerance) {
          continue
        }
        if (
          best === null ||
          Math.abs(d) < Math.abs(best.d) - 1e-9 ||
          (Math.abs(Math.abs(d) - Math.abs(best.d)) <= 1e-9 && near < best.near)
        ) {
          best = { d, line, near }
        }
      }
    }
  }
  return best
}

/** The leading moving line rounded to the grid: the start for a move, the dragged edge for a resize. */
function onGrid(axis: Axis, moving: readonly Edge[]): number {
  const edge = moving.includes('start') ? 'start' : moving[0]
  const value = lineOf(axis, edge)
  return Math.round(value / GRID) * GRID - value
}

/**
 * The box as it snaps: on each axis to the nearest line of an element within
 * the tolerance, or else to the grid. The guides show the element lines it
 * caught on, each from the box to the farthest element on that line.
 */
export function snapBox(
  box: Box,
  moving: Moving,
  targets: readonly SnapTarget[],
  options: SnapOptions,
): { box: Box; guides: Guide[] } {
  let xAxis: Axis = { start: box.x, size: box.w }
  let yAxis: Axis = { start: box.y, size: box.h }
  const xMatch =
    options.elements && moving.x.length > 0
      ? nearestMatch(
          xAxis,
          moving.x,
          (t) => t.xs,
          box,
          targets,
          options.tolerance,
        )
      : null
  const yMatch =
    options.elements && moving.y.length > 0
      ? nearestMatch(
          yAxis,
          moving.y,
          (t) => t.ys,
          box,
          targets,
          options.tolerance,
        )
      : null

  if (xMatch !== null) {
    xAxis = carried(xAxis, moving.x, xMatch.d)
  } else if (options.grid && moving.x.length > 0) {
    xAxis = carried(xAxis, moving.x, onGrid(xAxis, moving.x))
  }
  if (yMatch !== null) {
    yAxis = carried(yAxis, moving.y, yMatch.d)
  } else if (options.grid && moving.y.length > 0) {
    yAxis = carried(yAxis, moving.y, onGrid(yAxis, moving.y))
  }

  const snapped = {
    x: xAxis.start,
    y: yAxis.start,
    w: xAxis.size,
    h: yAxis.size,
  }
  const guides: Guide[] = []
  if (xMatch !== null) {
    const along = targets.filter((t) =>
      t.xs.some((line) => Math.abs(line - xMatch.line) <= 0.5),
    )
    const y1 = Math.min(snapped.y, ...along.map((t) => t.box.y))
    const y2 = Math.max(
      snapped.y + snapped.h,
      ...along.map((t) => t.box.y + t.box.h),
    )
    guides.push({ x1: xMatch.line, y1, x2: xMatch.line, y2 })
  }
  if (yMatch !== null) {
    const along = targets.filter((t) =>
      t.ys.some((line) => Math.abs(line - yMatch.line) <= 0.5),
    )
    const x1 = Math.min(snapped.x, ...along.map((t) => t.box.x))
    const x2 = Math.max(
      snapped.x + snapped.w,
      ...along.map((t) => t.box.x + t.box.w),
    )
    guides.push({ x1, y1: yMatch.line, x2, y2: yMatch.line })
  }
  return { box: snapped, guides }
}

/** A single point as it snaps: the corner of a shape being drawn, or of something being placed. */
export function snapPoint(
  point: Point,
  targets: readonly SnapTarget[],
  options: SnapOptions,
): { point: Point; guides: Guide[] } {
  const { box, guides } = snapBox(
    { ...point, w: 0, h: 0 },
    WHOLE,
    targets,
    options,
  )
  return { point: { x: box.x, y: box.y }, guides }
}

// ---- The switches, remembered on the device ---------------------------------------

export const SNAP_GRID_KEY = 'boardcraft.board.snap-grid'
export const SNAP_ELEMENTS_KEY = 'boardcraft.board.snap-elements'

/** Whether a switch is on. Without storage, or before any choice, it is. */
export function readSnapping(key: string): boolean {
  try {
    return localStorage.getItem(key) !== 'off'
  } catch {
    return true
  }
}

export function storeSnapping(key: string, on: boolean) {
  try {
    localStorage.setItem(key, on ? 'on' : 'off')
  } catch {
    // The choice then holds until the page is closed.
  }
}
