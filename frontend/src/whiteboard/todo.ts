/**
 * To-do lists: how they are laid out, and the changes of one entry at a time
 * that are made to them. The server makes the same changes to the list it has
 * stored (`TodoChanges.java`), so that changes of different entries by
 * different people all take effect; the browser makes them at once to show
 * them, and keeps the inverse of each for undo.
 */

import { currentMessages } from '../i18n'

import type { Box } from './geometry'
import {
  MAX_TODO_ENTRIES,
  type TodoData,
  type TodoElement,
  type TodoEntry,
} from './model'
import { LINE_HEIGHT, linesHeight, textWidth, wrapText } from './text'

/** A change of one entry of a list. `after` is the entry it follows, null for first. */
export type TodoOp =
  | { op: 'add'; entry: TodoEntry; after: string | null }
  | { op: 'text'; entry: string; text: string }
  | { op: 'done'; entry: string; done: boolean }
  | { op: 'remove'; entry: string }
  | { op: 'move'; entry: string; after: string | null }

function indexOf(entries: readonly TodoEntry[], id: string): number {
  return entries.findIndex((entry) => entry.id === id)
}

/** Where an entry goes that is to follow `after`: first for null, last when that entry is gone. */
function placeAfter(
  entries: readonly TodoEntry[],
  after: string | null,
): number {
  if (after === null) {
    return 0
  }
  const index = indexOf(entries, after)
  return index < 0 ? entries.length : index + 1
}

/**
 * The entries after the change, or the same array when it changes nothing: an
 * entry that is gone, an entry added again, a text or state it already has.
 */
export function applyTodoOp(
  entries: readonly TodoEntry[],
  op: TodoOp,
): readonly TodoEntry[] {
  switch (op.op) {
    case 'add': {
      if (
        indexOf(entries, op.entry.id) >= 0 ||
        entries.length >= MAX_TODO_ENTRIES
      ) {
        return entries
      }
      const next = [...entries]
      next.splice(placeAfter(entries, op.after), 0, op.entry)
      return next
    }
    case 'text':
    case 'done': {
      const index = indexOf(entries, op.entry)
      if (index < 0) {
        return entries
      }
      const entry = entries[index]
      const changed =
        op.op === 'text'
          ? entry.text === op.text
            ? entry
            : { ...entry, text: op.text }
          : entry.done === op.done
            ? entry
            : { ...entry, done: op.done }
      if (changed === entry) {
        return entries
      }
      const next = [...entries]
      next[index] = changed
      return next
    }
    case 'remove': {
      const index = indexOf(entries, op.entry)
      return index < 0
        ? entries
        : entries.filter((entry) => entry.id !== op.entry)
    }
    case 'move': {
      const index = indexOf(entries, op.entry)
      if (index < 0) {
        return entries
      }
      const next = [...entries]
      const [entry] = next.splice(index, 1)
      const to = placeAfter(next, op.after)
      if (to === index) {
        return entries
      }
      next.splice(to, 0, entry)
      return next
    }
  }
}

/** The list after the change, or the same element when it changes nothing. */
export function withTodoOp(list: TodoElement, op: TodoOp): TodoElement {
  const entries = applyTodoOp(list.data.entries, op)
  return entries === list.data.entries
    ? list
    : { ...list, data: { ...list.data, entries: entries as TodoEntry[] } }
}

/** The id of the entry before the one given, or null when it is first. */
function before(entries: readonly TodoEntry[], index: number): string | null {
  return index > 0 ? entries[index - 1].id : null
}

/**
 * The change that takes back `op` made to `entries`, or null when `op` changes
 * nothing there.
 */
export function inverseOf(
  entries: readonly TodoEntry[],
  op: TodoOp,
): TodoOp | null {
  if (applyTodoOp(entries, op) === entries) {
    return null
  }
  switch (op.op) {
    case 'add':
      return { op: 'remove', entry: op.entry.id }
    case 'text': {
      const entry = entries[indexOf(entries, op.entry)]
      return { op: 'text', entry: op.entry, text: entry.text }
    }
    case 'done':
      return { op: 'done', entry: op.entry, done: !op.done }
    case 'remove': {
      const index = indexOf(entries, op.entry)
      return { op: 'add', entry: entries[index], after: before(entries, index) }
    }
    case 'move': {
      const index = indexOf(entries, op.entry)
      return { op: 'move', entry: op.entry, after: before(entries, index) }
    }
  }
}

// ---- Progress -----------------------------------------------------------------------

export interface TodoProgress {
  done: number
  /** Entries that are not empty. */
  total: number
  /** Done entries not shown, while done entries are hidden. */
  hidden: number
}

export function progressOf(data: TodoData): TodoProgress {
  let done = 0
  let total = 0
  for (const entry of data.entries) {
    if (entry.text.trim() !== '' || entry.done) {
      total++
      if (entry.done) {
        done++
      }
    }
  }
  const hidden = data.hideDone
    ? data.entries.filter((entry) => entry.done).length
    : 0
  return { done, total, hidden }
}

/** "3 of 5", with the number of hidden entries where there are any; empty for a list with no entries yet. */
export function progressText(progress: TodoProgress): string {
  if (progress.total === 0) {
    return ''
  }
  return currentMessages().board.todo.progress(
    progress.done,
    progress.total,
    progress.hidden,
  )
}

/** The entries that are shown: all, or the open ones while done entries are hidden. */
export function shownEntries(data: TodoData): readonly TodoEntry[] {
  return data.hideDone
    ? data.entries.filter((entry) => !entry.done)
    : data.entries
}

// ---- Layout -------------------------------------------------------------------------

/** The space between the edge of a list and what is in it. */
export const TODO_PADDING = 12
/** The font size of the title and the entries. */
export const TODO_FONT_SIZE = 16
/** The font size of the progress. */
export const TODO_PROGRESS_SIZE = 13
/** The side of the box of an entry. */
export const TODO_BOX = 16
/** The space between the box and the text of an entry. */
const BOX_GAP = 8
/** The space between the header and the first entry, and between two entries. */
const ROW_GAP = 6
/** The space between the title and the progress. */
const PROGRESS_GAP = 10

export interface TodoRow {
  entry: TodoEntry
  /** The box of the whole row, from the left edge of its box to the right padding. */
  row: Box
  /** The box that ticks the entry. */
  box: Box
  /** Where the lines of its text start, and the lines. */
  textX: number
  textY: number
  lines: string[]
}

export interface TodoLayout {
  /** The lines of the title, which start at `titleY`. */
  title: string[]
  titleX: number
  titleY: number
  progress: string
  /** Where the progress ends on the right, on the first line of the header. */
  progressX: number
  rows: TodoRow[]
  /** The height of the whole list. */
  h: number
  fontSize: number
  lineHeight: number
}

const layouts = new WeakMap<TodoData, TodoLayout>()

/** The layout of a list at its width. Laid out once per version of its data. */
export function todoLayout(data: TodoData): TodoLayout {
  const known = layouts.get(data)
  if (known) {
    return known
  }
  const fontSize = TODO_FONT_SIZE
  const lineHeight = fontSize * LINE_HEIGHT
  const inner = Math.max(data.w - 2 * TODO_PADDING, fontSize)
  const progress = progressText(progressOf(data))
  const progressWidth =
    progress === '' ? 0 : textWidth(progress, TODO_PROGRESS_SIZE) + PROGRESS_GAP
  const title =
    data.title === ''
      ? ['']
      : wrapText(
          data.title,
          Math.max(inner - progressWidth, fontSize),
          fontSize,
        )
  const titleY = data.y + TODO_PADDING
  let y = titleY + linesHeight(title.length, fontSize) + ROW_GAP
  const textX = data.x + TODO_PADDING + TODO_BOX + BOX_GAP
  const textWidthLeft = Math.max(inner - TODO_BOX - BOX_GAP, fontSize)
  const rows: TodoRow[] = []
  for (const entry of shownEntries(data)) {
    const lines = wrapText(entry.text, textWidthLeft, fontSize)
    const h = linesHeight(lines.length, fontSize)
    rows.push({
      entry,
      row: { x: data.x + TODO_PADDING, y, w: inner, h },
      box: {
        x: data.x + TODO_PADDING,
        y: y + (lineHeight - TODO_BOX) / 2,
        w: TODO_BOX,
        h: TODO_BOX,
      },
      textX,
      textY: y,
      lines,
    })
    y += h + ROW_GAP
  }
  const layout: TodoLayout = {
    title,
    titleX: data.x + TODO_PADDING,
    titleY,
    progress,
    progressX: data.x + data.w - TODO_PADDING,
    rows,
    h: Math.ceil(y - ROW_GAP + TODO_PADDING - data.y),
    fontSize,
    lineHeight,
  }
  layouts.set(data, layout)
  return layout
}

/** The entry whose box is at a point, or undefined. A little room around the box counts, for fingers. */
export function entryBoxAt(
  data: TodoData,
  point: { x: number; y: number },
  tolerance: number,
): TodoEntry | undefined {
  for (const row of todoLayout(data).rows) {
    const reach = Math.max(tolerance, 4)
    const { box } = row
    if (
      point.x >= box.x - reach &&
      point.x <= box.x + box.w + reach &&
      point.y >= row.row.y - ROW_GAP / 2 &&
      point.y <= row.row.y + Math.max(row.row.h, box.h) + ROW_GAP / 2
    ) {
      return row.entry
    }
  }
  return undefined
}

/** Where typing starts when a list is opened at a point: the entry there, the title, or null for the last entry. */
export function todoFocusAt(
  list: TodoElement,
  point: { x: number; y: number },
): string | null {
  const layout = todoLayout(list.data)
  const row = layout.rows.find(
    (candidate) =>
      point.y >= candidate.row.y - ROW_GAP / 2 &&
      point.y <= candidate.row.y + candidate.row.h + ROW_GAP / 2,
  )
  if (row !== undefined) {
    return row.entry.id
  }
  return point.y < (layout.rows[0]?.row.y ?? Infinity) ? 'title' : null
}

/** A new list: no title, one empty entry. */
export function newTodoData(
  x: number,
  y: number,
  w: number,
  id: string,
): TodoData {
  return {
    x,
    y,
    w,
    color: 'yellow',
    title: '',
    hideDone: false,
    entries: [{ id, text: '', done: false }],
  }
}
