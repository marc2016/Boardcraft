/**
 * The layout of timelines (#389): their dates, axis, milestones, phases and the
 * sticky notes that belong to a date on them. Everything here is pure: it reads
 * a timeline and its notes and returns what follows from them, the same in
 * every browser. What changes the board is in `timelines.ts`.
 */

import type { Box, Point } from './geometry'
import {
  DEFAULT_NOTE_SIZE,
  type BoardElement,
  type NoteElement,
  type TimelineData,
  type TimelineElement,
  type TimelineScale,
} from './model'

export const SCALES: readonly TimelineScale[] = [
  'day',
  'week',
  'month',
  'quarter',
]
/** How wide one day is in each scale, so that one unit is about 110 to 180 wide. */
export const DAY_WIDTH: Record<TimelineScale, number> = {
  day: 48,
  week: 16,
  month: 5,
  quarter: 2,
}
/** The longest span in days each scale shows, so that a timeline stays below 12,000 wide. */
export const MAX_SPAN: Record<TimelineScale, number> = {
  day: 92,
  week: 732,
  month: 1830,
  quarter: 3660,
}
/** The most milestones and phases a timeline holds, and the longest title, as the server allows. */
export const MAX_MILESTONES = 100
export const MAX_PHASES = 50
export const TIMELINE_TITLE_MAX = 80
/** The lanes for phases below the axis. */
export const LANES = 8

/** The room left and right of the axis. */
export const TIMELINE_SIDE = 32
/** The room above the milestone labels. */
export const TIMELINE_TOP = 16
/** The height of one row of milestone labels. */
export const LABEL_ROW = 30
/** The stem from the lowest row of labels down to the axis. */
export const STEM = 14
/** The axis with its ticks and its two rows of labels. */
export const AXIS_BAND = 60
/** One lane of phases. */
export const LANE_HEIGHT = 36
export const PHASE_HEIGHT = 28
/** The room between notes, and around the band of notes. */
export const TIMELINE_GAP = 16
/** A timeline is never narrower than this. */
export const TIMELINE_MIN_WIDTH = 320
/** The widest label of a milestone. */
export const LABEL_MAX_WIDTH = 200
export const LABEL_SIZE = 13

const DAY_MS = 86_400_000
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/

/** The day a `YYYY-MM-DD` date is, counted from 1 January 1970; NaN for anything else. */
export function dayOf(date: string): number {
  const match = ISO_DATE.exec(date)
  if (match === null) {
    return Number.NaN
  }
  const [year, month, day] = [
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
  ]
  const time = Date.UTC(year, month - 1, day)
  const back = new Date(time)
  if (
    back.getUTCFullYear() !== year ||
    back.getUTCMonth() !== month - 1 ||
    back.getUTCDate() !== day
  ) {
    return Number.NaN
  }
  return Math.round(time / DAY_MS)
}

/** The `YYYY-MM-DD` date of a day counted from 1 January 1970. */
export function dateOf(day: number): string {
  return new Date(day * DAY_MS).toISOString().slice(0, 10)
}

export function isDate(date: string): boolean {
  return !Number.isNaN(dayOf(date))
}

/** Today in the person's own time zone, as `YYYY-MM-DD`. */
export function todayDate(now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/** The parts of a day: year, month from 0, day of the month. */
function partsOf(day: number): { year: number; month: number; date: number } {
  const at = new Date(day * DAY_MS)
  return {
    year: at.getUTCFullYear(),
    month: at.getUTCMonth(),
    date: at.getUTCDate(),
  }
}

function dayFrom(year: number, month: number, date = 1): number {
  return Math.round(Date.UTC(year, month, date) / DAY_MS)
}

/** The first day of the month of `day`, `months` later. */
export function monthStart(day: number, months = 0): number {
  const { year, month } = partsOf(day)
  return dayFrom(year, month + months)
}

/** The ISO week of a day: 1 to 53. */
export function isoWeek(day: number): number {
  // Thursday decides the year of the week.
  const weekday = (((day + 3) % 7) + 7) % 7 // 0 on a Monday
  const thursday = day - weekday + 3
  const { year } = partsOf(thursday)
  return Math.floor((thursday - dayFrom(year, 0, 1)) / 7) + 1
}

/** The first and last day of a timeline, both included; the end is never before the start. */
export function rangeOf(data: Pick<TimelineData, 'start' | 'end'>): {
  first: number
  last: number
} {
  const first = dayOf(data.start)
  const last = dayOf(data.end)
  return { first, last: Math.max(first, last) }
}

/** How many days a timeline shows. */
export function spanOf(data: Pick<TimelineData, 'start' | 'end'>): number {
  const { first, last } = rangeOf(data)
  return last - first + 1
}

/** A unit of the axis: where it starts on the board and how wide it is, with its label. */
export interface AxisUnit {
  x: number
  w: number
  label: string
}

export interface PlacedMilestone {
  id: string
  title: string
  date: string
  /** The marker on the axis. */
  x: number
  /** The label: its box and its row, 0 right above the axis. */
  label: Box
  row: number
}

export interface PlacedPhase {
  id: string
  title: string
  lane: number
  box: Box
}

export interface NotePlace {
  id: string
  x: number
  y: number
  w: number
  h: number
}

export interface TimelineLayout {
  w: number
  h: number
  axisLeft: number
  axisRight: number
  axisY: number
  dayWidth: number
  first: number
  last: number
  minor: AxisUnit[]
  major: AxisUnit[]
  milestones: PlacedMilestone[]
  phases: PlacedPhase[]
  /** Where the band of notes starts. */
  bandTop: number
  notes: NotePlace[]
}

/** The words that label the axis, in the language shown; given by the caller so that this stays pure. */
export interface AxisWords {
  day: (day: number) => string
  week: (week: number) => string
  month: (day: number) => string
  monthLong: (day: number) => string
  quarter: (quarter: number) => string
  year: (year: number) => string
}

const PLAIN_WORDS: AxisWords = {
  day: (day) => String(partsOf(day).date),
  week: (week) => `W${week}`,
  month: (day) => String(partsOf(day).month + 1),
  monthLong: (day) => `${partsOf(day).month + 1}/${partsOf(day).year}`,
  quarter: (quarter) => `Q${quarter}`,
  year: (year) => String(year),
}

/** How wide a milestone label is: estimated from its title, so that every browser lays it out alike. */
export function labelWidth(title: string): number {
  return Math.min(
    LABEL_MAX_WIDTH,
    Math.max(48, Math.ceil(title.length * LABEL_SIZE * 0.56) + 20),
  )
}

/** The day under a point of the board on a timeline's axis, kept inside its range. */
export function dayAt(layout: TimelineLayout, x: number): number {
  const day = layout.first + Math.floor((x - layout.axisLeft) / layout.dayWidth)
  return Math.min(layout.last, Math.max(layout.first, day))
}

/** The middle of a day on the axis; days outside the range sit at its ends. */
export function xOfDay(layout: TimelineLayout, day: number): number {
  const kept = Math.min(layout.last, Math.max(layout.first, day))
  return layout.axisLeft + (kept - layout.first + 0.5) * layout.dayWidth
}

/** Whether the note lies on this timeline. */
export function isOnTimeline(
  note: NoteElement,
  timeline: TimelineElement,
): boolean {
  const dated = note.data.dated
  return (
    dated !== undefined && dated.timeline === timeline.id && isDate(dated.date)
  )
}

/** The notes on the timeline, among `elements`. */
export function notesOnTimeline(
  timeline: TimelineElement,
  elements: Iterable<BoardElement>,
): NoteElement[] {
  const notes: NoteElement[] = []
  for (const element of elements) {
    if (element.type === 'note' && isOnTimeline(element, timeline)) {
      notes.push(element)
    }
  }
  return notes
}

function units(
  first: number,
  last: number,
  next: (day: number) => number,
  start: (day: number) => number,
  label: (day: number) => string,
  axisLeft: number,
  dayWidth: number,
): AxisUnit[] {
  const result: AxisUnit[] = []
  let at = start(first)
  while (at <= last) {
    const end = next(at)
    const from = Math.max(at, first)
    const to = Math.min(end, last + 1)
    result.push({
      x: axisLeft + (from - first) * dayWidth,
      w: (to - from) * dayWidth,
      label: label(at),
    })
    at = end
  }
  return result
}

function yearStart(day: number): number {
  return dayFrom(partsOf(day).year, 0)
}

function quarterStart(day: number): number {
  const { year, month } = partsOf(day)
  return dayFrom(year, month - (month % 3))
}

function weekStart(day: number): number {
  return day - ((((day + 3) % 7) + 7) % 7)
}

/**
 * Where everything of the timeline lies, with `notes` the notes on it (others
 * are left out): milestone labels in rows above the axis, the axis with its
 * units, the lanes of phases, and the notes in a band below, each at its date,
 * resting on those below it where they would overlap.
 */
export function timelineLayout(
  timeline: TimelineElement,
  notes: readonly NoteElement[] = [],
  words: AxisWords = PLAIN_WORDS,
): TimelineLayout {
  const { x, y, scale } = timeline.data
  const { first, last } = rangeOf(timeline.data)
  const dayWidth = DAY_WIDTH[scale] ?? DAY_WIDTH.month
  const axisWidth = (last - first + 1) * dayWidth
  const w = Math.max(TIMELINE_MIN_WIDTH, axisWidth + 2 * TIMELINE_SIDE)
  const axisLeft = x + Math.round((w - axisWidth) / 2)
  const axisRight = axisLeft + axisWidth
  const partial = { axisLeft, first, last, dayWidth } as TimelineLayout

  // Milestones in the range, in rows where their labels would overlap.
  const shown = timeline.data.milestones
    .map((milestone) => ({ milestone, day: dayOf(milestone.date) }))
    .filter(({ day }) => day >= first && day <= last)
    .sort((a, b) =>
      a.day !== b.day
        ? a.day - b.day
        : a.milestone.id < b.milestone.id
          ? -1
          : 1,
    )
  const rowEnds: number[] = []
  const placed = shown.map(({ milestone, day }) => {
    const mx = xOfDay(partial, day)
    const lw = labelWidth(milestone.title)
    const lx = Math.min(Math.max(mx - lw / 2, x + 4), x + w - 4 - lw)
    let row = rowEnds.findIndex((end) => end + 8 <= lx)
    if (row === -1) {
      row = rowEnds.length
      rowEnds.push(lx + lw)
    } else {
      rowEnds[row] = lx + lw
    }
    return { milestone, mx, lx, lw, row }
  })
  const rows = Math.max(1, rowEnds.length)
  const axisY = y + TIMELINE_TOP + rows * LABEL_ROW + STEM
  const milestones: PlacedMilestone[] = placed.map(
    ({ milestone, mx, lx, lw, row }) => ({
      id: milestone.id,
      title: milestone.title,
      date: milestone.date,
      x: mx,
      row,
      label: {
        x: lx,
        y: axisY - STEM - (row + 1) * LABEL_ROW + 3,
        w: lw,
        h: 24,
      },
    }),
  )

  // Phases in the range, cut to it, in their lanes.
  const phases: PlacedPhase[] = []
  for (const phase of timeline.data.phases) {
    const from = Math.max(dayOf(phase.from), first)
    const to = Math.min(dayOf(phase.to), last)
    if (Number.isNaN(from) || Number.isNaN(to) || to < from) {
      continue
    }
    const lane = Math.min(LANES - 1, Math.max(0, phase.lane))
    phases.push({
      id: phase.id,
      title: phase.title,
      lane,
      box: {
        x: axisLeft + (from - first) * dayWidth,
        y: axisY + AXIS_BAND + lane * LANE_HEIGHT,
        w: (to - from + 1) * dayWidth,
        h: PHASE_HEIGHT,
      },
    })
  }
  const lanes =
    phases.length === 0 ? 0 : Math.max(...phases.map((p) => p.lane)) + 1
  const bandTop = axisY + AXIS_BAND + lanes * LANE_HEIGHT

  // Notes at their dates, dropped from the top of the band onto those below.
  const sorted = [...notes]
    .filter((note) => isOnTimeline(note, timeline))
    .map((note) => ({ note, day: dayOf(note.data.dated!.date) }))
    .sort((a, b) =>
      a.day !== b.day ? a.day - b.day : a.note.id < b.note.id ? -1 : 1,
    )
  const places: NotePlace[] = []
  for (const { note, day } of sorted) {
    const { w: nw, h: nh } = note.data
    const middle = xOfDay(partial, day)
    const nx = Math.round(
      Math.min(
        Math.max(middle - nw / 2, x + TIMELINE_GAP / 2),
        Math.max(x + TIMELINE_GAP / 2, x + w - TIMELINE_GAP / 2 - nw),
      ),
    )
    let ny = bandTop + TIMELINE_GAP
    for (const other of places) {
      if (other.x < nx + nw + 4 && nx < other.x + other.w + 4) {
        ny = Math.max(ny, other.y + other.h + TIMELINE_GAP / 2)
      }
    }
    places.push({ id: note.id, x: nx, y: ny, w: nw, h: nh })
  }
  const bottom = Math.max(
    bandTop + DEFAULT_NOTE_SIZE + 2 * TIMELINE_GAP,
    ...places.map((place) => place.y + place.h + TIMELINE_GAP),
  )

  // The units of the axis and the larger units above them.
  const minorOf: Record<
    TimelineScale,
    [(day: number) => number, (day: number) => number, (day: number) => string]
  > = {
    day: [(day) => day, (day) => day + 1, words.day],
    week: [weekStart, (day) => day + 7, (day) => words.week(isoWeek(day))],
    month: [(day) => monthStart(day), (day) => monthStart(day, 1), words.month],
    quarter: [
      quarterStart,
      (day) => monthStart(day, 3),
      (day) => words.quarter(Math.floor(partsOf(day).month / 3) + 1),
    ],
  }
  const [minorStart, minorNext, minorLabel] = minorOf[scale] ?? minorOf.month
  const minor = units(
    first,
    last,
    minorNext,
    minorStart,
    minorLabel,
    axisLeft,
    dayWidth,
  )
  const major =
    scale === 'day' || scale === 'week'
      ? units(
          first,
          last,
          (day) => monthStart(day, 1),
          (day) => monthStart(day),
          words.monthLong,
          axisLeft,
          dayWidth,
        )
      : units(
          first,
          last,
          (day) => dayFrom(partsOf(day).year + 1, 0),
          yearStart,
          (day) => words.year(partsOf(day).year),
          axisLeft,
          dayWidth,
        )

  return {
    w,
    h: bottom - y,
    axisLeft,
    axisRight,
    axisY,
    dayWidth,
    first,
    last,
    minor,
    major,
    milestones,
    phases,
    bandTop,
    notes: places,
  }
}

/**
 * What has to be written for the timeline to match its layout: the timeline
 * with its size, and every note at its place; only those that differ.
 */
export function timelineWrites(
  timeline: TimelineElement,
  notes: readonly NoteElement[],
): BoardElement[] {
  const layout = timelineLayout(timeline, notes)
  const writes: BoardElement[] = []
  if (timeline.data.w !== layout.w || timeline.data.h !== layout.h) {
    writes.push({
      ...timeline,
      data: { ...timeline.data, w: layout.w, h: layout.h },
    })
  }
  const byId = new Map(notes.map((note) => [note.id, note]))
  for (const place of layout.notes) {
    const note = byId.get(place.id)!
    if (note.data.x !== place.x || note.data.y !== place.y) {
      writes.push({ ...note, data: { ...note.data, x: place.x, y: place.y } })
    }
  }
  return writes
}

/** The timelines that a change of these elements, before and after, may have to be laid out again for. */
export function timelinesTouched(
  changes: Iterable<{
    before: BoardElement | null
    after: BoardElement | null
  }>,
): Set<string> {
  const timelines = new Set<string>()
  for (const { before, after } of changes) {
    for (const element of [before, after]) {
      if (element?.type === 'timeline') {
        timelines.add(element.id)
      } else if (element?.type === 'note' && element.data.dated !== undefined) {
        timelines.add(element.data.dated.timeline)
      }
    }
  }
  return timelines
}

/**
 * A copy of a note keeps its date only if its timeline was copied too, then on
 * the copy of the timeline; otherwise it is a free note.
 */
export function copiedDate(
  copy: NoteElement,
  ids: ReadonlyMap<string, string>,
): NoteElement {
  const dated = copy.data.dated
  if (dated === undefined) {
    return copy
  }
  const timeline = ids.get(dated.timeline)
  const data = { ...copy.data }
  if (timeline === undefined) {
    delete data.dated
  } else {
    data.dated = { ...dated, timeline }
  }
  return { ...copy, data }
}

/** A milestone or a phase that a press on the timeline grabbed. */
export type TimelinePart =
  { kind: 'milestone'; id: string } | { kind: 'phase'; id: string }

/** The milestone or phase under a point, the one drawn on top first. */
export function timelinePartAt(
  layout: TimelineLayout,
  point: Point,
): TimelinePart | undefined {
  for (const milestone of [...layout.milestones].reverse()) {
    const { label } = milestone
    const onLabel =
      point.x >= label.x &&
      point.x <= label.x + label.w &&
      point.y >= label.y &&
      point.y <= label.y + label.h
    const onMarker =
      Math.abs(point.x - milestone.x) <= 12 &&
      Math.abs(point.y - layout.axisY) <= 12
    if (onLabel || onMarker) {
      return { kind: 'milestone', id: milestone.id }
    }
  }
  for (const phase of [...layout.phases].reverse()) {
    const { box } = phase
    if (
      point.x >= box.x &&
      point.x <= box.x + box.w &&
      point.y >= box.y &&
      point.y <= box.y + box.h
    ) {
      return { kind: 'phase', id: phase.id }
    }
  }
  return undefined
}

/**
 * The timeline with a milestone or phase moved by whole days, kept inside the
 * range; itself when nothing changes.
 */
export function withPartMoved(
  timeline: TimelineElement,
  part: TimelinePart,
  days: number,
): TimelineElement {
  const { first, last } = rangeOf(timeline.data)
  if (part.kind === 'milestone') {
    const milestones = timeline.data.milestones.map((milestone) => {
      if (milestone.id !== part.id) {
        return milestone
      }
      const day = Math.min(last, Math.max(first, dayOf(milestone.date) + days))
      return { ...milestone, date: dateOf(day) }
    })
    return { ...timeline, data: { ...timeline.data, milestones } }
  }
  const phases = timeline.data.phases.map((phase) => {
    if (phase.id !== part.id) {
      return phase
    }
    const from = dayOf(phase.from)
    const to = dayOf(phase.to)
    // The whole bar stays in the range, as far as it fits.
    const shift = Math.min(
      Math.max(days, first - from),
      Math.max(last - to, first - from),
    )
    return { ...phase, from: dateOf(from + shift), to: dateOf(to + shift) }
  })
  return { ...timeline, data: { ...timeline.data, phases } }
}

/** The box a day takes in the band of notes, down to `bottom`, to show where notes let go would go. */
export function dropBox(
  layout: TimelineLayout,
  day: number,
  bottom: number,
): Box {
  const width = Math.max(layout.dayWidth, 8)
  return {
    x: xOfDay(layout, day) - width / 2,
    y: layout.bandTop,
    w: width,
    h: Math.max(bottom - layout.bandTop, 0),
  }
}
