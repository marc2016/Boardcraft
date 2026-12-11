/**
 * Where elements are: their bounds, whether a point hits them, how they move
 * and change size, and where a line meets the element it is attached to.
 * Everything is in board coordinates.
 */

import {
  isBox,
  MIN_SIZE,
  TEXT_SIZES,
  type BoardElement,
  type BoxElement,
  type LineElement,
  type LineEnd,
} from './model'
import { linesHeight, wrapText } from './text'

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

// ---- Text on elements -------------------------------------------------------------

export interface TextLayout {
  lines: string[]
  fontSize: number
  /** The box the lines are set in. */
  box: Box
}

/** Round shapes leave less room for text than their bounds suggest: this share of each side. */
function textShare(element: BoxElement): number {
  if (element.type !== 'shape') {
    return 1
  }
  return element.data.shape === 'ellipse'
    ? 0.72
    : element.data.shape === 'diamond'
      ? 0.54
      : 1
}

function textArea(element: BoxElement): Box {
  const { x, y, w } = element.data
  if (element.type === 'text') {
    return { x, y, w, h: 0 }
  }
  const { h } = element.data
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

export function textLayout(element: BoxElement): TextLayout {
  const fontSize =
    element.type === 'text' ? TEXT_SIZES[element.data.size] : ELEMENT_FONT_SIZE
  const box = textArea(element)
  const lines = wrapText(element.data.text, box.w, fontSize)
  if (element.type === 'text') {
    box.h = linesHeight(lines.length, fontSize)
  }
  return { lines, fontSize, box }
}

/** A note or a shape made high enough for its text. Other elements are returned as they are. */
export function grownToFitText<T extends BoardElement>(element: T): T {
  if (element.type !== 'note' && element.type !== 'shape') {
    return element
  }
  const layout = textLayout(element)
  const needed =
    (linesHeight(layout.lines.length, layout.fontSize) + 2 * TEXT_PADDING) /
    textShare(element)
  if (element.data.text === '' || needed <= element.data.h) {
    return element
  }
  return { ...element, data: { ...element.data, h: Math.ceil(needed) } }
}

// ---- Bounds -----------------------------------------------------------------------

export function boundsOf(element: BoardElement, scene: Scene): Box {
  switch (element.type) {
    case 'note':
    case 'shape':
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
    case 'pen': {
      const { points, width } = element.data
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
      const [from, to] = lineEnds(element, scene)
      return {
        x: Math.min(from.x, to.x),
        y: Math.min(from.y, to.y),
        w: Math.abs(to.x - from.x),
        h: Math.abs(to.y - from.y),
      }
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

function centerOf(box: Box): Point {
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
function attached(end: LineEnd, scene: Scene): BoxElement | undefined {
  const element = end.element !== undefined ? scene(end.element) : undefined
  return element !== undefined && isBox(element) ? element : undefined
}

/** Where a line from the centre of the element towards `toward` crosses the element's outline. */
export function outlinePoint(
  element: BoxElement,
  toward: Point,
  scene: Scene,
): Point {
  const box = boundsOf(element, scene)
  const center = centerOf(box)
  const dx = toward.x - center.x
  const dy = toward.y - center.y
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
  return { x: center.x + dx * scale, y: center.y + dy * scale }
}

/** The two points a line is drawn between. */
export function lineEnds(line: LineElement, scene: Scene): [Point, Point] {
  const { from, to } = line.data
  const fromElement = attached(from, scene)
  const toElement = attached(to, scene)
  const aim = (end: LineEnd, element: BoxElement | undefined): Point =>
    element ? centerOf(boundsOf(element, scene)) : { x: end.x, y: end.y }
  const fromAim = aim(from, fromElement)
  const toAim = aim(to, toElement)
  return [
    fromElement ? outlinePoint(fromElement, toAim, scene) : fromAim,
    toElement ? outlinePoint(toElement, fromAim, scene) : toAim,
  ]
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
      return contains(boundsOf(element, scene), point, tolerance / 2)
    case 'pen': {
      const { points, width } = element.data
      const reach = width / 2 + tolerance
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
      return false
    }
    case 'line': {
      const [from, to] = lineEnds(element, scene)
      return (
        distanceToSegment(point, from, to) <= element.data.width / 2 + tolerance
      )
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
  switch (element.type) {
    case 'note':
    case 'shape':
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

/** The three corners of an arrowhead at `tip` for a line that comes from `from`. */
export function arrowHead(from: Point, tip: Point, width: number): string {
  const angle = Math.atan2(tip.y - from.y, tip.x - from.x)
  const length = 8 + width * 2.5
  const spread = 0.45
  const corner = (side: number) =>
    `${tip.x - length * Math.cos(angle + side * spread)},${tip.y - length * Math.sin(angle + side * spread)}`
  return `${tip.x},${tip.y} ${corner(1)} ${corner(-1)}`
}
