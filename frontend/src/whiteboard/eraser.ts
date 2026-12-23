/**
 * The eraser. It rubs out the parts of pen strokes it passes over: what remains
 * of a stroke are new strokes of their own, with everything else of the original.
 * Only geometry lives here; the canvas turns the pieces into elements.
 */

import type { Box, Point } from './geometry'
import { MAX_PEN_POINTS, type PenData } from './model'

/** The eraser's radius on the screen, in pixels; on the board it follows the zoom. */
export const ERASER_RADIUS = 10

/** One decimal is finer than any screen shows, as with the pen. */
function round(value: number): number {
  return Math.round(value * 10) / 10
}

function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const length = dx * dx + dy * dy
  const t =
    length === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length),
        )
  return Math.hypot(point.x - (a.x + t * dx), point.y - (a.y + t * dy))
}

function cross(o: Point, a: Point, b: Point): number {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
}

function crossing(a: Point, b: Point, c: Point, d: Point): boolean {
  const d1 = cross(c, d, a)
  const d2 = cross(c, d, b)
  const d3 = cross(a, b, c)
  const d4 = cross(a, b, d)
  return d1 * d2 < 0 && d3 * d4 < 0
}

/** The shortest distance between the segments a–b and c–d. */
export function segmentDistance(
  a: Point,
  b: Point,
  c: Point,
  d: Point,
): number {
  if (crossing(a, b, c, d)) {
    return 0
  }
  return Math.min(
    distanceToSegment(a, c, d),
    distanceToSegment(b, c, d),
    distanceToSegment(c, a, b),
    distanceToSegment(d, a, b),
  )
}

/** The box the eraser sweeps when it moves from one point to the next. */
export function sweptBox(from: Point, to: Point, radius: number): Box {
  const x = Math.min(from.x, to.x) - radius
  const y = Math.min(from.y, to.y) - radius
  return {
    x,
    y,
    w: Math.abs(to.x - from.x) + 2 * radius,
    h: Math.abs(to.y - from.y) + 2 * radius,
  }
}

/** A point of the cut stroke, with where it lies on the original: segment and share of it. */
interface Spot {
  x: number
  y: number
  index: number
  t: number
}

/** The fields of the stroke that hold one number per point, beside the points, such as pressures. */
function perPointFields(data: PenData, count: number): string[] {
  return Object.entries(data)
    .filter(
      ([key, value]) =>
        key !== 'points' &&
        Array.isArray(value) &&
        value.length === count &&
        value.every((entry) => typeof entry === 'number'),
    )
    .map(([key]) => key)
}

function pathLength(spots: readonly Spot[]): number {
  let length = 0
  for (let i = 1; i < spots.length; i++) {
    length += Math.hypot(
      spots[i].x - spots[i - 1].x,
      spots[i].y - spots[i - 1].y,
    )
  }
  return length
}

/**
 * Erases along the eraser's move from `from` to `to`, with the eraser's
 * radius, all in board units. Returns null when the stroke is not touched,
 * else the data of the pieces that remain, possibly none.
 */
export function erase(
  data: PenData,
  from: Point,
  to: Point,
  radius: number,
): PenData[] | null {
  const { points, width } = data
  const count = points.length / 2
  const reach = radius + width / 2
  if (count === 0) {
    return null
  }
  const at = (i: number): Point => ({ x: points[2 * i], y: points[2 * i + 1] })
  if (count === 1) {
    return distanceToSegment(at(0), from, to) <= reach ? [] : null
  }

  // Segments the eraser touches are divided finely, so that they are cut where it crossed them.
  const step = reach / 2
  const spots: Spot[] = [{ ...at(0), index: 0, t: 0 }]
  for (let i = 0; i + 1 < count; i++) {
    const a = at(i)
    const b = at(i + 1)
    if (segmentDistance(a, b, from, to) <= reach) {
      const parts = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / step)
      for (let j = 1; j < parts; j++) {
        const t = j / parts
        spots.push({
          x: round(a.x + (b.x - a.x) * t),
          y: round(a.y + (b.y - a.y) * t),
          index: i,
          t,
        })
      }
    }
    spots.push({ ...b, index: i + 1, t: 0 })
  }

  const gone = spots.map((spot) => distanceToSegment(spot, from, to) <= reach)
  if (!gone.includes(true)) {
    return null
  }

  const runs: Spot[][] = []
  let run: Spot[] = []
  spots.forEach((spot, i) => {
    if (gone[i]) {
      if (run.length > 0) {
        runs.push(run)
      }
      run = []
    } else {
      run.push(spot)
    }
  })
  if (run.length > 0) {
    runs.push(run)
  }

  const fields = perPointFields(data, count)
  const smallest = Math.max(1, width / 2)
  return runs
    .filter((piece) => pathLength(piece) >= smallest)
    .map((piece) => {
      // Added points give way first if a piece would be longer than a stroke may be.
      const kept =
        piece.length <= MAX_PEN_POINTS
          ? piece
          : piece
              .filter(
                (spot, i) => spot.t === 0 || i === 0 || i === piece.length - 1,
              )
              .slice(0, MAX_PEN_POINTS)
      const next: Record<string, unknown> = {
        ...data,
        points: kept.flatMap((spot) => [spot.x, spot.y]),
      }
      // A piece encloses another area than the whole stroke did, so it is a line only.
      delete next.fill
      delete next.fillOpacity
      for (const field of fields) {
        const values = (data as unknown as Record<string, number[]>)[field]
        next[field] = kept.map((spot) =>
          spot.t === 0
            ? values[spot.index]
            : Math.round(
                (values[spot.index] +
                  (values[spot.index + 1] - values[spot.index]) * spot.t) *
                  100,
              ) / 100,
        )
      }
      return next as unknown as PenData
    })
}
