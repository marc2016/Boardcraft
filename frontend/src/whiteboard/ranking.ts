/**
 * Rankings (#391): a numbered list of entries that people sort together, or,
 * with `own`, each person on their own; the ranking then shows the combined
 * order by average place. The shared list changes one entry at a time and
 * the own orders one person at a time, through the `ranking` message, which
 * the server applies to the ranking it has stored (`RankingChanges.java`), so
 * that moves of different entries by different people all take effect.
 */

import { currentLanguage, currentMessages } from '../i18n'

import type { Box, Point } from './geometry'
import {
  MAX_RANKING_ENTRIES,
  MAX_RANKING_TEXT,
  newId,
  type BoardElement,
  type OwnRank,
  type RankEntry,
  type RankingData,
} from './model'
import { LINE_HEIGHT, linesHeight, textWidth, wrapText } from './text'

/** A change of a ranking. `after` is the entry it follows, null for first. */
export type RankingOp =
  | { op: 'add'; entry: RankEntry; after: string | null }
  | { op: 'text'; entry: string; text: string }
  | { op: 'remove'; entry: string }
  | { op: 'move'; entry: string; after: string | null }
  | { op: 'rank'; order: string[] }
  | { op: 'unrank' }
  | { op: 'clear' }

/** Whether a change only sorts, which a locked ranking still takes. */
export function sorts(op: RankingOp): boolean {
  return op.op === 'move' || op.op === 'rank' || op.op === 'unrank'
}

/** Whether a change is one of the shared list, which is a step of undo. */
export function changesEntries(op: RankingOp): boolean {
  return (
    op.op === 'add' ||
    op.op === 'text' ||
    op.op === 'remove' ||
    op.op === 'move'
  )
}

function indexOf(entries: readonly RankEntry[], id: string): number {
  return entries.findIndex((entry) => entry.id === id)
}

/** Where an entry goes that is to follow `after`: first for null, last when that entry is gone. */
function placeAfter(
  entries: readonly RankEntry[],
  after: string | null,
): number {
  if (after === null) {
    return 0
  }
  const index = indexOf(entries, after)
  return index < 0 ? entries.length : index + 1
}

/** The text of an entry as the server keeps it: one line, not too long. */
export function cleanText(text: string): string {
  return text.replace(/[\r\n]+/g, ' ').slice(0, MAX_RANKING_TEXT)
}

/**
 * A ranking's data after one change, as the server makes it, or the same data
 * when it changes nothing. `key` is the person's own key, `name` their name.
 */
export function withRankingOp(
  data: RankingData,
  op: RankingOp,
  key: string | null,
  name?: string,
): RankingData {
  const { entries, ranks } = data
  switch (op.op) {
    case 'add': {
      if (
        indexOf(entries, op.entry.id) >= 0 ||
        entries.length >= MAX_RANKING_ENTRIES
      ) {
        return data
      }
      const next = [...entries]
      next.splice(placeAfter(entries, op.after), 0, {
        ...op.entry,
        text: cleanText(op.entry.text),
      })
      return { ...data, entries: next }
    }
    case 'text': {
      const index = indexOf(entries, op.entry)
      const text = cleanText(op.text)
      if (index < 0 || entries[index].text === text) {
        return data
      }
      const next = [...entries]
      next[index] = { ...entries[index], text }
      return { ...data, entries: next }
    }
    case 'remove': {
      if (indexOf(entries, op.entry) < 0) {
        return data
      }
      return {
        ...data,
        entries: entries.filter((entry) => entry.id !== op.entry),
        ranks: ranks.map((rank) =>
          rank.order.includes(op.entry)
            ? { ...rank, order: rank.order.filter((id) => id !== op.entry) }
            : rank,
        ),
      }
    }
    case 'move': {
      const index = indexOf(entries, op.entry)
      if (index < 0) {
        return data
      }
      const next = [...entries]
      const [entry] = next.splice(index, 1)
      const to = placeAfter(next, op.after)
      if (to === index) {
        return data
      }
      next.splice(to, 0, entry)
      return { ...data, entries: next }
    }
    case 'rank': {
      if (key === null) {
        return data
      }
      const known = new Set(entries.map((entry) => entry.id))
      const order = op.order.filter((id) => known.has(id))
      const rank: OwnRank = { key, order }
      const named = name
        ?.replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, 80)
      if (data.named === true && named !== undefined && named !== '') {
        rank.name = named
      }
      const index = ranks.findIndex((other) => other.key === key)
      if (index < 0) {
        return { ...data, ranks: [...ranks, rank] }
      }
      const before = ranks[index]
      if (
        before.name === rank.name &&
        before.order.length === order.length &&
        before.order.every((id, at) => order[at] === id)
      ) {
        return data
      }
      return {
        ...data,
        ranks: ranks.map((other, at) => (at === index ? rank : other)),
      }
    }
    case 'unrank':
      return ranks.some((rank) => rank.key === key)
        ? { ...data, ranks: ranks.filter((rank) => rank.key !== key) }
        : data
    case 'clear':
      return ranks.length === 0 ? data : { ...data, ranks: [] }
  }
}

/** The id of the entry before the one given, or null when it is first. */
function before(entries: readonly RankEntry[], index: number): string | null {
  return index > 0 ? entries[index - 1].id : null
}

/**
 * The change that takes back a change of the shared list made to `data`, or
 * null when it changes nothing there or is no change of the shared list.
 */
export function inverseOf(data: RankingData, op: RankingOp): RankingOp | null {
  if (!changesEntries(op) || withRankingOp(data, op, null) === data) {
    return null
  }
  const { entries } = data
  switch (op.op) {
    case 'add':
      return { op: 'remove', entry: op.entry.id }
    case 'text': {
      const entry = entries[indexOf(entries, op.entry)]
      return { op: 'text', entry: op.entry, text: entry.text }
    }
    case 'remove': {
      const index = indexOf(entries, op.entry)
      return { op: 'add', entry: entries[index], after: before(entries, index) }
    }
    case 'move': {
      const index = indexOf(entries, op.entry)
      return { op: 'move', entry: op.entry, after: before(entries, index) }
    }
    default:
      return null
  }
}

// ---- Orders -------------------------------------------------------------------------

/** An own order completed: ids that are no entry dropped, missing entries after the others in the shared order. */
export function completeOrder(
  entries: readonly RankEntry[],
  order: readonly string[],
): RankEntry[] {
  const byId = new Map(entries.map((entry) => [entry.id, entry]))
  const seen = new Set<string>()
  const result: RankEntry[] = []
  for (const id of order) {
    const entry = byId.get(id)
    if (entry !== undefined && !seen.has(id)) {
      seen.add(id)
      result.push(entry)
    }
  }
  for (const entry of entries) {
    if (!seen.has(entry.id)) {
      result.push(entry)
    }
  }
  return result
}

/** One row of the combined result. */
export interface ResultRow {
  entry: RankEntry
  /** The average place, from 1. */
  average: number
  /** The place shown: entries with the same average share one. */
  place: number
}

/**
 * The combined order of the own orders: by average place, ties by the shared
 * order. Without own orders, the shared list, each entry on its own place.
 */
export function combinedResult(data: RankingData): ResultRow[] {
  const { entries, ranks } = data
  if (ranks.length === 0) {
    return entries.map((entry, index) => ({
      entry,
      average: index + 1,
      place: index + 1,
    }))
  }
  const sums = new Map<string, number>()
  for (const rank of ranks) {
    completeOrder(entries, rank.order).forEach((entry, index) => {
      sums.set(entry.id, (sums.get(entry.id) ?? 0) + index + 1)
    })
  }
  const shared = new Map(entries.map((entry, index) => [entry.id, index]))
  const rows = entries.map((entry) => ({
    entry,
    average: (sums.get(entry.id) ?? 0) / ranks.length,
    place: 0,
  }))
  rows.sort(
    (a, b) =>
      a.average - b.average ||
      shared.get(a.entry.id)! - shared.get(b.entry.id)!,
  )
  rows.forEach((row, index) => {
    const previous = rows[index - 1]
    row.place =
      previous !== undefined && Math.abs(previous.average - row.average) < 1e-9
        ? previous.place
        : index + 1
  })
  return rows
}

/** What a viewer sees of a ranking: the shared list, their own order, or the result. */
export type RankingView = 'shared' | 'mine' | 'result'

/** The view a ranking is drawn in on a screen, from the viewer's choice. Pictures always get the result. */
export function viewOf(
  data: RankingData,
  chosen: 'mine' | 'result' | undefined,
): RankingView {
  if (data.own !== true) {
    return 'shared'
  }
  if (data.frozen === true) {
    return 'result'
  }
  return chosen ?? 'mine'
}

/** One row as it is shown. */
export interface ShownRow {
  entry: RankEntry
  place: number
  /** The average place, in the result of own orders only. */
  average?: number
}

/**
 * The rows of a ranking in a view. `mine` is the person's own order, null
 * before they sorted; `preview` an order shown while an entry is dragged.
 */
export function shownRows(
  data: RankingData,
  view: RankingView,
  mine: readonly string[] | null,
  preview: readonly string[] | null = null,
): ShownRow[] {
  if (preview !== null) {
    return completeOrder(data.entries, preview).map((entry, index) => ({
      entry,
      place: index + 1,
    }))
  }
  switch (view) {
    case 'shared':
      return data.entries.map((entry, index) => ({ entry, place: index + 1 }))
    case 'mine':
      return completeOrder(data.entries, mine ?? []).map((entry, index) => ({
        entry,
        place: index + 1,
      }))
    case 'result':
      return combinedResult(data).map((row) =>
        data.ranks.length === 0
          ? { entry: row.entry, place: row.place }
          : { entry: row.entry, place: row.place, average: row.average },
      )
  }
}

/** The names of those who sorted, on a named ranking; empty on an anonymous one. */
export function sorters(data: RankingData): string[] {
  return data.named === true
    ? data.ranks
        .map((rank) => rank.name)
        .filter((name): name is string => name !== undefined && name !== '')
    : []
}

/** The line under the title of a result of own orders: how many sorted, and who on a named ranking. */
export function resultLine(data: RankingData): string {
  const words = currentMessages().board.ranking
  const names = sorters(data)
  return names.length > 0
    ? words.sortedBy(names.join(', '))
    : words.sortedCount(data.ranks.length)
}

/** An average place as shown, such as "Ø 1.5". */
export function averageText(average: number): string {
  const decimal = new Intl.NumberFormat(currentLanguage(), {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return `Ø ${decimal.format(average)}`
}

// ---- Layout -------------------------------------------------------------------------

/** The space between the edge of a ranking and what is in it. */
export const RANKING_PADDING = 12
/** The font size of the title and the entries. */
export const RANKING_FONT_SIZE = 16
/** The font size of the line under the title, the chip and the averages. */
export const RANKING_SMALL_SIZE = 12
/** The side of the badge with the place. */
export const RANKING_BADGE = 24
/** The space between the badge and the text. */
const BADGE_GAP = 8
/** The space inside a row, above and below its text. */
const ROW_PADDING = 5
/** The space between two rows. */
const ROW_GAP = 4
/** The space between the header and the first row. */
const HEADER_GAP = 8
/** The width kept for the average at the right of a row. */
export const RANKING_AVERAGE_WIDTH = 46
/** The height of the chip that switches the view, and of the line under the title. */
export const RANKING_CHIP_HEIGHT = 22

export interface RankingRow {
  entry: RankEntry
  place: number
  average?: number
  /** The whole row. */
  row: Box
  /** The badge with the place. */
  badge: Box
  /** Where the lines of its text start, and the lines. */
  textX: number
  textY: number
  lines: string[]
}

export interface RankingLayout {
  view: RankingView
  title: string[]
  titleX: number
  titleY: number
  /** The chip at the right of the header that switches between one's own order and the result, if any. */
  chip: { box: Box; text: string } | null
  /** The line under the title, in the result of own orders. */
  subline: { x: number; y: number; text: string } | null
  rows: RankingRow[]
  /** Where the rows start. */
  rowsTop: number
  h: number
  fontSize: number
  lineHeight: number
}

/** The text of the chip in a view. */
function chipText(view: RankingView): string {
  const words = currentMessages().board.ranking
  return view === 'result' ? words.result : words.mine
}

/** How wide the chip is: room for the longer of its two texts, so that it does not jump. */
function chipWidth(): number {
  const words = currentMessages().board.ranking
  return (
    Math.max(
      textWidth(words.mine, RANKING_SMALL_SIZE),
      textWidth(words.result, RANKING_SMALL_SIZE),
    ) + 20
  )
}

/** The width of the text of an entry. The average column is kept with own orders in every view, so that the height stays. */
function textRoom(data: RankingData): number {
  const inner = Math.max(data.w - 2 * RANKING_PADDING, RANKING_FONT_SIZE)
  return Math.max(
    inner -
      RANKING_BADGE -
      BADGE_GAP -
      (data.own === true ? RANKING_AVERAGE_WIDTH : 0),
    RANKING_FONT_SIZE,
  )
}

const layouts = new WeakMap<RankingData, Map<string, RankingLayout>>()

/**
 * The layout of a ranking in a view. Its height is the same in every view, so
 * that the frame of the ranking does not depend on who looks at it.
 */
export function rankingLayout(
  data: RankingData,
  view: RankingView = viewOf(data, 'result'),
  mine: readonly string[] | null = null,
  preview: readonly string[] | null = null,
): RankingLayout {
  const cacheKey = `${view}|${mine?.join(',') ?? ''}|${preview?.join(',') ?? '-'}`
  let known = layouts.get(data)
  const cached = known?.get(cacheKey)
  if (cached !== undefined) {
    return cached
  }
  const fontSize = RANKING_FONT_SIZE
  const lineHeight = fontSize * LINE_HEIGHT
  const inner = Math.max(data.w - 2 * RANKING_PADDING, fontSize)
  const own = data.own === true
  const showsChip = own && data.frozen !== true
  const chipW = showsChip ? chipWidth() : 0
  const frozenRoom = data.frozen === true ? 22 : 0
  const title =
    data.title === ''
      ? ['']
      : wrapText(
          data.title,
          Math.max(inner - chipW - frozenRoom - (chipW > 0 ? 8 : 0), fontSize),
          fontSize,
        )
  const titleX = data.x + RANKING_PADDING
  const titleY = data.y + RANKING_PADDING
  let y = titleY + linesHeight(title.length, fontSize)
  const chip = showsChip
    ? {
        box: {
          x: data.x + data.w - RANKING_PADDING - chipW,
          y: titleY + (lineHeight - RANKING_CHIP_HEIGHT) / 2,
          w: chipW,
          h: RANKING_CHIP_HEIGHT,
        },
        text: chipText(view),
      }
    : null
  let subline: RankingLayout['subline'] = null
  if (own) {
    // The line under the title is kept in every view of own orders, so that the height stays.
    subline =
      view === 'result'
        ? { x: titleX, y: y + 2, text: resultLine(data) }
        : {
            x: titleX,
            y: y + 2,
            text: currentMessages().board.ranking.ownHint,
          }
    y += RANKING_CHIP_HEIGHT
  }
  y += HEADER_GAP
  const rowsTop = y
  const room = textRoom(data)
  const textX = data.x + RANKING_PADDING + RANKING_BADGE + BADGE_GAP
  const rows: RankingRow[] = []
  for (const shown of shownRows(data, view, mine, preview)) {
    const lines = wrapText(shown.entry.text, room, fontSize)
    const h = Math.max(linesHeight(lines.length, fontSize), RANKING_BADGE)
    const rowH = h + 2 * ROW_PADDING
    rows.push({
      entry: shown.entry,
      place: shown.place,
      ...(shown.average === undefined ? {} : { average: shown.average }),
      row: {
        x: data.x + RANKING_PADDING / 2,
        y,
        w: data.w - RANKING_PADDING,
        h: rowH,
      },
      badge: {
        x: data.x + RANKING_PADDING,
        y: y + (rowH - RANKING_BADGE) / 2,
        w: RANKING_BADGE,
        h: RANKING_BADGE,
      },
      textX,
      textY: y + (rowH - linesHeight(lines.length, fontSize)) / 2,
      lines,
    })
    y += rowH + ROW_GAP
  }
  if (rows.length === 0) {
    y += RANKING_BADGE + ROW_GAP
  }
  const layout: RankingLayout = {
    view,
    title,
    titleX,
    titleY,
    chip,
    subline,
    rows,
    rowsTop,
    h: Math.ceil(y - ROW_GAP + RANKING_PADDING - data.y),
    fontSize,
    lineHeight,
  }
  if (known === undefined) {
    known = new Map()
    layouts.set(data, known)
  }
  if (known.size > 20) {
    known.clear()
  }
  known.set(cacheKey, layout)
  return layout
}

/** The height of a ranking at its width, the same in every view. */
export function rankingHeight(data: RankingData): number {
  return rankingLayout(data, data.own === true ? 'result' : 'shared').h
}

/** Whether a point lies in the header of a ranking: a press there moves it. */
export function onRankingHeader(data: RankingData, point: Point): boolean {
  return point.y < rankingLayout(data).rowsTop - HEADER_GAP / 2
}

/** Whether a point lies on the chip that switches the view. */
export function onRankingChip(data: RankingData, point: Point): boolean {
  const chip = rankingLayout(data).chip
  return (
    chip !== null &&
    point.x >= chip.box.x - 4 &&
    point.x <= chip.box.x + chip.box.w + 4 &&
    point.y >= chip.box.y - 4 &&
    point.y <= chip.box.y + chip.box.h + 4
  )
}

/** The row at a height of a laid out ranking, or undefined above and below the rows. */
export function rowAt(
  layout: RankingLayout,
  y: number,
): RankingRow | undefined {
  return layout.rows.find(
    (row) =>
      y >= row.row.y - ROW_GAP / 2 && y <= row.row.y + row.row.h + ROW_GAP / 2,
  )
}

/** The place before which a dragged entry lands at a height: the index of the first row whose middle lies below it. */
export function dropIndexAt(layout: RankingLayout, y: number): number {
  const index = layout.rows.findIndex((row) => row.row.y + row.row.h / 2 > y)
  return index < 0 ? layout.rows.length : index
}

/** An order with one entry taken out and put before the row at `to` (an index in the order before). */
export function movedOrder(
  order: readonly string[],
  entry: string,
  to: number,
): string[] {
  const from = order.indexOf(entry)
  if (from < 0) {
    return [...order]
  }
  const rest = order.filter((id) => id !== entry)
  const place = to > from ? to - 1 : to
  rest.splice(Math.max(0, Math.min(place, rest.length)), 0, entry)
  return rest
}

// ---- Placing --------------------------------------------------------------------------

/** How wide a new ranking is. */
export const RANKING_WIDTH = 300

/** A new ranking: blue, sorted together, three highlighted places and three empty entries. */
export function newRankingData(x: number, y: number): RankingData {
  return {
    x,
    y,
    w: RANKING_WIDTH,
    color: 'blue',
    title: '',
    entries: [
      { id: newId(), text: '' },
      { id: newId(), text: '' },
      { id: newId(), text: '' },
    ],
    top: 3,
    ranks: [],
  }
}

/** Whether a ranking's own orders carry no names: then who sorts how is hidden. */
export function isAnonymousRanking(element: BoardElement | undefined): boolean {
  return (
    element?.type === 'ranking' &&
    element.data.own === true &&
    element.data.named !== true
  )
}

/** How far around an anonymous ranking the pointer is hidden already, in board units. */
const HIDE_AROUND = 16

/** Whether a point lies on, or just around, an anonymous ranking: there the others do not see the pointer. */
export function onAnonymousRanking(
  point: Point,
  elements: readonly BoardElement[],
): boolean {
  return elements.some((element) => {
    if (element.type !== 'ranking' || !isAnonymousRanking(element)) {
      return false
    }
    const { x, y, w } = element.data
    const h = rankingHeight(element.data)
    return (
      point.x >= x - HIDE_AROUND &&
      point.x <= x + w + HIDE_AROUND &&
      point.y >= y - HIDE_AROUND &&
      point.y <= y + h + HIDE_AROUND
    )
  })
}
