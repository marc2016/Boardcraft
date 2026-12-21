/**
 * The board in words, for people who cannot see it: the order in which its
 * elements are read and what each of them is called.
 */

import { matrixName, quadrantCounts } from './matrix'
import { currentMessages } from '@/i18n'
import { formatList } from '@/lib/format'

import { boundsOf, type Scene } from './geometry'
import { isInk } from './ink'
import { winnerOf } from './wheel'
import { hostOf } from './linkAddress'
import { moodAverage } from './mood'
import { shownRows, viewOf } from './ranking'
import { pollResult } from './poll'
import { countBelow, isFolded, type Forest } from './mindmap'
import {
  COLOR_NAMES,
  TIMER_MODE_NAMES,
  videoSourceName,
  SHAPE_NAMES,
  isLocked,
  type BoardElement,
  type LineElement,
  type TopicData,
} from './model'
import { roomName } from './roomLayout'
import { tableName } from './tables'
import { timelineName } from './timelines'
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
  all: readonly BoardElement[] = [],
): string {
  const described = describeUnlocked(element, scene, inked, forest, all)
  return isLocked(element)
    ? currentMessages().board.reading.locked(described)
    : described
}

function describeUnlocked(
  element: BoardElement,
  scene: Scene,
  inked: ReadonlySet<string>,
  forest: Forest | undefined,
  all: readonly BoardElement[],
): string {
  if (element.type === 'line') {
    return describeLine(element, scene)
  }
  if (element.type === 'matrix') {
    // A matrix says how many notes lie in each quadrant.
    return matrixName(element, quadrantCounts(element, all, scene))
  }
  if (element.type === 'topic' && forest !== undefined) {
    return describeTopic(element.id, forest)
  }
  if (element.type === 'note' && inked.has(element.id)) {
    return withText(
      currentMessages().board.reading.noteWithDrawing(
        COLOR_NAMES[element.data.color],
      ),
      element.data.text,
      Infinity,
    )
  }
  return name(element, Infinity)
}

function name(element: BoardElement, longest: number): string {
  const words = currentMessages().board.reading
  switch (element.type) {
    case 'note':
      return withText(
        words.note(COLOR_NAMES[element.data.color]),
        element.data.text,
        longest,
      )
    case 'shape':
      return withText(
        words.shape(
          COLOR_NAMES[element.data.color],
          SHAPE_NAMES[element.data.shape],
        ),
        element.data.text,
        longest,
      )
    case 'text':
      return withText(words.text, element.data.text, longest)
    case 'pen':
      return words.drawing(COLOR_NAMES[element.data.color])
    case 'line':
      return withText(
        element.data.startHead || element.data.endHead
          ? words.arrow
          : words.line,
        element.data.label ?? '',
        longest,
      )
    case 'icon':
      return words.icon(
        COLOR_NAMES[element.data.color],
        iconLabel(element.data.icon),
      )
    case 'emoji':
      return words.emoji(element.data.emoji)
    case 'image':
      return withText(words.image, element.data.name, longest)
    case 'video':
      return withText(
        words.video(videoSourceName(element.data.provider)),
        element.data.title,
        longest,
      )
    case 'link':
      return withText(
        words.link(element.data.site || hostOf(element.data.url)),
        element.data.title,
        longest,
      )
    case 'timer':
      return withText(
        words.timer(
          COLOR_NAMES[element.data.color],
          TIMER_MODE_NAMES[element.data.mode],
        ),
        element.data.label,
        longest,
      )
    case 'topic':
      return withText(
        element.data.parent === undefined ? words.centre : words.topic,
        topicWords(element.data),
        longest,
      )
    case 'parking':
      return withText(
        words.parking(COLOR_NAMES[element.data.color]),
        element.data.label,
        longest,
      )
    case 'inbox':
      return withText(
        words.inbox(COLOR_NAMES[element.data.color]),
        element.data.label,
        longest,
      )
    case 'wheel':
      return words.wheel(
        element.data.entries.length,
        winnerOf(element.data)?.text,
      )
    case 'pad':
      return words.pad(COLOR_NAMES[element.data.color])
    case 'dotpool':
      return words.dotPool(
        formatList(element.data.colors.map((color) => COLOR_NAMES[color])),
        element.data.named === true,
      )
    case 'dot':
      return words.dot(COLOR_NAMES[element.data.color], element.data.name)
    case 'mood':
      return words.mood(
        element.data.votes.length,
        moodAverage(element),
        element.data.named === true,
      )
    case 'poll': {
      const result = pollResult(element)
      return words.poll(
        element.data.question,
        result.voters,
        element.data.hidden === true ? null : (result.leading?.text ?? null),
        element.data.named === true,
        element.data.closed === true,
      )
    }
    case 'table':
      return tableName(element)
    case 'timeline':
      return timelineName(element)
    case 'matrix':
      return matrixName(element, [0, 0, 0, 0])
    case 'room':
      return (
        element.data.anonymous === true ? words.anonymousArea : words.room
      )(COLOR_NAMES[element.data.color], roomName(element))
    case 'ranking': {
      const rows = shownRows(element.data, viewOf(element.data, 'result'), null)
      return words.ranking(
        COLOR_NAMES[element.data.color],
        element.data.title.trim().slice(0, longest),
        element.data.entries.length,
        (rows[0]?.entry.text ?? '').trim().slice(0, longest),
      )
    }
    case 'todo': {
      const progress = progressText(progressOf(element.data))
      return withText(
        words.todo(COLOR_NAMES[element.data.color], progress),
        element.data.title,
        longest,
      )
    }
  }
}

/** A topic with its place in its map: its level, its children and whether it is folded. */
export function describeTopic(id: string, forest: Forest): string {
  const words = currentMessages().board.reading
  const node = forest.get(id)
  if (node === undefined) {
    return words.topic
  }
  const children = node.children.length
  const parts = [
    withText(
      node.depth === 0 ? words.centre : words.topic,
      topicWords(node.topic.data),
      Infinity,
    ),
  ]
  if (node.depth > 0) {
    parts.push(words.level(node.depth))
  }
  parts.push(words.children(children))
  if (isFolded(node)) {
    parts.push(words.folded(countBelow(forest, id)))
  }
  return parts.join(', ')
}

/** The text of a topic as read out: its mark first, the emoji itself or the name of the icon. */
function topicWords(data: TopicData): string {
  const mark = data.emoji ?? (data.icon && iconLabel(data.icon))
  return mark ? `${mark} ${data.text}` : data.text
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
  return currentMessages().board.reading.quoted(kind, quoted)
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
    return currentMessages().board.reading.between(kind, start, end)
  }
  return currentMessages().board.reading.fromTo(kind, start, end)
}

/** What is said when the selection changes. */
export function describeSelection(
  selected: readonly BoardElement[],
  scene: Scene,
  inked: ReadonlySet<string> = new Set(),
  forest?: Forest,
): string {
  if (selected.length === 0) {
    return currentMessages().board.reading.nothingSelected
  }
  if (selected.length === 1) {
    return currentMessages().board.reading.oneSelected(
      describeElement(selected[0], scene, inked, forest),
    )
  }
  return currentMessages().board.reading.manySelected(selected.length)
}
