/**
 * The layout of a 2×2 matrix (#387), in units of the board: its axis bands, its
 * quadrants, the places of its names and where it is grabbed. Apart from
 * `matrix.ts`, so that the geometry can use it.
 */

import type { Box, Point } from './geometry'
import type { MatrixElement } from './model'
import { countChipWidth } from './tableLayout'

/** How far outside its edge a matrix is still grabbed, besides the pointer's own tolerance. */
export const MATRIX_EDGE = 6

/** The band at the left and at the bottom that holds the axes and their names. */
export const AXIS_BAND = 44
/** The line at the top of each quadrant that holds its title and its count. */
export const TITLE_LINE = 40
/** The space around the content of a quadrant. */
export const QUADRANT_PADDING = 12
export const MATRIX_TITLE_SIZE = 18
export const MATRIX_AXIS_SIZE = 16
/** The smallest matrix: room for the axes and a note in each quadrant. */
export const MATRIX_MIN = { w: 400, h: 300 }
/** The longest name of an axis or title of a quadrant. */
export const MATRIX_NAME_MAX = 80
/** The part of a matrix that holds the quadrants: all but the axis bands at the left and the bottom. */
export function quadrantArea(matrix: MatrixElement): Box {
  const { x, y, w, h } = matrix.data
  return {
    x: x + AXIS_BAND,
    y,
    w: Math.max(w - AXIS_BAND, 0),
    h: Math.max(h - AXIS_BAND, 0),
  }
}

/** The boxes of the four quadrants, in their order. */
export function quadrantBoxes(matrix: MatrixElement): Box[] {
  const area = quadrantArea(matrix)
  const left = Math.round(area.w / 2)
  const top = Math.round(area.h / 2)
  return [
    { x: area.x, y: area.y, w: left, h: top },
    { x: area.x + left, y: area.y, w: area.w - left, h: top },
    { x: area.x, y: area.y + top, w: left, h: area.h - top },
    { x: area.x + left, y: area.y + top, w: area.w - left, h: area.h - top },
  ]
}

/** The quadrant a point inside the matrix's frame belongs to, by the middle of the quadrant area; none outside the frame. */
export function quadrantAt(
  matrix: MatrixElement,
  point: Point,
): number | undefined {
  const { x, y, w, h } = matrix.data
  if (point.x < x || point.x > x + w || point.y < y || point.y > y + h) {
    return undefined
  }
  const area = quadrantArea(matrix)
  const right = point.x >= area.x + Math.round(area.w / 2)
  const below = point.y >= area.y + Math.round(area.h / 2)
  return (below ? 2 : 0) + (right ? 1 : 0)
}

/** The parts of a matrix whose names are typed: the titles of the quadrants, then the axes. */
export type MatrixPart = 'q0' | 'q1' | 'q2' | 'q3' | 'x' | 'y'
export const MATRIX_PARTS: readonly MatrixPart[] = [
  'q0',
  'q1',
  'q2',
  'q3',
  'x',
  'y',
]

export function isMatrixPart(id: string): id is MatrixPart {
  return (MATRIX_PARTS as readonly string[]).includes(id)
}

/**
 * Where the name of a part is shown and typed. The y axis's name is drawn
 * turned up the left band; it is typed in a field across the band's middle.
 */
export function matrixPartBox(matrix: MatrixElement, part: MatrixPart): Box {
  const { x, y, h } = matrix.data
  const area = quadrantArea(matrix)
  if (part === 'x') {
    const w = Math.min(area.w - 2 * QUADRANT_PADDING, 360)
    return {
      x: area.x + (area.w - w) / 2,
      y: y + h - AXIS_BAND + 8,
      w,
      h: AXIS_BAND - 12,
    }
  }
  if (part === 'y') {
    const w = Math.min(area.h - 2 * QUADRANT_PADDING, 360)
    return { x, y: area.y + area.h / 2 - 16, w, h: 32 }
  }
  const box = quadrantBoxes(matrix)[Number(part[1])]
  const chip = matrix.data.hideCounts === true ? 0 : countChipWidth(99) + 8
  return {
    x: box.x + QUADRANT_PADDING,
    y: box.y + 4,
    w: Math.max(box.w - 2 * QUADRANT_PADDING - chip, 0),
    h: TITLE_LINE - 4,
  }
}

/** The part whose name lies under the point, if any. */
export function matrixPartAt(
  matrix: MatrixElement,
  point: Point,
): MatrixPart | undefined {
  const { x, y, w, h } = matrix.data
  if (point.x < x || point.x > x + w || point.y < y || point.y > y + h) {
    return undefined
  }
  const area = quadrantArea(matrix)
  if (point.x < area.x) {
    return 'y'
  }
  if (point.y > area.y + area.h) {
    return 'x'
  }
  const boxes = quadrantBoxes(matrix)
  const index = boxes.findIndex(
    (box) =>
      point.x >= box.x &&
      point.x <= box.x + box.w &&
      point.y >= box.y &&
      point.y <= box.y + TITLE_LINE,
  )
  return index < 0 ? undefined : (`q${index}` as MatrixPart)
}

/**
 * Whether a point grabs the matrix: its axis bands, its edge or the title line
 * of a quadrant. Inside the quadrants the board stays free.
 */
export function grabsMatrix(
  matrix: MatrixElement,
  point: Point,
  edge: number,
): boolean {
  const { x, y, w, h } = matrix.data
  if (
    point.x < x - edge ||
    point.x > x + w + edge ||
    point.y < y - edge ||
    point.y > y + h + edge
  ) {
    return false
  }
  return (
    point.x <= x + AXIS_BAND ||
    point.x >= x + w - edge ||
    point.y <= y + edge ||
    point.y >= y + h - AXIS_BAND ||
    matrixPartAt(matrix, point) !== undefined
  )
}
