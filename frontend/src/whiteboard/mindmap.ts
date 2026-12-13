/**
 * Mind maps: the tree that topics form, its layout, the colours and widths of
 * its branches and the moves of the keys along it. Everything here is pure: it
 * reads topics and returns what follows from them, the same in every browser.
 * What changes the board is in `mindmapActions.ts`.
 */

import { contrast, rgbOf } from './contrast'
import {
  LIGHT_TEXT_COLOR,
  SHAPE_COLORS,
  TEXT_COLOR,
  shapeBackground,
  type BoardElement,
  type ShapeColor,
  type TopicData,
  type TopicElement,
  type TopicSide,
  TOPIC_SIDES,
} from './model'
import { LINE_HEIGHT, linesHeight, textWidth, wrapText } from './text'

// ---- Size of a topic ------------------------------------------------------------------

/** Font sizes of the centre and of every other topic. */
export const CENTRE_FONT_SIZE = 20
export const TOPIC_FONT_SIZE = 16
/** The largest widths; longer texts wrap. */
export const CENTRE_MAX_WIDTH = 320
export const TOPIC_MAX_WIDTH = 240
/** The smallest width, so that an empty topic can still be hit. */
export const TOPIC_MIN_WIDTH = 56
/** The space between the edge of a topic and its text. */
export const CENTRE_PADDING = { x: 20, y: 12 }
export const TOPIC_PADDING = { x: 12, y: 6 }

/** Whether the topic is stored as a centre: it names no topic above. */
function storedAsCentre(data: Pick<TopicData, 'parent'>): boolean {
  return data.parent === undefined
}

export function topicFontSize(data: Pick<TopicData, 'parent'>): number {
  return storedAsCentre(data) ? CENTRE_FONT_SIZE : TOPIC_FONT_SIZE
}

export function topicPadding(data: Pick<TopicData, 'parent'>): {
  x: number
  y: number
} {
  return storedAsCentre(data) ? CENTRE_PADDING : TOPIC_PADDING
}

/** The space between a mark and the text, as a share of the font size. */
const MARK_GAP = 0.35

/** The side of the square a topic's mark is drawn in: one line of its text. */
export function markSize(data: Pick<TopicData, 'parent'>): number {
  return topicFontSize(data) * LINE_HEIGHT
}

/** The width a topic's mark takes before its text, gap included; 0 without a mark. */
export function markSpace(
  data: Pick<TopicData, 'parent' | 'emoji' | 'icon'>,
): number {
  return data.emoji === undefined && data.icon === undefined
    ? 0
    : markSize(data) + topicFontSize(data) * MARK_GAP
}

/** Where a topic's mark is drawn: at the start of its first line. */
export function markBox(data: Pick<TopicData, 'parent' | 'x' | 'y'>): {
  x: number
  y: number
  w: number
  h: number
} {
  const padding = topicPadding(data)
  const side = markSize(data)
  return { x: data.x + padding.x, y: data.y + padding.y, w: side, h: side }
}

/** The size a topic takes for its mark and text: as wide as its longest line, up to the largest width. */
export function topicSize(
  data: Pick<TopicData, 'parent' | 'text' | 'emoji' | 'icon'>,
): {
  w: number
  h: number
} {
  const fontSize = topicFontSize(data)
  const padding = topicPadding(data)
  const max = storedAsCentre(data) ? CENTRE_MAX_WIDTH : TOPIC_MAX_WIDTH
  const mark = markSpace(data)
  const lines = wrapText(data.text, max - 2 * padding.x - mark, fontSize)
  const widest = Math.max(0, ...lines.map((line) => textWidth(line, fontSize)))
  return {
    w: Math.ceil(
      Math.min(max, Math.max(TOPIC_MIN_WIDTH, widest + 2 * padding.x + mark)),
    ),
    h: Math.ceil(linesHeight(lines.length, fontSize) + 2 * padding.y),
  }
}

/** The topic at the size of its text; the same object if that is its size already. */
export function sizedTopic(topic: TopicElement): TopicElement {
  const { w, h } = topicSize(topic.data)
  return w === topic.data.w && h === topic.data.h
    ? topic
    : { ...topic, data: { ...topic.data, w, h } }
}

// ---- The tree -------------------------------------------------------------------------

export interface TopicNode {
  topic: TopicElement
  /** The topic it hangs from, as the board shows it: none for a centre. */
  parent: string | undefined
  /** The topics hanging from it, in their order. */
  children: string[]
  /** 0 for the centre, 1 for a main topic, and so on. */
  depth: number
  centre: string
  /** The main topic of its branch; undefined for a centre. */
  main: string | undefined
  /** The side of its branch; undefined for a centre. */
  side: TopicSide | undefined
}

export type Forest = ReadonlyMap<string, TopicNode>

function byOrder(a: TopicElement, b: TopicElement): number {
  return a.data.order !== b.data.order
    ? a.data.order - b.data.order
    : a.id < b.id
      ? -1
      : a.id > b.id
        ? 1
        : 0
}

/**
 * The trees of all topics among the elements. A topic whose topic above is not
 * among them is a centre. Where the topics above form a ring, which crossing
 * changes can cause, the topic of the ring with the smallest id is a centre.
 */
export function forestOf(elements: Iterable<BoardElement>): Forest {
  const topics = new Map<string, TopicElement>()
  for (const element of elements) {
    if (element.type === 'topic') {
      topics.set(element.id, element)
    }
  }
  const parent = new Map<string, string | undefined>()
  for (const topic of topics.values()) {
    const above = topic.data.parent
    parent.set(
      topic.id,
      above !== undefined && above !== topic.id && topics.has(above)
        ? above
        : undefined,
    )
  }
  // Break rings: walk up from every topic; a walk that meets itself found one.
  const done = new Set<string>()
  for (const start of [...topics.keys()].sort()) {
    const path: string[] = []
    const onPath = new Set<string>()
    let at: string | undefined = start
    while (at !== undefined && !done.has(at) && !onPath.has(at)) {
      path.push(at)
      onPath.add(at)
      at = parent.get(at)
    }
    if (at !== undefined && onPath.has(at)) {
      const ring = path.slice(path.indexOf(at))
      parent.set([...ring].sort()[0], undefined)
    }
    path.forEach((id) => done.add(id))
  }
  const children = new Map<string, TopicElement[]>()
  for (const [id, above] of parent) {
    if (above !== undefined) {
      const list = children.get(above)
      if (list === undefined) {
        children.set(above, [topics.get(id)!])
      } else {
        list.push(topics.get(id)!)
      }
    }
  }
  const forest = new Map<string, TopicNode>()
  const visit = (
    topic: TopicElement,
    depth: number,
    centre: string,
    main: string | undefined,
    side: TopicSide | undefined,
  ) => {
    const below = (children.get(topic.id) ?? []).sort(byOrder)
    forest.set(topic.id, {
      topic,
      parent: parent.get(topic.id),
      children: below.map((child) => child.id),
      depth,
      centre,
      main,
      side,
    })
    for (const child of below) {
      const childMain = depth === 0 ? child.id : main
      const childSide = depth === 0 ? sideOf(child.data.side) : side
      visit(child, depth + 1, centre, childMain, childSide)
    }
  }
  for (const topic of topics.values()) {
    if (parent.get(topic.id) === undefined) {
      visit(topic, 0, topic.id, undefined, undefined)
    }
  }
  return forest
}

/** The topic and every topic below it, the topic first. */
export function branchOf(forest: Forest, id: string): string[] {
  const ids: string[] = []
  const stack = [id]
  while (stack.length > 0) {
    const next = stack.pop()!
    const node = forest.get(next)
    if (node === undefined) {
      continue
    }
    ids.push(next)
    stack.push(...[...node.children].reverse())
  }
  return ids
}

/** The number of topics below a topic. */
export function countBelow(forest: Forest, id: string): number {
  return branchOf(forest, id).length - 1
}

/** Every topic of the map the topic belongs to. */
export function mapOf(forest: Forest, id: string): string[] {
  const node = forest.get(id)
  return node === undefined ? [] : branchOf(forest, node.centre)
}

/** The ids hidden in folded branches, and the lines with an end at one of them. */
export function hiddenIds(
  elements: readonly BoardElement[],
  forest: Forest,
): Set<string> {
  const hidden = new Set<string>()
  for (const node of forest.values()) {
    if (node.topic.data.folded && node.parent !== undefined) {
      for (const id of branchOf(forest, node.topic.id).slice(1)) {
        hidden.add(id)
      }
    }
  }
  if (hidden.size === 0) {
    return hidden
  }
  for (const element of elements) {
    if (
      element.type === 'line' &&
      ((element.data.from.element !== undefined &&
        hidden.has(element.data.from.element)) ||
        (element.data.to.element !== undefined &&
          hidden.has(element.data.to.element)))
    ) {
      hidden.add(element.id)
    }
  }
  return hidden
}

/** Whether the branch of a topic is folded so that its children are hidden. A centre does not fold. */
export function isFolded(node: TopicNode): boolean {
  return (
    node.topic.data.folded &&
    node.parent !== undefined &&
    node.children.length > 0
  )
}

// ---- Colours and widths ----------------------------------------------------------------

/** The colours main topics get in turn, chosen to be told apart. */
export const BRANCH_COLORS: readonly ShapeColor[] = [
  'blue',
  'orange',
  'green',
  'purple',
  'red',
  'teal',
  'magenta',
  'brown',
  'lime',
  'cyan',
  'pink',
  'yellow',
]
export const CENTRE_COLOR: ShapeColor = 'ink'

/** The colour of a topic: its own on a centre or a main topic, its main topic's further out. */
export function topicColor(forest: Forest, id: string): ShapeColor {
  const node = forest.get(id)
  if (node === undefined) {
    return CENTRE_COLOR
  }
  if (node.depth === 0) {
    return node.topic.data.color ?? CENTRE_COLOR
  }
  const main = forest.get(node.main!)!
  if (main.topic.data.color !== undefined) {
    return main.topic.data.color
  }
  // A main topic without a colour, from a browser that did not give one: by its place.
  const siblings = forest.get(node.centre)!.children
  return BRANCH_COLORS[siblings.indexOf(main.topic.id) % BRANCH_COLORS.length]
}

/** The first colour of the order that no main topic of the centre has. */
export function freeBranchColor(forest: Forest, centre: string): ShapeColor {
  const node = forest.get(centre)
  const taken = new Set(
    (node?.children ?? []).map((id) => topicColor(forest, id)),
  )
  return (
    BRANCH_COLORS.find((color) => !taken.has(color)) ??
    BRANCH_COLORS[(node?.children.length ?? 0) % BRANCH_COLORS.length]
  )
}

/** The width of the line to a topic of this depth: thick at the centre, thinner outwards. */
export function branchWidth(depth: number): number {
  return depth <= 1 ? 6 : depth === 2 ? 4 : depth === 3 ? 3 : 2
}

/** The colour lines and outlines of a branch are drawn in. */
export function branchStroke(color: ShapeColor): string {
  return SHAPE_COLORS[color].stroke
}

/** How a topic is drawn, from its place in its map. */
export interface TopicLook {
  depth: number
  color: ShapeColor
  /** The background, or none for topics further out than the main topics. */
  fill: string | null
  /** The outline of a main topic, the underline of a deeper one; none on the centre. */
  stroke: string | null
  text: string
}

/** The background of a main topic: a pale tint of its colour. */
const MAIN_FILL_OPACITY = 20

export function topicLook(forest: Forest, id: string): TopicLook {
  return lookOf(forest.get(id)?.depth ?? 0, topicColor(forest, id))
}

/** How a topic of a depth and colour is drawn. */
export function lookOf(depth: number, color: ShapeColor): TopicLook {
  if (depth === 0) {
    const background = shapeBackground(color, 100)
    const text =
      contrast(rgbOf(LIGHT_TEXT_COLOR), background) >
      contrast(rgbOf(TEXT_COLOR), background)
        ? LIGHT_TEXT_COLOR
        : TEXT_COLOR
    return { depth, color, fill: SHAPE_COLORS[color].fill, stroke: null, text }
  }
  if (depth === 1) {
    const [r, g, b] = shapeBackground(color, MAIN_FILL_OPACITY)
    return {
      depth,
      color,
      fill: `rgb(${Math.round(r)} ${Math.round(g)} ${Math.round(b)})`,
      stroke: branchStroke(color),
      text: TEXT_COLOR,
    }
  }
  return {
    depth,
    color,
    fill: null,
    stroke: branchStroke(color),
    text: TEXT_COLOR,
  }
}

// ---- Order and sides --------------------------------------------------------------------

/** The order for a topic right after `after` among `siblings`, or at the end without `after`. */
export function orderAfter(
  forest: Forest,
  siblings: readonly string[],
  after?: string,
): number {
  const orders = siblings.map((id) => forest.get(id)!.topic.data.order)
  if (orders.length === 0) {
    return 0
  }
  const index = after === undefined ? -1 : siblings.indexOf(after)
  if (index === -1 || index === siblings.length - 1) {
    return Math.max(...orders) + 1
  }
  return (orders[index] + orders[index + 1]) / 2
}

/** The order for a topic put at `index` among `siblings`, which do not hold it. */
export function orderAt(
  forest: Forest,
  siblings: readonly string[],
  index: number,
): number {
  const orders = siblings.map((id) => forest.get(id)!.topic.data.order)
  if (orders.length === 0) {
    return 0
  }
  if (index <= 0) {
    return orders[0] - 1
  }
  if (index >= orders.length) {
    return orders[orders.length - 1] + 1
  }
  return (orders[index - 1] + orders[index]) / 2
}

// ---- Directions -------------------------------------------------------------------------

/** The side a topic says it lies on; anything unknown, from a newer browser, is the right. */
export function sideOf(value: unknown): TopicSide {
  return TOPIC_SIDES.includes(value as TopicSide)
    ? (value as TopicSide)
    : 'right'
}

/** Whether a branch on this side grows up or down, its children side by side. */
export function isVertical(side: TopicSide): boolean {
  return side === 'up' || side === 'down'
}

/** +1 where a branch grows towards larger coordinates (right, down), -1 otherwise. */
export function signOf(side: TopicSide): 1 | -1 {
  return side === 'right' || side === 'down' ? 1 : -1
}

export function oppositeSide(side: TopicSide): TopicSide {
  return side === 'right'
    ? 'left'
    : side === 'left'
      ? 'right'
      : side === 'up'
        ? 'down'
        : 'up'
}

/**
 * The side of a box a point lies on: by how far it lies outside the box along
 * each axis, so that a point just below the right end of a wide centre is on
 * its right. Inside the box, by the nearer edge relative to the box's size.
 */
export function sideAround(
  box: Pick<TopicData, 'x' | 'y' | 'w' | 'h'>,
  point: { x: number; y: number },
): TopicSide {
  const dx = point.x - (box.x + box.w / 2)
  const dy = point.y - (box.y + box.h / 2)
  const outX = Math.abs(dx) - box.w / 2
  const outY = Math.abs(dy) - box.h / 2
  const vertical =
    outX <= 0 && outY <= 0
      ? Math.abs(dy) / Math.max(1, box.h) > Math.abs(dx) / Math.max(1, box.w)
      : outY > outX
  return vertical ? (dy < 0 ? 'up' : 'down') : dx < 0 ? 'left' : 'right'
}

/**
 * The side for a new main topic that the editor did not choose: the right or
 * the left, whichever holds fewer topics, the right one when even. Up and down
 * are only ever chosen by the editor.
 */
export function sideForNewMain(forest: Forest, centre: string): TopicSide {
  let right = 0
  let left = 0
  for (const id of forest.get(centre)?.children ?? []) {
    const side = sideOf(forest.get(id)!.topic.data.side)
    if (side === 'left') {
      left += branchOf(forest, id).length
    } else if (side === 'right') {
      right += branchOf(forest, id).length
    }
  }
  return left < right ? 'left' : 'right'
}

/** The children of a topic that lie on one side; for any topic but the centre all of them. */
export function childrenOnSide(
  forest: Forest,
  id: string,
  side: TopicSide | undefined,
): string[] {
  const node = forest.get(id)
  if (node === undefined) {
    return []
  }
  if (node.depth > 0 || side === undefined) {
    return node.children
  }
  return node.children.filter(
    (child) => sideOf(forest.get(child)!.topic.data.side) === side,
  )
}

/** The topics a topic is placed among: its siblings on its side, itself included. */
export function siblingsOf(forest: Forest, id: string): string[] {
  const node = forest.get(id)
  if (node === undefined || node.parent === undefined) {
    return [id]
  }
  return childrenOnSide(forest, node.parent, node.side)
}

// ---- Layout -----------------------------------------------------------------------------

/** The space between a topic and its children on the right and left, from the centre and further out. */
export const MAIN_GAP_X = 72
export const GAP_X = 40
/** The space between a topic and its children above and below, from the centre and further out. */
export const MAIN_GAP_V = 48
export const GAP_V = 28
/** The space between the branches of siblings, of main topics and further out. */
export const MAIN_GAP_Y = 24
export const GAP_Y = 10

type Box = Pick<TopicData, 'x' | 'y' | 'w' | 'h'>

/** The coordinate along the direction of a branch, and the size that way. */
function along(box: Box, vertical: boolean): { at: number; size: number } {
  return vertical ? { at: box.y, size: box.h } : { at: box.x, size: box.w }
}

/** The coordinate across the direction of a branch, and the size that way. */
function across(box: Box, vertical: boolean): { at: number; size: number } {
  return vertical ? { at: box.x, size: box.w } : { at: box.y, size: box.h }
}

/**
 * Where every shown topic of the map with the centre `centre` goes: main topics
 * right, left, above and below the centre as their side says, and children
 * away from the centre beside their topic, stacked in their order across the
 * direction of their branch and centred on it. Branches above and below keep
 * clear of those on the right and left. The centre stays where it is. Topics in
 * folded branches are left out.
 */
export function layoutOf(
  forest: Forest,
  centre: string,
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>()
  const root = forest.get(centre)
  if (root === undefined) {
    return positions
  }
  // The room a branch takes across its direction; every topic lies on one side only.
  const blocks = new Map<string, number>()
  const blockOf = (id: string, vertical: boolean): number => {
    const known = blocks.get(id)
    if (known !== undefined) {
      return known
    }
    const node = forest.get(id)!
    let block = across(node.topic.data, vertical).size
    if (!isFolded(node) && node.children.length > 0) {
      block = Math.max(block, stackOf(node.children, node.depth + 1, vertical))
    }
    blocks.set(id, block)
    return block
  }
  const stackOf = (
    ids: readonly string[],
    depth: number,
    vertical: boolean,
  ): number =>
    ids.reduce((sum, id) => sum + blockOf(id, vertical), 0) +
    Math.max(0, ids.length - 1) * (depth <= 1 ? MAIN_GAP_Y : GAP_Y)

  /**
   * Places `ids` beyond `edge`, the line along the branch where the gap to
   * them begins, stacked across it and centred on `middle`.
   */
  const place = (
    ids: readonly string[],
    edge: number,
    middle: number,
    depth: number,
    side: TopicSide,
  ) => {
    const vertical = isVertical(side)
    const sign = signOf(side)
    const gap = vertical
      ? depth <= 1
        ? MAIN_GAP_V
        : GAP_V
      : depth <= 1
        ? MAIN_GAP_X
        : GAP_X
    const gapAcross = depth <= 1 ? MAIN_GAP_Y : GAP_Y
    let start = middle - stackOf(ids, depth, vertical) / 2
    for (const id of ids) {
      const node = forest.get(id)!
      const own = along(node.topic.data, vertical).size
      const size = across(node.topic.data, vertical).size
      const block = blockOf(id, vertical)
      const a = sign > 0 ? edge + gap : edge - gap - own
      const c = start + (block - size) / 2
      const at = vertical
        ? { x: Math.round(c), y: Math.round(a) }
        : { x: Math.round(a), y: Math.round(c) }
      positions.set(id, at)
      if (!isFolded(node) && node.children.length > 0) {
        const placed = { ...node.topic.data, ...at }
        const there = along(placed, vertical)
        place(
          node.children,
          sign > 0 ? there.at + there.size : there.at,
          across(placed, vertical).at + size / 2,
          depth + 1,
          side,
        )
      }
      start += block + gapAcross
    }
  }

  const middle = (box: Box, vertical: boolean) =>
    across(box, vertical).at + across(box, vertical).size / 2
  const data = root.topic.data
  positions.set(centre, { x: data.x, y: data.y })
  for (const side of ['right', 'left'] as const) {
    place(
      childrenOnSide(forest, centre, side),
      side === 'right' ? data.x + data.w : data.x,
      middle(data, false),
      1,
      side,
    )
  }
  // Above and below: as close to the centre as the branches on the right and left allow.
  const besides = [...positions].filter(([id]) => id !== centre)
  for (const side of ['down', 'up'] as const) {
    const ids = childrenOnSide(forest, centre, side)
    if (ids.length === 0) {
      continue
    }
    const width = stackOf(ids, 1, true)
    const left = middle(data, true) - width / 2
    const right = left + width
    let edge = side === 'down' ? data.y + data.h : data.y
    for (const [id, at] of besides) {
      const { w, h } = forest.get(id)!.topic.data
      if (at.x >= right || at.x + w <= left) {
        continue
      }
      edge = side === 'down' ? Math.max(edge, at.y + h) : Math.min(edge, at.y)
    }
    place(ids, edge, middle(data, true), 1, side)
  }
  return positions
}

// ---- Moving along the tree --------------------------------------------------------------

export type TreeKey = TopicSide

/** The topic an arrow key goes to from a topic, or the topic itself where there is none. */
export function topicTowards(forest: Forest, id: string, key: TreeKey): string {
  const node = forest.get(id)
  if (node === undefined) {
    return id
  }
  if (node.depth === 0) {
    return childrenOnSide(forest, id, key)[0] ?? id
  }
  const side = node.side ?? 'right'
  if (key === oppositeSide(side)) {
    return node.parent ?? id
  }
  if (key === side) {
    return isFolded(node) ? id : (node.children[0] ?? id)
  }
  // Across the branch: left and up go to the sibling before, right and down to the one after.
  const siblings = siblingsOf(forest, id)
  const index = siblings.indexOf(id) + signOf(key)
  return siblings[index] ?? id
}
