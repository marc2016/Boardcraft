/**
 * Polls (#386). A poll is a tray with a strip on top, which holds and moves
 * it, then its question, and below a row for each answer. Everybody who can
 * edit has one vote on it: a tap on a row chooses that answer, or takes it
 * back. The votes are kept in the poll and change one at a time, through the
 * `poll` message, like the sliders of a mood meter; whose vote is whose
 * follows from the same keys (see `mood.ts`).
 */

import { currentMessages } from '@/i18n'

import { cornerAt, type PlaceSnap } from './actions'
import type { Point } from './geometry'
import {
  newId,
  type BoardElement,
  type PollData,
  type PollElement,
  type PollOption,
  type PollVote,
} from './model'
import type { BoardStore } from './store'

/** One change of the votes of a poll. */
export type PollOp =
  { op: 'set'; choices: string[] } | { op: 'unset' } | { op: 'clear' }

/** The fewest and the most answers of a poll, as the server allows them. */
export const POLL_MIN_OPTIONS = 2
export const POLL_MAX_OPTIONS = 10

/** The longest question and answer, as the server allows them. */
export const POLL_QUESTION_MAX = 200
export const POLL_OPTION_MAX = 100

/** The longest name a vote carries, as the server allows it. */
export const POLL_NAME_MAX = 80

/** How many voters a row of a named poll shows by their initials. */
export const POLL_SHOWN_VOTERS = 3

/** The strip is never thinner than this, in board units. */
export const POLL_STRIP_MIN = 14

/**
 * The parts of a poll, in rows: the strip, the question, a row per answer and
 * a gap below each, and the margin at the bottom. The height of a poll is
 * shared out by these, so that a poll that grows keeps its proportions.
 */
const STRIP_ROWS = 0.6
const QUESTION_ROWS = 1.3
const ROW = 1
const GAP = 0.2
const BOTTOM = 0.15

/** How a new poll compares to a new note: twice as wide, and a row a third of a note high. */
const NEW_WIDTH = 2
const NEW_ROW = 0.3

/** How many rows of height a poll with this many answers takes. */
function rowsFor(count: number): number {
  return STRIP_ROWS + QUESTION_ROWS + count * (ROW + GAP) + BOTTOM
}

/** The height of one row of a poll, in board units. */
export function pollUnit(poll: PollElement): number {
  return poll.data.h / rowsFor(poll.data.options.length)
}

/** The height a poll takes with a number of answers, its rows keeping their size. */
export function pollHeightFor(poll: PollElement, count: number): number {
  return Math.round(pollUnit(poll) * rowsFor(count))
}

/** Where the parts of a poll lie, in board units. */
export interface PollLayout {
  strip: number
  pad: number
  /** The question's box. */
  question: { x: number; y: number; w: number; h: number }
  /** A box per answer, in the poll's order. */
  rows: { id: string; x: number; y: number; w: number; h: number }[]
  /** The size of the text in the rows, and of the question. */
  fontSize: number
  questionSize: number
}

export function pollLayout(poll: PollElement): PollLayout {
  const { x, y, w } = poll.data
  const unit = pollUnit(poll)
  const strip = Math.max(POLL_STRIP_MIN, unit * STRIP_ROWS)
  const pad = Math.max(4, Math.min(unit * 0.35, w * 0.05))
  const questionTop = y + strip
  const questionHeight = unit * QUESTION_ROWS
  const rowsTop = questionTop + questionHeight
  return {
    strip,
    pad,
    question: {
      x: x + pad,
      y: questionTop,
      w: Math.max(1, w - pad * 2),
      h: questionHeight,
    },
    rows: poll.data.options.map((option, index) => ({
      id: option.id,
      x: x + pad,
      y: rowsTop + index * unit * (ROW + GAP),
      w: Math.max(1, w - pad * 2),
      h: unit * ROW,
    })),
    fontSize: Math.max(4, unit * 0.36),
    questionSize: Math.max(4, unit * 0.42),
  }
}

/** The answer whose row lies at a point of the board, or null. */
export function pollOptionAt(poll: PollElement, point: Point): string | null {
  const row = pollLayout(poll).rows.find(
    (one) =>
      point.x >= one.x &&
      point.x <= one.x + one.w &&
      point.y >= one.y &&
      point.y <= one.y + one.h,
  )
  return row?.id ?? null
}

/** What a poll's votes add up to. */
export interface PollResult {
  /** How many people voted. */
  voters: number
  /** Per answer: how many chose it, their share of the voters in percent, and the names on a named poll. */
  counts: Map<string, { count: number; percent: number; names: string[] }>
  /** The answer with the most votes, or null without votes or on a tie for the first place. */
  leading: PollOption | null
}

export function pollResult(poll: PollElement): PollResult {
  const { options, votes } = poll.data
  const counts = new Map(
    options.map((option) => [
      option.id,
      { count: 0, percent: 0, names: [] as string[] },
    ]),
  )
  for (const vote of votes) {
    for (const choice of vote.choices) {
      const entry = counts.get(choice)
      if (entry !== undefined) {
        entry.count++
        if (vote.name !== undefined) {
          entry.names.push(vote.name)
        }
      }
    }
  }
  const voters = votes.length
  let leading: PollOption | null = null
  let most = 0
  let tie = false
  for (const option of options) {
    const entry = counts.get(option.id)!
    entry.percent = voters === 0 ? 0 : Math.round((entry.count / voters) * 100)
    if (entry.count > most) {
      most = entry.count
      leading = option
      tie = false
    } else if (entry.count === most && most > 0) {
      tie = true
    }
  }
  return { voters, counts, leading: tie ? null : leading }
}

/** A poll's votes after one change, as the server makes it; the same list when nothing changes. */
export function withPollOp(
  data: PollData,
  op: PollOp,
  key: string,
  name: string | undefined,
): PollVote[] {
  const { votes } = data
  switch (op.op) {
    case 'set': {
      const ids = new Set(data.options.map((option) => option.id))
      let choices = op.choices.filter(
        (choice, index) =>
          ids.has(choice) && op.choices.indexOf(choice) === index,
      )
      if (data.multi !== true) {
        choices = choices.slice(0, 1)
      }
      if (choices.length === 0) {
        return withPollOp(data, { op: 'unset' }, key, name)
      }
      const named = name
        ?.replace(/[\r\n]+/g, ' ')
        .trim()
        .slice(0, POLL_NAME_MAX)
      const vote: PollVote = { key, choices }
      if (data.named === true && named !== undefined && named !== '') {
        vote.name = named
      }
      const index = votes.findIndex((other) => other.key === key)
      if (index === -1) {
        return [...votes, vote]
      }
      const before = votes[index]
      if (
        before.name === vote.name &&
        before.choices.length === choices.length &&
        before.choices.every((choice, at) => choice === choices[at])
      ) {
        return votes
      }
      return votes.map((other, at) => (at === index ? vote : other))
    }
    case 'unset':
      return votes.some((other) => other.key === key)
        ? votes.filter((other) => other.key !== key)
        : votes
    case 'clear':
      return votes.length === 0 ? votes : []
  }
}

/**
 * The change a tap on an answer makes of one's vote: with one answer allowed,
 * the answer, or no vote when it was the one chosen; with several, the answer
 * added or taken away, in the poll's order.
 */
export function tapOp(
  poll: PollElement,
  own: PollVote | undefined,
  option: string,
): PollOp {
  const chosen = own?.choices ?? []
  if (poll.data.multi !== true) {
    return chosen.length === 1 && chosen[0] === option
      ? { op: 'unset' }
      : { op: 'set', choices: [option] }
  }
  const next = chosen.includes(option)
    ? chosen.filter((choice) => choice !== option)
    : [...chosen, option]
  const order = poll.data.options.map((one) => one.id)
  next.sort((a, b) => order.indexOf(a) - order.indexOf(b))
  return next.length === 0 ? { op: 'unset' } : { op: 'set', choices: next }
}

/** A new id for an answer: short, and unique enough within one poll. */
export function newOptionId(): string {
  return newId().replace(/-/g, '').slice(0, 12)
}

export function newPoll(
  corner: Point,
  size: { w: number; h: number },
  z: number,
  texts: { question: string; yes: string; no: string },
): PollElement {
  return {
    id: newId(),
    type: 'poll',
    z,
    version: 0,
    data: {
      x: corner.x,
      y: corner.y,
      w: size.w,
      h: size.h,
      question: texts.question,
      options: [
        { id: newOptionId(), text: texts.yes },
        { id: newOptionId(), text: texts.no },
      ],
      votes: [],
    },
  }
}

/** Puts an open, anonymous poll on the board, its middle at the point, in the language shown. */
export function placePoll(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const note = store.newNoteSize()
  const size = {
    w: Math.round(note.w * NEW_WIDTH),
    h: Math.round(note.h * NEW_ROW * rowsFor(POLL_MIN_OPTIONS)),
  }
  const words = currentMessages().board.poll
  const poll = newPoll(
    cornerAt({ x: center.x - size.w / 2, y: center.y - size.h / 2 }, snap),
    size,
    store.top(),
    { question: words.newQuestion, yes: words.yes, no: words.no },
  )
  store.run(() => store.set(poll))
  store.select([poll.id])
  store.setTool('select')
}

/** Whether a poll does not show who voted. */
export function isAnonymousPoll(element: BoardElement | undefined): boolean {
  return element?.type === 'poll' && element.data.named !== true
}

/** How far around an anonymous poll the pointer is hidden already, in board units. */
const HIDE_AROUND = 16

/** Whether a point of the board lies on, or just around, an anonymous poll: there the others do not see the pointer. */
export function onAnonymousPoll(
  point: Point,
  elements: readonly BoardElement[],
): boolean {
  return elements.some(
    (element) =>
      element.type === 'poll' &&
      isAnonymousPoll(element) &&
      point.x >= element.data.x - HIDE_AROUND &&
      point.x <= element.data.x + element.data.w + HIDE_AROUND &&
      point.y >= element.data.y - HIDE_AROUND &&
      point.y <= element.data.y + element.data.h + HIDE_AROUND,
  )
}

/** The one selected poll, if exactly one element is selected and it is a poll. */
export function selectedPoll(store: BoardStore): PollElement | undefined {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'poll'
    ? selected[0]
    : undefined
}

/** The settings of a poll that are stored with it as a whole. */
export type PollChange = Partial<
  Pick<
    PollData,
    'question' | 'options' | 'multi' | 'named' | 'hidden' | 'closed'
  >
>

/**
 * Changes a poll's question, answers or settings as one step. A flag that is
 * false is left out, as the server keeps only true. New answers grow the
 * poll, so that its rows keep their size; votes for answers that are gone
 * are dropped, here as on the server.
 */
export function changePoll(store: BoardStore, id: string, change: PollChange) {
  const poll = store.get(id)
  if (poll?.type !== 'poll' || !store.canEdit || poll.data.locked === true) {
    return
  }
  const data: PollData = { ...poll.data, ...change }
  for (const flag of ['multi', 'named', 'hidden', 'closed'] as const) {
    if (data[flag] !== true) {
      delete data[flag]
    }
  }
  if (change.question !== undefined) {
    data.question = oneLine(change.question).slice(0, POLL_QUESTION_MAX)
  }
  if (change.options !== undefined) {
    data.options = change.options.map((option) => ({
      ...option,
      text: oneLine(option.text).slice(0, POLL_OPTION_MAX),
    }))
    data.h = pollHeightFor(poll, data.options.length)
  }
  const ids = new Set(data.options.map((option) => option.id))
  data.votes = data.votes
    .map((vote) => {
      let choices = vote.choices.filter((choice) => ids.has(choice))
      if (data.multi !== true) {
        choices = choices.slice(0, 1)
      }
      return { ...vote, choices }
    })
    .filter((vote) => vote.choices.length > 0)
  store.run(() => store.set({ ...poll, data }))
}

function oneLine(text: string): string {
  return text.replace(/[\r\n]+/g, ' ')
}
