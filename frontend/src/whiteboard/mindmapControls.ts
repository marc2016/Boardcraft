/**
 * Geometry of what the board draws for mind maps beyond the topics: where
 * branch lines run and where the controls on topics lie. Drawn by
 * `MindMapLayer.tsx`.
 */

import type { Point, Scene } from './geometry'
import {
  branchStroke,
  countBelow,
  isFolded,
  isVertical,
  oppositeSide,
  signOf,
  topicColor,
  type Forest,
} from './mindmap'
import { TOPIC_SIDES, type TopicElement, type TopicSide } from './model'

/**
 * Where a line leaves a topic towards its children on a side, or meets it from
 * its topic above. On the right and left at the side facing that way, above
 * and below at the middle of the top or bottom edge.
 */
export function anchor(
  topic: TopicElement,
  depth: number,
  side: TopicSide,
  outgoing: boolean,
): Point {
  const { x, y, w, h } = topic.data
  // Outgoing lines leave on the side of the children; incoming ones meet the side facing the topic above.
  const towards = outgoing ? side : oppositeSide(side)
  if (isVertical(side)) {
    return { x: x + w / 2, y: towards === 'down' ? y + h : y }
  }
  const edgeX = towards === 'right' ? x + w : x
  // Topics further out than the main topics stand on their line: lines meet its ends.
  return { x: edgeX, y: depth >= 2 ? y + h : y + h / 2 }
}

/** The curve from a topic to one of its children, bending along the direction of the branch. */
export function branchPath(
  parent: TopicElement,
  parentDepth: number,
  child: TopicElement,
  side: TopicSide,
): string {
  const from = anchor(parent, parentDepth, side, true)
  const to = anchor(child, parentDepth + 1, side, false)
  if (isVertical(side)) {
    const middle = (from.y + to.y) / 2
    return `M${from.x} ${from.y}C${from.x} ${middle} ${to.x} ${middle} ${to.x} ${to.y}`
  }
  const middle = (from.x + to.x) / 2
  return `M${from.x} ${from.y}C${middle} ${from.y} ${middle} ${to.y} ${to.x} ${to.y}`
}

// ---- Controls on topics -----------------------------------------------------------------

export type TopicControlKind = 'fold' | 'child' | 'sibling'

export interface TopicControl {
  kind: TopicControlKind
  topic: string
  /** The middle of the control, in pixels of the screen. */
  at: Point
  /** Drawn radius, in pixels of the screen. */
  radius: number
  /** The number of hidden topics on a folded branch. */
  count?: number
  /** On a child button of a centre, the side the new main topic goes to. */
  side?: TopicSide
  color: string
}

/** How far outside a topic its fold button lies, and the buttons to add topics, in pixels of the screen. */
const FOLD_OFFSET = 12
const FOLD_RADIUS = 7
const FOLDED_RADIUS = 10
const ADD_OFFSET = 34
const ADD_RADIUS = 14
/** With a mouse, pen or trackpad the buttons to add topics are small, just beyond the fold button. */
const SMALL_ADD_OFFSET = 30
const SMALL_ADD_RADIUS = 8

/**
 * The controls shown on topics: a fold button on every shown topic with
 * children apart from centres, and, for editors, buttons to add a child and a
 * sibling on the one selected topic: small for a mouse, large with `touch`.
 */
export function topicControls(
  forest: Forest,
  shown: Scene,
  visible: (id: string) => boolean,
  toScreen: (point: Point) => Point,
  options: { canEdit: boolean; selected: string | undefined; touch?: boolean },
): TopicControl[] {
  const controls: TopicControl[] = []
  for (const node of forest.values()) {
    const topic = shown(node.topic.id)
    if (
      topic?.type !== 'topic' ||
      !visible(topic.id) ||
      node.parent === undefined ||
      node.children.length === 0
    ) {
      continue
    }
    // Readers see a folded branch but cannot unfold it.
    if (!options.canEdit && !isFolded(node)) {
      continue
    }
    const side = node.side ?? 'right'
    const edge = toScreen(anchor(topic, node.depth, side, true))
    const folded = isFolded(node)
    const radius = folded ? FOLDED_RADIUS : FOLD_RADIUS
    controls.push({
      kind: 'fold',
      topic: topic.id,
      at: beyond(edge, side, FOLD_OFFSET + radius - FOLD_RADIUS),
      radius,
      count: folded ? countBelow(forest, topic.id) : undefined,
      color: branchStroke(topicColor(forest, topic.id)),
    })
  }
  const selected =
    options.selected === undefined ? undefined : forest.get(options.selected)
  const topic = selected && shown(selected.topic.id)
  if (
    options.canEdit &&
    selected !== undefined &&
    topic?.type === 'topic' &&
    visible(topic.id)
  ) {
    const { x, y, w, h } = topic.data
    const color = branchStroke(topicColor(forest, topic.id))
    const offset = options.touch ? ADD_OFFSET : SMALL_ADD_OFFSET
    const addRadius = options.touch ? ADD_RADIUS : SMALL_ADD_RADIUS
    // Where a new child goes: on a centre one button per side, elsewhere one in the direction of the branch.
    const sides =
      selected.parent === undefined ? TOPIC_SIDES : [selected.side ?? 'right']
    for (const side of sides) {
      const edge = toScreen({
        x: side === 'right' ? x + w : side === 'left' ? x : x + w / 2,
        y: side === 'down' ? y + h : side === 'up' ? y : y + h / 2,
      })
      controls.push({
        kind: 'child',
        topic: topic.id,
        at: beyond(edge, side, offset),
        radius: addRadius,
        color,
        ...(selected.parent === undefined && { side }),
      })
    }
    if (selected.parent !== undefined) {
      // A sibling goes after the topic across its branch: below it on the sides, to its right above and below.
      const vertical = isVertical(selected.side ?? 'right')
      const after = toScreen(
        vertical ? { x: x + w, y: y + h / 2 } : { x: x + w / 2, y: y + h },
      )
      controls.push({
        kind: 'sibling',
        topic: topic.id,
        at: beyond(after, vertical ? 'right' : 'down', offset - 8),
        radius: addRadius,
        color,
      })
    }
  }
  return controls
}

/** The point `distance` pixels of the screen beyond `point` towards `side`. */
function beyond(point: Point, side: TopicSide, distance: number): Point {
  const step = signOf(side) * distance
  return isVertical(side)
    ? { x: point.x, y: point.y + step }
    : { x: point.x + step, y: point.y }
}

/** The control within `reach` of a point of the screen, the nearest if several are. */
export function controlAt(
  controls: readonly TopicControl[],
  screen: Point,
  reach: number,
): TopicControl | undefined {
  let nearest: TopicControl | undefined
  let distance = Infinity
  for (const control of controls) {
    const away = Math.hypot(screen.x - control.at.x, screen.y - control.at.y)
    if (away <= Math.max(reach, control.radius) && away < distance) {
      nearest = control
      distance = away
    }
  }
  return nearest
}
