/**
 * Where elements are: their bounds, whether a point hits them, how they move
 * and change size, and where a line meets the element it is attached to.
 * Everything is in board coordinates.
 */

import {
  isAttachable,
  MIN_SIZE,
  TIMER_MIN_SIZE,
  VIDEO_MIN_SIZE,
  LINK_MIN_SIZE,
  PARKING_MIN,
  routeOf,
  TEXT_SIZES,
  type BoardElement,
  type HeadKind,
  type AttachableElement,
  type LineElement,
  type TextBoxElement,
  type LineEnd,
  type LineRoute,
  type Side,
} from './model'
import { getStroke } from 'perfect-freehand'
import { markSpace, topicFontSize, topicPadding } from './mindmap'
import { linesHeight, PLAIN_FACE, textWidth, wrapText, type Face } from './text'
import {
  faceOf,
  formatOf,
  SHAPE_TEXT_SIZES,
  type TextFormat,
} from './textFormat'
import { INBOX_MIN } from './inbox'
import { ROOM_EDGE, ROOM_HEADER, ROOM_MIN } from './roomLayout'
import { grabsMatrix, MATRIX_EDGE, MATRIX_MIN } from './matrixLayout'
import { todoLayout } from './todo'
import { rankingHeight } from './ranking'

export interface Point {
  x: number
  y: number
}

export interface Box {
  x: number
  y: number
  w: number
  h: number
}

/** Looks an element up by its id. Lines need it to find what they are attached to. */
export type Scene = (id: string) => BoardElement | undefined

/** The space between the edge of a note or a shape and its text. */
export const TEXT_PADDING = 12
/** The font size of text on notes and in shapes. */
export const ELEMENT_FONT_SIZE = 16
/** No to-do list is made narrower than this. */
export const TODO_MIN_WIDTH = 120

// ---- Text on elements -------------------------------------------------------------

export interface TextLayout {
  lines: string[]
  fontSize: number
  /** The box the lines are set in. */
  box: Box
  /** The face the lines are measured and drawn in. */
  face: Face
  /** The format of the text of a shape; missing for other elements, which place their text as they always do. */
  format?: TextFormat
}

/** Round shapes leave less room for text than their bounds suggest: this share of each side. */
function textShare(element: TextBoxElement): number {
  if (element.type !== 'shape') {
    return 1
  }
  return element.data.shape === 'ellipse'
    ? 0.72
    : element.data.shape === 'diamond'
      ? 0.54
      : 1
}

function textArea(element: TextBoxElement): Box {
  const { x, y, w } = element.data
  if (element.type === 'text') {
    return { x, y, w, h: 0 }
  }
  const { h } = element.data
  if (element.type === 'topic') {
    const padding = topicPadding(element.data)
    const mark = markSpace(element.data)
    return {
      x: x + padding.x + mark,
      y: y + padding.y,
      w: Math.max(w - 2 * padding.x - mark, ELEMENT_FONT_SIZE),
      h: Math.max(h - 2 * padding.y, 0),
    }
  }
  const share = textShare(element)
  const innerW = Math.max(w * share - 2 * TEXT_PADDING, ELEMENT_FONT_SIZE)
  const innerH = Math.max(h * share - 2 * TEXT_PADDING, 0)
  return {
    x: x + (w - innerW) / 2,
    y: y + (h - innerH) / 2,
    w: innerW,
    h: innerH,
  }
}

/** The smallest size the text of a sticky note is set in before the note grows instead. */
export const NOTE_MIN_FONT_SIZE = 10

/**
 * The smallest size of all for the text of a note that was made elsewhere too
 * small for it, by the assistant, an import or an older client: it is drawn this
 * small rather than spill out of the note, until someone makes the note larger.
 */
const NOTE_LAST_FONT_SIZE = 4

/**
 * The text of a sticky note in the largest size, from the usual one down to
 * `floor` in steps of a pixel, at which it fits the note; past `floor` it stays
 * there.
 */
function noteLayout(text: string, box: Box, floor: number): TextLayout {
  let fontSize = ELEMENT_FONT_SIZE
  let lines = wrapText(text, box.w, fontSize)
  while (fontSize > floor && linesHeight(lines.length, fontSize) > box.h) {
    fontSize -= 1
    lines = wrapText(text, box.w, fontSize)
  }
  return { lines, fontSize, box, face: PLAIN_FACE }
}

/**
 * How the text of an element is set. The text of a sticky note gets smaller
 * until it fits; a note that does not even fit it at the smallest usual size is
 * grown by `grownToFitText` where its text is typed, and drawn smaller still
 * where it was made elsewhere.
 */
export function textLayout(element: TextBoxElement): TextLayout {
  const box = textArea(element)
  if (element.type === 'shape') {
    const format = formatOf(element.data)
    const fontSize = SHAPE_TEXT_SIZES[format.size]
    const face = faceOf(format)
    const lines = wrapText(element.data.text, box.w, fontSize, face)
    return { lines, fontSize, box, face, format }
  }
  if (element.type === 'note') {
    return noteLayout(element.data.text, box, NOTE_LAST_FONT_SIZE)
  }
  const fontSize =
    element.type === 'text'
      ? TEXT_SIZES[element.data.size]
      : element.type === 'topic'
        ? topicFontSize(element.data)
        : ELEMENT_FONT_SIZE
  const lines = wrapText(element.data.text, box.w, fontSize)
  if (element.type === 'text') {
    box.h = linesHeight(lines.length, fontSize)
  }
  return { lines, fontSize, box, face: PLAIN_FACE }
}

/** Whether a point lies in the area a stroke encloses when it is closed from its end to its start. */
function insideStroke(point: Point, points: number[]): boolean {
  let inside = false
  const count = points.length / 2
  for (let i = 0, j = count - 1; i < count; j = i++) {
    const xi = points[2 * i]
    const yi = points[2 * i + 1]
    const xj = points[2 * j]
    const yj = points[2 * j + 1]
    if (
      yi > point.y !== yj > point.y &&
      point.x < ((xj - xi) * (point.y - yi)) / (yj - yi) + xi
    ) {
      inside = !inside
    }
  }
  return inside
}

/**
 * Where the first line of a layout starts and where its lines are anchored:
 * centred both ways for notes, shapes and topics, at the top left for free
 * text, and as the format says for a formatted shape.
 */
export function textPlacement(
  layout: TextLayout,
  centered: boolean,
): { x: number; top: number; anchor: 'start' | 'middle' | 'end' } {
  const { box, lines, fontSize } = layout
  const height = linesHeight(lines.length, fontSize)
  const align = layout.format?.align ?? (centered ? 'center' : 'left')
  const valign = layout.format?.valign ?? (centered ? 'middle' : 'top')
  return {
    x:
      align === 'left'
        ? box.x
        : align === 'right'
          ? box.x + box.w
          : box.x + box.w / 2,
    top:
      valign === 'top'
        ? box.y
        : valign === 'bottom'
          ? box.y + box.h - height
          : box.y + (box.h - height) / 2,
    anchor: align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle',
  }
}

/** A note or a shape made high enough for its text. Other elements are returned as they are. */
export function grownToFitText<T extends BoardElement>(element: T): T {
  if (element.type !== 'note' && element.type !== 'shape') {
    return element
  }
  const layout =
    element.type === 'note'
      ? noteLayout(element.data.text, textArea(element), NOTE_MIN_FONT_SIZE)
      : textLayout(element)
  const needed =
    (linesHeight(layout.lines.length, layout.fontSize) + 2 * TEXT_PADDING) /
    textShare(element)
  if (element.data.text === '' || needed <= element.data.h) {
    return element
  }
  return { ...element, data: { ...element.data, h: Math.ceil(needed) } }
}

// ---- Rotation ---------------------------------------------------------------------

/** The types that can be turned. */
export function isRotatable(element: BoardElement): boolean {
  return (
    element.type === 'note' ||
    element.type === 'shape' ||
    element.type === 'text' ||
    element.type === 'icon' ||
    element.type === 'emoji' ||
    element.type === 'image'
  )
}

/** The angle the element is turned by, in degrees clockwise; 0 for upright elements and types that do not turn. */
export function rotationOf(element: BoardElement): number {
  const rotation = element.data.rotation
  return isRotatable(element) &&
    typeof rotation === 'number' &&
    Number.isFinite(rotation)
    ? rotation
    : 0
}

/** The point turned by `degrees` clockwise around `center`. */
export function turned(point: Point, center: Point, degrees: number): Point {
  if (degrees === 0) {
    return point
  }
  const angle = (degrees * Math.PI) / 180
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const dx = point.x - center.x
  const dy = point.y - center.y
  return {
    x: center.x + dx * cos - dy * sin,
    y: center.y + dx * sin + dy * cos,
  }
}

/** The point on the board in the element's own upright frame: turned back around its centre. */
export function intoFrame(
  element: BoardElement,
  point: Point,
  scene: Scene,
): Point {
  const degrees = rotationOf(element)
  return degrees === 0
    ? point
    : turned(point, centerOf(frameOf(element, scene)), -degrees)
}

/** The point of the element's upright frame where it lies on the board. */
export function outOfFrame(
  element: BoardElement,
  point: Point,
  scene: Scene,
): Point {
  const degrees = rotationOf(element)
  return degrees === 0
    ? point
    : turned(point, centerOf(frameOf(element, scene)), degrees)
}

/** The corners of the element's frame where they lie on the board, clockwise from the top left. */
export function cornersOf(element: BoardElement, scene: Scene): Point[] {
  const box = frameOf(element, scene)
  return [
    { x: box.x, y: box.y },
    { x: box.x + box.w, y: box.y },
    { x: box.x + box.w, y: box.y + box.h },
    { x: box.x, y: box.y + box.h },
  ].map((corner) => outOfFrame(element, corner, scene))
}

/** Which way is out of a side of the element on the board, turned with it. */
export function sideNormal(element: BoardElement, side: Side): Point {
  return turned(SIDE_NORMAL[side], { x: 0, y: 0 }, rotationOf(element))
}

/** The side of the board that a side of the element faces most, turned with it. */
export function facingOnBoard(element: BoardElement, side: Side): Side {
  const normal = sideNormal(element, side)
  if (Math.abs(normal.x) > Math.abs(normal.y)) {
    return normal.x > 0 ? 'right' : 'left'
  }
  return normal.y > 0 ? 'bottom' : 'top'
}

// ---- Bounds -----------------------------------------------------------------------

/** The box around the element: for a turned element, around its turned corners. */
export function boundsOf(element: BoardElement, scene: Scene): Box {
  if (rotationOf(element) === 0) {
    return frameOf(element, scene)
  }
  const corners = cornersOf(element, scene)
  const xs = corners.map((corner) => corner.x)
  const ys = corners.map((corner) => corner.y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
}

/** The element's own box, upright: what it is turned around and resized in. The same as the bounds for an upright element. */
export function frameOf(element: BoardElement, scene: Scene): Box {
  switch (element.type) {
    case 'note':
    case 'shape':
    case 'icon':
    case 'emoji':
    case 'dot':
    case 'image':
    case 'video':
    case 'link':
    case 'timer':
    case 'topic':
    case 'parking':
    case 'inbox':
    case 'pad':
    case 'dotpool':
    case 'mood':
    case 'wheel':
    case 'poll':
    case 'table':
    case 'timeline':
    case 'room':
    case 'matrix':
      return {
        x: element.data.x,
        y: element.data.y,
        w: element.data.w,
        h: element.data.h,
      }
    case 'text':
      return {
        x: element.data.x,
        y: element.data.y,
        w: element.data.w,
        h: textLayout(element).box.h,
      }
    case 'todo':
      return {
        x: element.data.x,
        y: element.data.y,
        w: element.data.w,
        h: todoLayout(element.data).h,
      }
    case 'ranking':
      return {
        x: element.data.x,
        y: element.data.y,
        w: element.data.w,
        h: rankingHeight(element.data),
      }
    case 'pen': {
      const { points } = element.data
      const width = inkWidth(element.data)
      let minX = Infinity
      let minY = Infinity
      let maxX = -Infinity
      let maxY = -Infinity
      for (let i = 0; i < points.length; i += 2) {
        minX = Math.min(minX, points[i])
        maxX = Math.max(maxX, points[i])
        minY = Math.min(minY, points[i + 1])
        maxY = Math.max(maxY, points[i + 1])
      }
      return {
        x: minX - width / 2,
        y: minY - width / 2,
        w: maxX - minX + width,
        h: maxY - minY + width,
      }
    }
    case 'line': {
      const path = linePath(element, scene)
      const xs = path.map((point) => point.x)
      const ys = path.map((point) => point.y)
      const x = Math.min(...xs)
      const y = Math.min(...ys)
      const around = { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y }
      const label = lineLabelLayout(element, scene)
      return label === null ? around : union([around, label.box])!
    }
  }
}

export function union(boxes: Box[]): Box | null {
  if (boxes.length === 0) {
    return null
  }
  const x = Math.min(...boxes.map((box) => box.x))
  const y = Math.min(...boxes.map((box) => box.y))
  return {
    x,
    y,
    w: Math.max(...boxes.map((box) => box.x + box.w)) - x,
    h: Math.max(...boxes.map((box) => box.y + box.h)) - y,
  }
}

export function intersects(a: Box, b: Box): boolean {
  return (
    a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h
  )
}

export function boxFrom(a: Point, b: Point): Box {
  return {
    x: Math.min(a.x, b.x),
    y: Math.min(a.y, b.y),
    w: Math.abs(a.x - b.x),
    h: Math.abs(a.y - b.y),
  }
}

export function centerOf(box: Box): Point {
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

function contains(box: Box, point: Point, margin = 0): boolean {
  return (
    point.x >= box.x - margin &&
    point.x <= box.x + box.w + margin &&
    point.y >= box.y - margin &&
    point.y <= box.y + box.h + margin
  )
}

// ---- Lines and what they are attached to ---------------------------------------------

/** The element an end is attached to, if it is attached and the element is there. */
function attached(end: LineEnd, scene: Scene): AttachableElement | undefined {
  const element = end.element !== undefined ? scene(end.element) : undefined
  return element !== undefined && isAttachable(element) ? element : undefined
}

/** Where a line from the centre of the element towards `toward` crosses the element's outline. */
export function outlinePoint(
  element: AttachableElement,
  toward: Point,
  scene: Scene,
): Point {
  // A turned element is met in its own frame.
  const box = frameOf(element, scene)
  const center = centerOf(box)
  const aim = intoFrame(element, toward, scene)
  const dx = aim.x - center.x
  const dy = aim.y - center.y
  if ((dx === 0 && dy === 0) || box.w === 0 || box.h === 0) {
    return center
  }
  const halfW = box.w / 2
  const halfH = box.h / 2
  let scale: number
  if (element.type === 'shape' && element.data.shape === 'ellipse') {
    scale = 1 / Math.hypot(dx / halfW, dy / halfH)
  } else if (element.type === 'shape' && element.data.shape === 'diamond') {
    scale = 1 / (Math.abs(dx) / halfW + Math.abs(dy) / halfH)
  } else {
    scale = Math.min(
      dx !== 0 ? halfW / Math.abs(dx) : Infinity,
      dy !== 0 ? halfH / Math.abs(dy) : Infinity,
    )
  }
  // The other end lies inside the element: there is no outline to cross on the way.
  if (scale >= 1) {
    return center
  }
  return outOfFrame(
    element,
    { x: center.x + dx * scale, y: center.y + dy * scale },
    scene,
  )
}

/** Which way is out of each side. */
export const SIDE_NORMAL: Record<Side, Point> = {
  top: { x: 0, y: -1 },
  right: { x: 1, y: 0 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
}

/** The docking point of a side: its middle, which lies on the outline of every kind of element. */
export function dockPoint(
  element: AttachableElement,
  side: Side,
  scene: Scene,
): Point {
  const box = frameOf(element, scene)
  const center = centerOf(box)
  const point = (): Point => {
    switch (side) {
      case 'top':
        return { x: center.x, y: box.y }
      case 'right':
        return { x: box.x + box.w, y: center.y }
      case 'bottom':
        return { x: center.x, y: box.y + box.h }
      case 'left':
        return { x: box.x, y: center.y }
    }
  }
  return outOfFrame(element, point(), scene)
}

/** The side a line from the centre of the element towards `toward` leaves through. */
export function facingSide(
  element: AttachableElement,
  toward: Point,
  scene: Scene,
): Side {
  const box = frameOf(element, scene)
  const center = centerOf(box)
  const aim = intoFrame(element, toward, scene)
  const dx = (aim.x - center.x) / Math.max(box.w / 2, 1e-9)
  const dy = (aim.y - center.y) / Math.max(box.h / 2, 1e-9)
  if (Math.abs(dx) >= Math.abs(dy)) {
    return dx >= 0 ? 'right' : 'left'
  }
  return dy >= 0 ? 'bottom' : 'top'
}

/** Where an end of a line lies, which way it leaves its element, and the element's bounds. */
export interface RouteEnd {
  point: Point
  side?: Side
  box?: Box
}

/** Where the other end of a line aims at: its docking point, the centre of its element, or its place. */
function aimOf(
  end: LineEnd,
  element: AttachableElement | undefined,
  scene: Scene,
): Point {
  if (element === undefined) {
    return { x: end.x, y: end.y }
  }
  return end.side !== undefined
    ? dockPoint(element, end.side, scene)
    : centerOf(boundsOf(element, scene))
}

function routeEnd(
  end: LineEnd,
  element: AttachableElement | undefined,
  otherAim: Point,
  elbow: boolean,
  scene: Scene,
): RouteEnd {
  if (element === undefined) {
    return { point: { x: end.x, y: end.y } }
  }
  const box = boundsOf(element, scene)
  if (end.side !== undefined || elbow) {
    const side = end.side ?? facingSide(element, otherAim, scene)
    // A route leaves along the board's axes: a turned side leaves the way it faces most.
    return {
      point: dockPoint(element, side, scene),
      side: facingOnBoard(element, side),
      box,
    }
  }
  return { point: outlinePoint(element, otherAim, scene), box }
}

/**
 * Whether `toward` lies behind a side of the element: past the line through
 * that side towards the inside, or with `wholly`, past the element's opposite
 * side as well.
 */
export function isBehindSide(
  element: AttachableElement,
  side: Side,
  toward: Point,
  scene: Scene,
  wholly = false,
): boolean {
  const box = frameOf(element, scene)
  const aim = intoFrame(element, toward, scene)
  switch (side) {
    case 'top':
      return aim.y > box.y + (wholly ? box.h : 0)
    case 'right':
      return aim.x < box.x + (wholly ? 0 : box.w)
    case 'bottom':
      return aim.y < box.y + (wholly ? 0 : box.h)
    case 'left':
      return aim.x > box.x + (wholly ? box.w : 0)
  }
}

/**
 * The side a docked end is drawn at: the side it is docked at, or, while that
 * side turns away from the other end so that the line would cross its own
 * element, the side that faces the other end. A straight line crosses as soon
 * as the other end lies behind the side; elbow and curved lines leave the side
 * first and only cross or loop around once it lies behind the whole element.
 * The end stays docked at its side and goes back to it once the other end is
 * in front of it again.
 */
export function shownSide(
  element: AttachableElement,
  side: Side,
  toward: Point,
  route: LineRoute,
  scene: Scene,
): Side {
  return isBehindSide(element, side, toward, scene, route !== 'straight')
    ? facingSide(element, toward, scene)
    : side
}

/** The end as it is drawn: a docked end at the side it is shown at. */
function shownEnd(
  end: LineEnd,
  element: AttachableElement | undefined,
  otherAim: Point,
  route: LineRoute,
  scene: Scene,
): LineEnd {
  if (element === undefined || end.side === undefined) {
    return end
  }
  const side = shownSide(element, end.side, otherAim, route, scene)
  return side === end.side ? end : { ...end, side }
}

/** The ends of a line as the route between them needs them. */
export function routeEnds(
  line: LineElement,
  scene: Scene,
): [RouteEnd, RouteEnd] {
  const fromElement = attached(line.data.from, scene)
  const toElement = attached(line.data.to, scene)
  const route = routeOf(line)
  const elbow = route === 'elbow'
  // A docked end whose side turns away from the other end moves to the side facing it.
  const from = shownEnd(
    line.data.from,
    fromElement,
    aimOf(line.data.to, toElement, scene),
    route,
    scene,
  )
  const to = shownEnd(
    line.data.to,
    toElement,
    aimOf(line.data.from, fromElement, scene),
    route,
    scene,
  )
  const fromAim = aimOf(from, fromElement, scene)
  const toAim = aimOf(to, toElement, scene)
  return [
    routeEnd(from, fromElement, toAim, elbow, scene),
    routeEnd(to, toElement, fromAim, elbow, scene),
  ]
}

/** The points a line runs through: its two ends for a straight line, every corner as well for an elbow line. */
export function linePath(line: LineElement, scene: Scene): Point[] {
  const [from, to] = routeEnds(line, scene)
  switch (routeOf(line)) {
    case 'elbow':
      return elbowRoute(from, to)
    case 'curved':
      return curvedRoute(from, to)
    default:
      return [from.point, to.point]
  }
}

// ---- Curved routes ----------------------------------------------------------------

/** How many pieces a curved line is drawn and hit-tested as. */
export const CURVE_STEPS = 32

/**
 * Which way a curve leaves an end: out of its side when it is docked, else
 * horizontally or vertically, whichever is the longer way to the other end.
 */
function curveDirection(end: RouteEnd, other: Point): Point {
  if (end.side !== undefined) {
    return SIDE_NORMAL[end.side]
  }
  const dx = other.x - end.point.x
  const dy = other.y - end.point.y
  return Math.abs(dx) >= Math.abs(dy)
    ? { x: Math.sign(dx) || 1, y: 0 }
    : { x: 0, y: Math.sign(dy) }
}

/** A smooth curve between two ends, as a row of points close enough to look round. */
export function curvedRoute(start: RouteEnd, end: RouteEnd): Point[] {
  const a = start.point
  const b = end.point
  const length = Math.hypot(b.x - a.x, b.y - a.y)
  if (length === 0) {
    return [a, b]
  }
  const reach = Math.max(length * 0.4, ELBOW_STUB)
  const outA = curveDirection(start, b)
  const outB = curveDirection(end, a)
  const c1 = { x: a.x + outA.x * reach, y: a.y + outA.y * reach }
  const c2 = { x: b.x + outB.x * reach, y: b.y + outB.y * reach }
  const points: Point[] = []
  for (let i = 0; i <= CURVE_STEPS; i++) {
    const t = i / CURVE_STEPS
    const u = 1 - t
    const w0 = u * u * u
    const w1 = 3 * u * u * t
    const w2 = 3 * u * t * t
    const w3 = t * t * t
    points.push({
      x: w0 * a.x + w1 * c1.x + w2 * c2.x + w3 * b.x,
      y: w0 * a.y + w1 * c1.y + w2 * c2.y + w3 * b.y,
    })
  }
  return points
}

/** The two points a line is drawn between. */
export function lineEnds(line: LineElement, scene: Scene): [Point, Point] {
  const path = linePath(line, scene)
  return [path[0], path[path.length - 1]]
}

/** A line's path as a string of numbers, which `ElementView` can compare cheaply. */
export function pathKey(points: readonly Point[]): string {
  return points.map((point) => `${point.x} ${point.y}`).join(' ')
}

export function fromPathKey(key: string): Point[] {
  const numbers = key.split(' ').map(Number)
  const points: Point[] = []
  for (let i = 0; i + 1 < numbers.length; i += 2) {
    points.push({ x: numbers[i], y: numbers[i + 1] })
  }
  return points
}

// ---- Elbow routes -----------------------------------------------------------------

/** How far an elbow line runs straight out of a side before it may turn. */
export const ELBOW_STUB = 24
/** How much room an elbow line leaves around the elements at its ends. */
const ELBOW_MARGIN = 12
/** How far beyond both elements a line that goes around them runs. */
const ELBOW_AROUND = 24

function samePoint(a: Point, b: Point): boolean {
  return Math.abs(a.x - b.x) < 1e-6 && Math.abs(a.y - b.y) < 1e-6
}

/** The path without repeated points and without points in the middle of a straight run. */
function merged(points: readonly Point[]): Point[] {
  const result: Point[] = []
  for (const point of points) {
    if (result.length > 0 && samePoint(result[result.length - 1], point)) {
      continue
    }
    if (result.length >= 2) {
      const a = result[result.length - 2]
      const b = result[result.length - 1]
      const inRow =
        (Math.abs(a.x - b.x) < 1e-6 && Math.abs(b.x - point.x) < 1e-6) ||
        (Math.abs(a.y - b.y) < 1e-6 && Math.abs(b.y - point.y) < 1e-6)
      if (inRow) {
        result[result.length - 1] = point
        continue
      }
    }
    result.push(point)
  }
  return result
}

function direction(a: Point, b: Point): Point {
  return { x: Math.sign(b.x - a.x), y: Math.sign(b.y - a.y) }
}

/** Whether a horizontal or vertical segment runs through the inside of a box. */
function crosses(a: Point, b: Point, box: Box): boolean {
  const minX = Math.min(a.x, b.x)
  const maxX = Math.max(a.x, b.x)
  const minY = Math.min(a.y, b.y)
  const maxY = Math.max(a.y, b.y)
  return (
    minX < box.x + box.w && maxX > box.x && minY < box.y + box.h && maxY > box.y
  )
}

/** The box with `by` more on every side. */
export function grown(box: Box, by: number): Box {
  return { x: box.x - by, y: box.y - by, w: box.w + 2 * by, h: box.h + 2 * by }
}

function lengthOf(points: readonly Point[]): number {
  let length = 0
  for (let i = 1; i < points.length; i++) {
    length +=
      Math.abs(points[i].x - points[i - 1].x) +
      Math.abs(points[i].y - points[i - 1].y)
  }
  return length
}

/**
 * The route of an elbow line: out of each docked side by a stub, then joined
 * by horizontal and vertical segments. Of a few candidates the one with the
 * fewest bends wins, then the shortest, as long as it neither runs through the
 * elements at its ends nor turns back against a stub.
 */
export function elbowRoute(start: RouteEnd, end: RouteEnd): Point[] {
  const stubOf = (routeEnd: RouteEnd): Point =>
    routeEnd.side === undefined
      ? routeEnd.point
      : {
          x: routeEnd.point.x + SIDE_NORMAL[routeEnd.side].x * ELBOW_STUB,
          y: routeEnd.point.y + SIDE_NORMAL[routeEnd.side].y * ELBOW_STUB,
        }
  const s = stubOf(start)
  const e = stubOf(end)
  const boxes = [start.box, end.box].filter((box) => box !== undefined)
  const top = Math.min(s.y, e.y, ...boxes.map((box) => box.y)) - ELBOW_AROUND
  const bottom =
    Math.max(s.y, e.y, ...boxes.map((box) => box.y + box.h)) + ELBOW_AROUND
  const left = Math.min(s.x, e.x, ...boxes.map((box) => box.x)) - ELBOW_AROUND
  const right =
    Math.max(s.x, e.x, ...boxes.map((box) => box.x + box.w)) + ELBOW_AROUND
  const midX = (s.x + e.x) / 2
  const midY = (s.y + e.y) / 2
  const middles: Point[][] = [
    [
      { x: midX, y: s.y },
      { x: midX, y: e.y },
    ],
    [
      { x: s.x, y: midY },
      { x: e.x, y: midY },
    ],
    [{ x: e.x, y: s.y }],
    [{ x: s.x, y: e.y }],
    [
      { x: s.x, y: top },
      { x: e.x, y: top },
    ],
    [
      { x: right, y: s.y },
      { x: right, y: e.y },
    ],
    [
      { x: s.x, y: bottom },
      { x: e.x, y: bottom },
    ],
    [
      { x: left, y: s.y },
      { x: left, y: e.y },
    ],
  ]
  const obstacles = boxes.map((box) => grown(box, ELBOW_MARGIN))
  const full = (middle: Point[]) =>
    merged([start.point, s, ...middle, e, end.point])

  const valid = (middle: Point[]): boolean => {
    const inner = merged([s, ...middle, e])
    for (let i = 1; i < inner.length; i++) {
      if (obstacles.some((box) => crosses(inner[i - 1], inner[i], box))) {
        return false
      }
    }
    if (inner.length >= 2) {
      if (start.side !== undefined) {
        const out = SIDE_NORMAL[start.side]
        const first = direction(inner[0], inner[1])
        if (first.x === -out.x && first.y === -out.y) {
          return false
        }
      }
      if (end.side !== undefined) {
        const out = SIDE_NORMAL[end.side]
        const last = direction(inner[inner.length - 2], inner[inner.length - 1])
        if (last.x === out.x && last.y === out.y) {
          return false
        }
      }
    }
    return true
  }

  let best: Point[] | null = null
  let bestBends = Infinity
  let bestLength = Infinity
  for (const middle of middles) {
    if (!valid(middle)) {
      continue
    }
    const path = full(middle)
    const bends = path.length - 2
    const length = lengthOf(path)
    if (
      bends < bestBends ||
      (bends === bestBends && length < bestLength - 1e-6)
    ) {
      best = path
      bestBends = bends
      bestLength = length
    }
  }
  if (best !== null) {
    return best
  }
  const horizontal =
    start.side === undefined || start.side === 'left' || start.side === 'right'
  return full(horizontal ? middles[0] : middles[1])
}

/**
 * The line with every attached end set to where it is drawn right now. Called
 * before the element at an end is deleted, so that the end stays in place.
 */
export function withEndsWhereDrawn(
  line: LineElement,
  scene: Scene,
): LineElement {
  const [from, to] = lineEnds(line, scene)
  return {
    ...line,
    data: {
      ...line.data,
      from: { ...line.data.from, x: from.x, y: from.y },
      to: { ...line.data.to, x: to.x, y: to.y },
    },
  }
}

/** The line with the ends that were attached to one of these elements set free where they are drawn. */
export function detachedFrom(
  line: LineElement,
  ids: ReadonlySet<string>,
  scene: Scene,
): LineElement {
  const { from, to } = line.data
  const fromGone = from.element !== undefined && ids.has(from.element)
  const toGone = to.element !== undefined && ids.has(to.element)
  if (!fromGone && !toGone) {
    return line
  }
  const [fromPoint, toPoint] = lineEnds(line, scene)
  return {
    ...line,
    data: {
      ...line.data,
      from: fromGone ? { x: fromPoint.x, y: fromPoint.y } : from,
      to: toGone ? { x: toPoint.x, y: toPoint.y } : to,
    },
  }
}

// ---- Hitting ----------------------------------------------------------------------

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSquared = dx * dx + dy * dy
  const t =
    lengthSquared === 0
      ? 0
      : Math.max(
          0,
          Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSquared),
        )
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** Whether a point is on the element, give or take `tolerance`. */
export function hits(
  element: BoardElement,
  point: Point,
  tolerance: number,
  scene: Scene,
): boolean {
  switch (element.type) {
    case 'note':
    case 'shape':
    case 'text':
    case 'icon':
    case 'emoji':
    case 'dot':
    case 'image':
    case 'video':
    case 'link':
    case 'timer':
    case 'topic':
    case 'parking':
    case 'inbox':
    case 'pad':
    case 'dotpool':
    case 'mood':
    case 'wheel':
    case 'poll':
    case 'table':
    case 'timeline':
    case 'todo':
    case 'ranking':
      return contains(
        frameOf(element, scene),
        intoFrame(element, point, scene),
        tolerance / 2,
      )
    case 'matrix':
      // A matrix is grabbed by its axes, its edge and the titles of its quadrants: inside, the board stays free.
      return grabsMatrix(element, point, tolerance / 2 + MATRIX_EDGE)
    case 'room': {
      // A room is grabbed by its name or its edge: inside, the board stays free to select and pan.
      const frame = frameOf(element, scene)
      if (!contains(frame, point, tolerance / 2)) {
        return false
      }
      const edge = ROOM_EDGE + tolerance
      return (
        point.y <= frame.y + ROOM_HEADER ||
        point.x <= frame.x + edge ||
        point.x >= frame.x + frame.w - edge ||
        point.y >= frame.y + frame.h - edge
      )
    }
    case 'pen': {
      const { points } = element.data
      const reach = inkWidth(element.data) / 2 + tolerance
      if (points.length === 2) {
        return Math.hypot(point.x - points[0], point.y - points[1]) <= reach
      }
      for (let i = 0; i + 3 < points.length; i += 2) {
        const a = { x: points[i], y: points[i + 1] }
        const b = { x: points[i + 2], y: points[i + 3] }
        if (distanceToSegment(point, a, b) <= reach) {
          return true
        }
      }
      return element.data.fill !== undefined && insideStroke(point, points)
    }
    case 'line': {
      const path = linePath(element, scene)
      const reach = element.data.width / 2 + tolerance
      for (let i = 1; i < path.length; i++) {
        if (distanceToSegment(point, path[i - 1], path[i]) <= reach) {
          return true
        }
      }
      const label = lineLabelLayout(element, scene)
      return label !== null && contains(label.box, point, tolerance)
    }
  }
}

/** The topmost element at a point. `ordered` is from the lowest to the highest. */
export function elementAt(
  ordered: readonly BoardElement[],
  point: Point,
  tolerance: number,
  scene: Scene,
  accept: (element: BoardElement) => boolean = () => true,
): BoardElement | undefined {
  for (let i = ordered.length - 1; i >= 0; i--) {
    if (accept(ordered[i]) && hits(ordered[i], point, tolerance, scene)) {
      return ordered[i]
    }
  }
  return undefined
}

// ---- Moving and resizing -------------------------------------------------------------

export function moved<T extends BoardElement>(
  element: T,
  dx: number,
  dy: number,
): T {
  switch (element.type) {
    case 'note':
    case 'shape':
    case 'text':
    case 'icon':
    case 'emoji':
    case 'dot':
    case 'image':
    case 'video':
    case 'link':
    case 'timer':
    case 'topic':
    case 'parking':
    case 'inbox':
    case 'pad':
    case 'dotpool':
    case 'mood':
    case 'wheel':
    case 'poll':
    case 'table':
    case 'timeline':
    case 'todo':
    case 'ranking':
    case 'room':
    case 'matrix':
      return {
        ...element,
        data: {
          ...element.data,
          x: element.data.x + dx,
          y: element.data.y + dy,
        },
      }
    case 'pen':
      return {
        ...element,
        data: {
          ...element.data,
          points: element.data.points.map((value, index) =>
            index % 2 === 0 ? value + dx : value + dy,
          ),
        },
      }
    case 'line': {
      const shift = (end: LineEnd): LineEnd => ({
        ...end,
        x: end.x + dx,
        y: end.y + dy,
      })
      return {
        ...element,
        data: {
          ...element.data,
          from: shift(element.data.from),
          to: shift(element.data.to),
        },
      }
    }
  }
}

/** The element turned to `degrees`, kept within one turn; upright without the field. Only for types that turn. */
export function withRotation<T extends BoardElement>(
  element: T,
  degrees: number,
): T {
  const angle = (((Math.round(degrees * 100) / 100) % 360) + 360) % 360
  if (!isRotatable(element) || rotationOf(element) === angle) {
    return element
  }
  const data = { ...element.data }
  if (angle === 0) {
    delete data.rotation
  } else {
    data.rotation = angle
  }
  return { ...element, data } as T
}

/** A box with at least the smallest size, whichever way it was dragged. */
export function normalized(box: Box): Box {
  const w = Math.max(Math.abs(box.w), MIN_SIZE)
  const h = Math.max(Math.abs(box.h), MIN_SIZE)
  return {
    x: box.w < 0 ? box.x + box.w : box.x,
    y: box.h < 0 ? box.y + box.h : box.y,
    w,
    h,
  }
}

/**
 * The box of a drag at a corner handle (such as `nw`) made as wide and high as `from` is in proportion:
 * the side that grew or shrank more leads, and the corner across stays put.
 */
export function inProportion(from: Box, handle: string, to: Box): Box {
  if (handle.length !== 2 || from.w <= 0 || from.h <= 0) {
    return to
  }
  const scale = Math.max(to.w / from.w, to.h / from.h)
  const w = Math.max(from.w * scale, MIN_SIZE)
  const h = Math.max(from.h * scale, MIN_SIZE)
  return {
    x: handle.includes('w') ? from.x + from.w - w : from.x,
    y: handle.includes('n') ? from.y + from.h - h : from.y,
    w,
    h,
  }
}

/** Hundredths are finer than anything shown and spare the numbers their rounding tails. */
function neat(value: number): number {
  return Math.round(value * 100) / 100
}

/** The element as it is when the box `from`, which it lies in, is stretched to `to`. */
export function resized<T extends BoardElement>(
  element: T,
  from: Box,
  to: Box,
  scene: Scene,
): T {
  const scaleX = from.w > 0 ? to.w / from.w : 1
  const scaleY = from.h > 0 ? to.h / from.h : 1
  const mapX = (x: number) => neat(to.x + (x - from.x) * scaleX)
  const mapY = (y: number) => neat(to.y + (y - from.y) * scaleY)
  const degrees = rotationOf(element)
  if (degrees !== 0) {
    // A turned element keeps its shape among others: it grows evenly, and its centre keeps its place.
    const frame = frameOf(element, scene)
    const center = centerOf(frame)
    const scale = Math.min(scaleX, scaleY)
    const upright = resized(
      withRotation(element, 0),
      frame,
      { x: frame.x, y: frame.y, w: frame.w * scale, h: frame.h * scale },
      scene,
    )
    const grown = centerOf(frameOf(upright, scene))
    return withRotation(
      moved(upright, mapX(center.x) - grown.x, mapY(center.y) - grown.y),
      degrees,
    )
  }
  switch (element.type) {
    case 'note':
    case 'pad':
    case 'dotpool':
    case 'mood':
    case 'wheel':
    case 'poll':
    case 'shape':
    case 'image':
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), MIN_SIZE),
          h: Math.max(neat(element.data.h * scaleY), MIN_SIZE),
        },
      }
    case 'video':
      // A video keeps room for its frame and its play button, as the server asks.
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), VIDEO_MIN_SIZE.w),
          h: Math.max(neat(element.data.h * scaleY), VIDEO_MIN_SIZE.h),
        },
      }
    case 'link':
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), LINK_MIN_SIZE.w),
          h: Math.max(neat(element.data.h * scaleY), LINK_MIN_SIZE.h),
        },
      }
    case 'timer':
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), TIMER_MIN_SIZE.w),
          h: Math.max(neat(element.data.h * scaleY), TIMER_MIN_SIZE.h),
        },
      }
    case 'topic':
    case 'table':
    case 'timeline':
      // A topic takes the size of its text, a table that of its cells: among others they only move.
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
        },
      }
    case 'matrix':
      // A matrix keeps room for its axes and a note in each quadrant.
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), MATRIX_MIN.w),
          h: Math.max(neat(element.data.h * scaleY), MATRIX_MIN.h),
        },
      }
    case 'room':
      // A room keeps room for its name and a group's work; what lies in it stays where it is.
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), ROOM_MIN.w),
          h: Math.max(neat(element.data.h * scaleY), ROOM_MIN.h),
        },
      }
    case 'parking':
      // A lot keeps room for its label, its count and a row of cursors.
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), PARKING_MIN.w),
          h: Math.max(neat(element.data.h * scaleY), PARKING_MIN.h),
        },
      }
    case 'inbox':
      // An inbox keeps room for its header beside the code and one row of notes.
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), INBOX_MIN.w),
          h: Math.max(neat(element.data.h * scaleY), INBOX_MIN.h),
        },
      }
    case 'text':
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), MIN_SIZE * 2),
        },
      }
    case 'todo':
    case 'ranking':
      return {
        ...element,
        data: {
          ...element.data,
          x: mapX(element.data.x),
          y: mapY(element.data.y),
          w: Math.max(neat(element.data.w * scaleX), TODO_MIN_WIDTH),
        },
      }
    case 'icon':
    case 'dot':
    case 'emoji': {
      // Always square. Alone it follows the larger factor, so that a side
      // handle works too; among others it keeps its centre in its place in the
      // selection and follows the smaller factor.
      const { x, y, w } = element.data
      const alone =
        Math.abs(from.x - x) < 0.01 &&
        Math.abs(from.y - y) < 0.01 &&
        Math.abs(from.w - w) < 0.01 &&
        Math.abs(from.h - element.data.h) < 0.01
      if (alone) {
        const side = Math.max(neat(w * Math.max(scaleX, scaleY)), MIN_SIZE)
        return {
          ...element,
          data: { ...element.data, x: mapX(x), y: mapY(y), w: side, h: side },
        }
      }
      const side = Math.max(neat(w * Math.min(scaleX, scaleY)), MIN_SIZE)
      const centerX = to.x + (x + w / 2 - from.x) * scaleX
      const centerY = to.y + (y + element.data.h / 2 - from.y) * scaleY
      return {
        ...element,
        data: {
          ...element.data,
          x: neat(centerX - side / 2),
          y: neat(centerY - side / 2),
          w: side,
          h: side,
        },
      }
    }
    case 'pen':
      return {
        ...element,
        data: {
          ...element.data,
          points: element.data.points.map((value, index) =>
            index % 2 === 0 ? mapX(value) : mapY(value),
          ),
        },
      }
    case 'line': {
      const [fromPoint, toPoint] = lineEnds(element, scene)
      const map = (end: LineEnd, drawn: Point): LineEnd =>
        end.element !== undefined ? end : { x: mapX(drawn.x), y: mapY(drawn.y) }
      return {
        ...element,
        data: {
          ...element.data,
          from: map(element.data.from, fromPoint),
          to: map(element.data.to, toPoint),
        },
      }
    }
  }
}

// ---- Paths ------------------------------------------------------------------------

/** A freehand stroke as an SVG path that runs smoothly through its points. */
export function strokePath(points: readonly number[]): string {
  if (points.length < 4) {
    // A dot: a line of no length with round caps.
    return `M${points[0]} ${points[1]}L${points[0]} ${points[1]}`
  }
  let path = `M${points[0]} ${points[1]}`
  for (let i = 2; i + 3 < points.length; i += 2) {
    const midX = (points[i] + points[i + 2]) / 2
    const midY = (points[i + 1] + points[i + 3]) / 2
    path += `Q${points[i]} ${points[i + 1]} ${midX} ${midY}`
  }
  path += `L${points[points.length - 2]} ${points[points.length - 1]}`
  return path
}

/**
 * How much a stylus's pressure thins and thickens a stroke: a light touch draws
 * 1 − this times the chosen width, full pressure 1 + this times, and a middle
 * pressure exactly the chosen width.
 */
export const PRESSURE_THINNING = 0.6

/** Whether a stroke follows a stylus's pressure, with one pressure for each point. */
export function hasPressures(data: {
  points: readonly number[]
  pressures?: readonly number[]
}): boolean {
  return (
    data.pressures !== undefined &&
    data.pressures.length * 2 === data.points.length
  )
}

/** The widest a stroke can be drawn: its width, or more where a stylus pressed hard. */
export function inkWidth(data: {
  points: readonly number[]
  width: number
  pressures?: readonly number[]
}): number {
  return hasPressures(data) ? data.width * (1 + PRESSURE_THINNING) : data.width
}

/**
 * The outline of a stroke drawn with pressure, as a path to fill: wider where the
 * stylus pressed harder. It depends on the stroke alone, so everybody sees the same.
 */
export function strokeOutline(
  points: readonly number[],
  pressures: readonly number[],
  width: number,
): string {
  const input: [number, number, number][] = []
  for (let i = 0; i + 1 < points.length; i += 2) {
    input.push([points[i], points[i + 1], pressures[i / 2] ?? 0.5])
  }
  const outline = getStroke(input, {
    size: width,
    thinning: PRESSURE_THINNING,
    smoothing: 0.5,
    streamline: 0.25,
    easing: (pressure) => pressure,
    simulatePressure: false,
    last: true,
  })
  if (outline.length === 0) {
    return ''
  }
  const at = (value: number) => Math.round(value * 100) / 100
  let path = `M${at(outline[0][0])} ${at(outline[0][1])}Q`
  for (let i = 0; i < outline.length; i++) {
    const [x, y] = outline[i]
    const [nextX, nextY] = outline[(i + 1) % outline.length]
    path += `${at(x)} ${at(y)} ${at((x + nextX) / 2)} ${at((y + nextY) / 2)} `
  }
  return `${path.trimEnd()}Z`
}

/** The point halfway along a path, measured along it. */
export function pathMiddle(points: readonly Point[]): Point {
  let left = pathLength(points) / 2
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    const step = Math.hypot(b.x - a.x, b.y - a.y)
    if (step >= left && step > 0) {
      return {
        x: a.x + ((b.x - a.x) * left) / step,
        y: a.y + ((b.y - a.y) * left) / step,
      }
    }
    left -= step
  }
  return points[0]
}

/** The size of the words on a line. */
export const LINE_LABEL_SIZE = 16
/** How wide a line of a label grows before it wraps. */
export const LINE_LABEL_WIDTH = 240
/**
 * What a label lies on, so that its line does not run through the words: the colour
 * of the board, which the board sets; white in a picture of it.
 */
export const LINE_LABEL_BACKGROUND = 'var(--line-label-paper, #ffffff)'
/** The room between the words of a label and the edge of its background. */
export const LINE_LABEL_PADDING = 4

export interface LineLabelLayout {
  lines: string[]
  /** The background, which holds the lines with padding around them. */
  box: Box
  /** The middle of the line, where the label is centred. */
  center: Point
}

/** Where the label of a line lies, or null when the line has none. */
export function lineLabelLayout(
  line: LineElement,
  scene: Scene,
  text: string | undefined = line.data.label,
): LineLabelLayout | null {
  return labelOnPath(linePath(line, scene), text)
}

/** Where a label lies on a path of points, or null when there is no text. */
export function labelOnPath(
  points: readonly Point[],
  text: string | undefined,
): LineLabelLayout | null {
  if (text === undefined || text === '' || points.length === 0) {
    return null
  }
  const center = pathMiddle(points)
  const lines = wrapText(text, LINE_LABEL_WIDTH, LINE_LABEL_SIZE)
  const w =
    Math.max(...lines.map((row) => textWidth(row, LINE_LABEL_SIZE))) +
    2 * LINE_LABEL_PADDING
  const h = linesHeight(lines.length, LINE_LABEL_SIZE) + 2 * LINE_LABEL_PADDING
  return {
    lines,
    center,
    box: { x: center.x - w / 2, y: center.y - h / 2, w, h },
  }
}

/** The length of a path of points. */
export function pathLength(points: readonly Point[]): number {
  let length = 0
  for (let i = 1; i < points.length; i++) {
    length += Math.hypot(
      points[i].x - points[i - 1].x,
      points[i].y - points[i - 1].y,
    )
  }
  return length
}

/** The path with `atStart` cut off its start and `atEnd` off its end, measured along it. */
export function trimmedPath(
  points: readonly Point[],
  atStart: number,
  atEnd: number,
): Point[] {
  const fromStart = (path: Point[], cut: number): Point[] => {
    let left = cut
    for (let i = 1; i < path.length; i++) {
      const step = Math.hypot(
        path[i].x - path[i - 1].x,
        path[i].y - path[i - 1].y,
      )
      if (step >= left) {
        const start =
          step === 0
            ? path[i - 1]
            : {
                x: path[i - 1].x + ((path[i].x - path[i - 1].x) * left) / step,
                y: path[i - 1].y + ((path[i].y - path[i - 1].y) * left) / step,
              }
        return [start, ...path.slice(i)]
      }
      left -= step
    }
    return [path[path.length - 1]]
  }
  let path = atStart > 0 ? fromStart([...points], atStart) : [...points]
  if (atEnd > 0) {
    path = fromStart(path.reverse(), atEnd).reverse()
  }
  return path
}

/** What a head is drawn as: an SVG path, filled or stroked, and how far before the tip the line stops. */
export interface HeadShape {
  d: string
  filled: boolean
  inset: number
}

/** The head of a kind at `tip`, for a line that comes from `from`. */
export function headShape(
  kind: HeadKind,
  from: Point,
  tip: Point,
  width: number,
): HeadShape {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x)
  const u = { x: Math.cos(angle), y: Math.sin(angle) }
  const n = { x: -u.y, y: u.x }
  const at = (back: number, across: number) =>
    `${tip.x - u.x * back + n.x * across} ${tip.y - u.y * back + n.y * across}`
  switch (kind) {
    case 'arrow': {
      const length = 8 + width * 2.5
      const back = length * Math.cos(0.45)
      const across = length * Math.sin(0.45)
      return {
        d: `M${at(0, 0)}L${at(back, across)}L${at(back, -across)}Z`,
        filled: true,
        inset: 4 + width,
      }
    }
    case 'open': {
      const length = 8 + width * 2.5
      const back = length * Math.cos(0.45)
      const across = length * Math.sin(0.45)
      return {
        d: `M${at(back, across)}L${at(0, 0)}L${at(back, -across)}`,
        filled: false,
        inset: width / 2,
      }
    }
    case 'circle': {
      const r = 3 + width * 1.5
      return {
        d: `M${at(0, 0)}A${r} ${r} 0 1 1 ${at(2 * r, 0)}A${r} ${r} 0 1 1 ${at(0, 0)}Z`,
        filled: true,
        inset: r,
      }
    }
    case 'diamond': {
      const length = 12 + width * 3
      const half = 5 + width * 1.5
      return {
        d: `M${at(0, 0)}L${at(length / 2, half)}L${at(length, 0)}L${at(length / 2, -half)}Z`,
        filled: true,
        inset: length / 2,
      }
    }
    case 'bar': {
      const half = 5 + width * 1.5
      const back = 2 + width
      return {
        d: `M${at(back, half)}L${at(back, -half)}`,
        filled: false,
        inset: width / 2,
      }
    }
    case 'crowfoot': {
      const length = 10 + width * 2.5
      const half = 6 + width * 1.5
      return {
        d: `M${at(length, 0)}L${at(0, half)}M${at(length, 0)}L${at(0, 0)}M${at(length, 0)}L${at(0, -half)}`,
        filled: false,
        inset: width / 2,
      }
    }
  }
}

/** The three corners of an arrowhead at `tip` for a line that comes from `from`. */
export function arrowHead(from: Point, tip: Point, width: number): string {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x)
  const length = 8 + width * 2.5
  const spread = 0.45
  const corner = (side: number) =>
    `${tip.x - length * Math.cos(angle + side * spread)},${tip.y - length * Math.sin(angle + side * spread)}`
  return `${tip.x},${tip.y} ${corner(1)} ${corner(-1)}`
}
