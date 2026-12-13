/**
 * The board in words, for people who cannot see it: the order in which its
 * elements are read and what each of them is called.
 */

import { boundsOf, type Scene } from './geometry'
import { isInk } from './ink'
import { countBelow, isFolded, type Forest } from './mindmap'
import {
  COLOR_NAMES,
  TIMER_MODE_NAMES,
  VIDEO_PROVIDER_NAMES,
  SHAPE_NAMES,
  isLocked,
  type BoardElement,
  type LineElement,
} from './model'
import { tableName } from './tables'
import { progressOf, progressText } from './todo'

/** How much of a text the name of an element at the end of a line quotes. */
const QUOTED_AT_AN_END = 40

/**
 * The elements as a page is read: row by row from the top, and from left to
 * right in each row. An element belongs to a row when it starts above the
 * middle of the row's first element.
 */
export function readingOrder(
  elements: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  // The ink of a note is read with the note, not on its own.
  const placed = elements
    .filter((element) => !isInk(element, scene))
    .map((element) => ({
      element,
      box: boundsOf(element, scene),
    }))
  const byId = (a: (typeof placed)[0], b: (typeof placed)[0]) =>
    a.element.id < b.element.id ? -1 : a.element.id > b.element.id ? 1 : 0
  placed.sort((a, b) => a.box.y - b.box.y || a.box.x - b.box.x || byId(a, b))
  const rows: (typeof placed)[] = []
  let rowMiddle = -Infinity
  for (const item of placed) {
    if (rows.length > 0 && item.box.y < rowMiddle) {
      rows[rows.length - 1].push(item)
    } else {
      rows.push([item])
      rowMiddle = item.box.y + item.box.h / 2
    }
  }
  return rows.flatMap((row) =>
    row
      .sort((a, b) => a.box.x - b.box.x || a.box.y - b.box.y || byId(a, b))
      .map((item) => item.element),
  )
}

/**
 * What an element is, with its colour and its text. Lines name the elements they
 * join. `inked` holds the notes with ink on them, which are said to have a drawing.
 */
export function describeElement(
  element: BoardElement,
  scene: Scene,
  inked: ReadonlySet<string> = new Set(),
  forest?: Forest,
): string {
  const described = describeUnlocked(element, scene, inked, forest)
  return isLocked(element) ? `${described}, locked` : described
}

function describeUnlocked(
  element: BoardElement,
  scene: Scene,
  inked: ReadonlySet<string>,
  forest?: Forest,
): string {
  if (element.type === 'line') {
    return describeLine(element, scene)
  }
  if (element.type === 'topic' && forest !== undefined) {
    return describeTopic(element.id, forest)
  }
  if (element.type === 'note' && inked.has(element.id)) {
    return withText(
      `${COLOR_NAMES[element.data.color]} sticky note with drawing`,
      element.data.text,
      Infinity,
    )
  }
  return name(element, Infinity)
}

function name(element: BoardElement, longest: number): string {
  switch (element.type) {
    case 'note':
      return withText(
        `${COLOR_NAMES[element.data.color]} sticky note`,
        element.data.text,
        longest,
      )
    case 'shape':
      return withText(
        `${COLOR_NAMES[element.data.color]} ${SHAPE_NAMES[element.data.shape].toLowerCase()}`,
        element.data.text,
        longest,
      )
    case 'text':
      return withText('Text', element.data.text, longest)
    case 'pen':
      return `${COLOR_NAMES[element.data.color]} drawing`
    case 'line':
      return withText(
        element.data.startHead || element.data.endHead ? 'Arrow' : 'Line',
        element.data.label ?? '',
        longest,
      )
    case 'icon':
      return `${COLOR_NAMES[element.data.color]} icon “${iconLabel(element.data.icon)}”`
    case 'emoji':
      return `Emoji ${element.data.emoji}`
    case 'image':
      return withText('Image', element.data.name, longest)
    case 'video':
      return withText(
        `${VIDEO_PROVIDER_NAMES[element.data.provider]} video`,
        element.data.title,
        longest,
      )
    case 'timer':
      return withText(
        `${COLOR_NAMES[element.data.color]} ${TIMER_MODE_NAMES[element.data.mode].toLowerCase()}`,
        element.data.label,
        longest,
      )
    case 'topic':
      return withText(
        element.data.parent === undefined ? 'Mind map centre' : 'Topic',
        element.data.text,
        longest,
      )
    case 'parking':
      return withText(
        `${COLOR_NAMES[element.data.color]} parking lot`,
        element.data.label,
        longest,
      )
    case 'inbox':
      return withText(
        `${COLOR_NAMES[element.data.color]} note inbox`,
        element.data.label,
        longest,
      )
    case 'pad':
      return `${COLOR_NAMES[element.data.color]} note pad`
    case 'table':
      return tableName(element)
    case 'todo': {
      const progress = progressText(progressOf(element.data))
      return withText(
        `${COLOR_NAMES[element.data.color]} to-do list${progress === '' ? '' : `, ${progress} done`}`,
        element.data.title,
        longest,
      )
    }
  }
}

/** A topic with its place in its map: its level, its children and whether it is folded. */
export function describeTopic(id: string, forest: Forest): string {
  const node = forest.get(id)
  if (node === undefined) {
    return 'Topic'
  }
  const children = node.children.length
  const parts = [
    withText(
      node.depth === 0 ? 'Mind map centre' : 'Topic',
      node.topic.data.text,
      Infinity,
    ),
  ]
  if (node.depth > 0) {
    parts.push(`level ${node.depth}`)
  }
  parts.push(
    children === 0
      ? 'no children'
      : children === 1
        ? '1 child'
        : `${children} children`,
  )
  if (isFolded(node)) {
    parts.push(`folded, ${countBelow(forest, id)} hidden`)
  }
  return parts.join(', ')
}

/** The name of an icon as words: `lightbulb-outline` is "lightbulb outline". */
export function iconLabel(name: string): string {
  return name.replace(/-/g, ' ')
}

function withText(kind: string, text: string, longest: number): string {
  const words = text.replace(/\s+/g, ' ').trim()
  if (words === '') {
    return kind
  }
  const quoted =
    words.length > longest ? `${words.slice(0, longest - 1).trimEnd()}…` : words
  return `${kind} “${quoted}”`
}

function describeLine(line: LineElement, scene: Scene): string {
  const { from, to, startHead, endHead } = line.data
  const kind = name(line, Infinity)
  const at = (end: typeof from) => {
    const element = end.element === undefined ? undefined : scene(end.element)
    return element === undefined ? null : name(element, QUOTED_AT_AN_END)
  }
  // An arrow is read the way it points.
  const [start, end] =
    startHead && !endHead ? [at(to), at(from)] : [at(from), at(to)]
  if (startHead && endHead && start !== null && end !== null) {
    return `${kind} between ${start} and ${end}`
  }
  return [kind, start && `from ${start}`, end && `to ${end}`]
    .filter(Boolean)
    .join(' ')
}

/** What is said when the selection changes. */
export function describeSelection(
  selected: readonly BoardElement[],
  scene: Scene,
  inked: ReadonlySet<string> = new Set(),
  forest?: Forest,
): string {
  if (selected.length === 0) {
    return 'Nothing selected'
  }
  if (selected.length === 1) {
    return `${describeElement(selected[0], scene, inked, forest)}, selected`
  }
  return `${selected.length} elements selected`
}
