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
} from './model'
import { linesHeight, textWidth, wrapText } from './text'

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

/** The size a topic takes for its text: as wide as its longest line, up to the largest width. */
export function topicSize(data: Pick<TopicData, 'parent' | 'text'>): {
  w: number
  h: number
} {
  const fontSize = topicFontSize(data)
  const padding = topicPadding(data)
  const max = storedAsCentre(data) ? CENTRE_MAX_WIDTH : TOPIC_MAX_WIDTH
  const lines = wrapText(data.text, max - 2 * padding.x, fontSize)
  const widest = Math.max(0, ...lines.map((line) => textWidth(line, fontSize)))
  return {
    w: Math.ceil(
      Math.min(max, Math.max(TOPIC_MIN_WIDTH, widest + 2 * padding.x)),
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
      const childSide = depth === 0 ? child.data.side : side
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

/** The side for a new main topic: the side with fewer topics, the right one when even. */
export function sideForNewMain(forest: Forest, centre: string): TopicSide {
  let right = 0
  let left = 0
  for (const id of forest.get(centre)?.children ?? []) {
    const count = branchOf(forest, id).length
    if (forest.get(id)!.topic.data.side === 'left') {
      left += count
    } else {
      right += count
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
    (child) => (forest.get(child)!.topic.data.side ?? 'right') === side,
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

/** The space between a topic and its children, from the centre and further out. */
export const MAIN_GAP_X = 72
export const GAP_X = 40
/** The space between the branches of siblings, of main topics and further out. */
export const MAIN_GAP_Y = 24
export const GAP_Y = 10

/**
 * Where every shown topic of the map with the centre `centre` goes: main topics
 * to the right and left of the centre, children beside their topic away from
 * the centre, stacked in their order and centred on it. The centre stays where
 * it is. Topics in folded branches are left out.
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
  const heights = new Map<string, number>()
  const heightOf = (id: string): number => {
    const known = heights.get(id)
    if (known !== undefined) {
      return known
    }
    const node = forest.get(id)!
    let height = node.topic.data.h
    if (!isFolded(node) && node.children.length > 0) {
      height = Math.max(height, stackHeight(node.children, node.depth + 1))
    }
    heights.set(id, height)
    return height
  }
  const stackHeight = (ids: readonly string[], depth: number): number =>
    ids.reduce((sum, id) => sum + heightOf(id), 0) +
    Math.max(0, ids.length - 1) * (depth <= 1 ? MAIN_GAP_Y : GAP_Y)

  const place = (
    ids: readonly string[],
    from: TopicData,
    depth: number,
    side: TopicSide,
  ) => {
    const gapX = depth <= 1 ? MAIN_GAP_X : GAP_X
    const gapY = depth <= 1 ? MAIN_GAP_Y : GAP_Y
    let top = from.y + from.h / 2 - stackHeight(ids, depth) / 2
    for (const id of ids) {
      const node = forest.get(id)!
      const { w, h } = node.topic.data
      const block = heightOf(id)
      const x = side === 'right' ? from.x + from.w + gapX : from.x - gapX - w
      const y = top + (block - h) / 2
      const at = { x: Math.round(x), y: Math.round(y) }
      positions.set(id, at)
      if (!isFolded(node) && node.children.length > 0) {
        place(
          node.children,
          { ...node.topic.data, x: at.x, y: at.y },
          depth + 1,
          side,
        )
      }
      top += block + gapY
    }
  }

  positions.set(centre, { x: root.topic.data.x, y: root.topic.data.y })
  for (const side of ['right', 'left'] as const) {
    place(childrenOnSide(forest, centre, side), root.topic.data, 1, side)
  }
  return positions
}

// ---- Moving along the tree --------------------------------------------------------------

export type TreeKey = 'left' | 'right' | 'up' | 'down'

/** The topic an arrow key goes to from a topic, or the topic itself where there is none. */
export function topicTowards(forest: Forest, id: string, key: TreeKey): string {
  const node = forest.get(id)
  if (node === undefined) {
    return id
  }
  if (node.depth === 0) {
    if (key === 'up' || key === 'down') {
      return id
    }
    return childrenOnSide(forest, id, key)[0] ?? id
  }
  const side = node.side ?? 'right'
  const towardsCentre = side === 'right' ? 'left' : 'right'
  if (key === towardsCentre) {
    return node.parent ?? id
  }
  if (key === 'left' || key === 'right') {
    return isFolded(node) ? id : (node.children[0] ?? id)
  }
  const siblings = siblingsOf(forest, id)
  const index = siblings.indexOf(id) + (key === 'up' ? -1 : 1)
  return siblings[index] ?? id
}
