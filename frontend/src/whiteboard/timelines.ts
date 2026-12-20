/**
 * Timelines (#389): an axis of dates with milestones, phases and sticky notes
 * that belong to a date. A note names its date (`NoteData.dated`); the layout
 * (`timelineLayout.ts`) puts the notes at their dates and sizes the timeline;
 * the store runs it at the end of every step that touches a timeline or its
 * notes. Here: placing timelines, putting notes on them and taking them off,
 * and changing range, scale, milestones and phases.
 */

import { currentMessages } from '@/i18n'
import { dateFormat } from '@/lib/format'

import { cornerAt, type PlaceSnap } from './actions'
import { frameOf, type Point } from './geometry'
import {
  isLocked,
  newId,
  TIMELINE_COLOR,
  type BoardElement,
  type NoteElement,
  type TimelineElement,
  type TimelineMilestone,
  type TimelinePhase,
  type TimelineScale,
} from './model'
import type { BoardStore } from './store'
import { sortable } from './tables'
import {
  dateOf,
  dayAt,
  dayOf,
  isOnTimeline,
  LANES,
  MAX_MILESTONES,
  MAX_PHASES,
  MAX_SPAN,
  monthStart,
  notesOnTimeline,
  rangeOf,
  TIMELINE_TITLE_MAX,
  timelineLayout,
  todayDate,
  type AxisWords,
  type TimelineLayout,
} from './timelineLayout'

const DAY_MS = 86_400_000

function utc(day: number): Date {
  return new Date(day * DAY_MS)
}

/** The words of the axis in the language shown. */
export function axisWords(): AxisWords {
  const texts = currentMessages().board.timeline
  const day = dateFormat({ day: 'numeric', timeZone: 'UTC' })
  const month = dateFormat({ month: 'short', timeZone: 'UTC' })
  const monthLong = dateFormat({
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  return {
    day: (value) => day.format(utc(value)),
    week: texts.week,
    month: (value) => month.format(utc(value)),
    monthLong: (value) => monthLong.format(utc(value)),
    quarter: texts.quarter,
    year: (year) => String(year),
  }
}

/** A date as the language shown writes it: "20 Dec 2026". */
export function formatDay(date: string): string {
  const day = dayOf(date)
  if (Number.isNaN(day)) {
    return date
  }
  return dateFormat({
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(utc(day))
}

/** The layout of a timeline with the words of the language shown. */
export function shownLayout(
  timeline: TimelineElement,
  notes: readonly NoteElement[] = [],
): TimelineLayout {
  return timelineLayout(timeline, notes, axisWords())
}

/** A new timeline: six months in months from the first of this month, its top left at the corner. */
export function newTimeline(
  corner: Point,
  z: number,
  today: string = todayDate(),
): TimelineElement {
  const first = monthStart(dayOf(today))
  const timeline: TimelineElement = {
    id: newId(),
    type: 'timeline',
    z,
    version: 0,
    data: {
      x: corner.x,
      y: corner.y,
      w: 0,
      h: 0,
      start: dateOf(first),
      end: dateOf(monthStart(first, 6) - 1),
      scale: 'month',
      milestones: [],
      phases: [],
      color: TIMELINE_COLOR,
    },
  }
  const layout = timelineLayout(timeline)
  return { ...timeline, data: { ...timeline.data, w: layout.w, h: layout.h } }
}

/** Puts a new timeline on the board, its top left at the point, and selects it. */
export function placeTimeline(store: BoardStore, at: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const timeline = newTimeline(cornerAt(at, snap), store.top())
  store.run(() => store.set(timeline))
  store.select([timeline.id])
  store.setTool('select')
}

/** "Timeline from 1 Dec 2026 to 31 May 2027, 2 milestones, 1 phase", for screen readers. */
export function timelineName(timeline: TimelineElement): string {
  const { start, end, milestones, phases } = timeline.data
  return currentMessages().board.timeline.name(
    formatDay(start),
    formatDay(end),
    milestones.length,
    phases.length,
  )
}

/** The highest timeline under a point, apart from `skip`; none when it is locked. */
export function timelineAt(
  store: BoardStore,
  point: Point,
  skip: ReadonlySet<string> = new Set(),
): TimelineElement | undefined {
  const all = store.all()
  for (let index = all.length - 1; index >= 0; index--) {
    const element = all[index]
    if (element.type !== 'timeline' || skip.has(element.id)) {
      continue
    }
    const box = frameOf(element, store.scene)
    if (
      point.x < box.x ||
      point.x >= box.x + box.w ||
      point.y < box.y ||
      point.y >= box.y + box.h
    ) {
      continue
    }
    return isLocked(element) ? undefined : element
  }
  return undefined
}

function withDate(
  note: NoteElement,
  timeline: string | undefined,
  date = '',
): NoteElement {
  const data = { ...note.data }
  if (timeline === undefined) {
    delete data.dated
  } else {
    data.dated = { timeline, date }
    delete data.cell
  }
  return { ...note, data }
}

/** The day under the middle of a note on a timeline's axis. */
function dayUnder(layout: TimelineLayout, note: NoteElement): number {
  return dayAt(layout, note.data.x + note.data.w / 2)
}

/**
 * Where notes dragged to `point` would go: the timeline under it and the day
 * under the middle of the first note. None when no note can be put on one.
 */
export function timelineDrop(
  store: BoardStore,
  moved: readonly BoardElement[],
  point: Point,
):
  | { timeline: TimelineElement; layout: TimelineLayout; day: number }
  | undefined {
  const notes = moved.filter(sortable)
  if (notes.length === 0) {
    return undefined
  }
  const skip = new Set(moved.map((element) => element.id))
  const timeline = timelineAt(store, point, skip)
  if (timeline === undefined) {
    return undefined
  }
  const layout = timelineLayout(timeline)
  return { timeline, layout, day: dayUnder(layout, notes[0]) }
}

/**
 * After a move, inside its step, for the notes not sorted into a table: notes
 * let go over a timeline belong to the day under their middle; notes of a
 * timeline let go elsewhere leave it, unless their timeline is locked or moved
 * along. `point` is where the pointer was let go, on the board.
 * @return the ids of the notes put on a timeline
 */
export function settleTimelines(
  store: BoardStore,
  movedIds: readonly string[],
  point: Point,
): Set<string> {
  const moved = movedIds.flatMap((id) => store.get(id) ?? [])
  const movedSet = new Set(movedIds)
  const target = timelineDrop(store, moved, point)
  const put = new Set<string>()
  if (target !== undefined) {
    let top = store.top()
    for (const note of moved.filter(sortable)) {
      let next = withDate(
        note,
        target.timeline.id,
        dateOf(dayUnder(target.layout, note)),
      )
      if (next.z <= target.timeline.z) {
        next = { ...next, z: top++ }
      }
      store.set(next)
      put.add(note.id)
    }
    store.announce(
      currentMessages().board.timeline.dated(
        put.size,
        formatDay(dateOf(target.day)),
      ),
    )
  }
  for (const element of moved) {
    if (
      element.type !== 'note' ||
      put.has(element.id) ||
      element.data.dated === undefined
    ) {
      continue
    }
    const timeline = store.get(element.data.dated.timeline)
    if (timeline?.type !== 'timeline' || !isOnTimeline(element, timeline)) {
      store.set(withDate(element, undefined), { layout: true })
      continue
    }
    if (movedSet.has(timeline.id) || isLocked(timeline)) {
      continue
    }
    store.set(withDate(element, undefined))
  }
  return put
}

function editable(store: BoardStore, id: string): TimelineElement | undefined {
  const timeline = store.get(id)
  return timeline?.type === 'timeline' && store.canEdit && !isLocked(timeline)
    ? timeline
    : undefined
}

/** Changes a timeline in one step; `change` returns it changed, or itself for no change. */
export function changeTimeline(
  store: BoardStore,
  id: string,
  change: (timeline: TimelineElement) => TimelineElement,
) {
  const timeline = editable(store, id)
  if (timeline === undefined) {
    return
  }
  const next = change(timeline)
  if (next !== timeline) {
    store.run(() => store.set(next))
  }
}

/** The end kept within what the scale shows, and not before the start. */
function keptEnd(start: number, end: number, scale: TimelineScale): number {
  return Math.min(Math.max(end, start), start + MAX_SPAN[scale] - 1)
}

/** The timeline with another start or end; the end follows so that the range stays valid. */
export function withRange(
  timeline: TimelineElement,
  start: string,
  end: string,
): TimelineElement {
  const first = dayOf(start)
  const last = dayOf(end)
  if (Number.isNaN(first) || Number.isNaN(last)) {
    return timeline
  }
  const kept = dateOf(keptEnd(first, last, timeline.data.scale))
  if (start === timeline.data.start && kept === timeline.data.end) {
    return timeline
  }
  return { ...timeline, data: { ...timeline.data, start, end: kept } }
}

/** The timeline in another scale; a span too long for it is shortened at the end. */
export function withScale(
  timeline: TimelineElement,
  scale: TimelineScale,
): TimelineElement {
  if (scale === timeline.data.scale) {
    return timeline
  }
  const { first, last } = rangeOf(timeline.data)
  return {
    ...timeline,
    data: {
      ...timeline.data,
      scale,
      end: dateOf(keptEnd(first, last, scale)),
    },
  }
}

/** Today when it lies in the range, else the start. */
function dayForNew(timeline: TimelineElement): string {
  const { first, last } = rangeOf(timeline.data)
  const today = dayOf(todayDate())
  return dateOf(today >= first && today <= last ? today : first)
}

export function withMilestoneAdded(timeline: TimelineElement): TimelineElement {
  if (timeline.data.milestones.length >= MAX_MILESTONES) {
    return timeline
  }
  const milestone: TimelineMilestone = {
    id: newId(),
    title: currentMessages().board.timeline.milestone,
    date: dayForNew(timeline),
  }
  return {
    ...timeline,
    data: {
      ...timeline.data,
      milestones: [...timeline.data.milestones, milestone],
    },
  }
}

export function withPhaseAdded(timeline: TimelineElement): TimelineElement {
  if (timeline.data.phases.length >= MAX_PHASES) {
    return timeline
  }
  const from = dayOf(dayForNew(timeline))
  const { last } = rangeOf(timeline.data)
  // A new phase takes the next free lane, and runs over about an eighth of the range.
  const used = new Set(timeline.data.phases.map((phase) => phase.lane))
  let lane = 0
  while (used.has(lane) && lane < LANES - 1) {
    lane++
  }
  const { first } = rangeOf(timeline.data)
  const length = Math.max(1, Math.round((last - first + 1) / 8))
  const phase: TimelinePhase = {
    id: newId(),
    title: currentMessages().board.timeline.phase,
    from: dateOf(from),
    to: dateOf(Math.min(last, from + length - 1)),
    lane,
  }
  return {
    ...timeline,
    data: { ...timeline.data, phases: [...timeline.data.phases, phase] },
  }
}

/** One line, at most as long as the server takes. */
export function cleanTitle(title: string): string {
  return title.replace(/\s*[\r\n]+\s*/g, ' ').slice(0, TIMELINE_TITLE_MAX)
}

export function withMilestone(
  timeline: TimelineElement,
  id: string,
  change: Partial<Omit<TimelineMilestone, 'id'>>,
): TimelineElement {
  if (change.date !== undefined && Number.isNaN(dayOf(change.date))) {
    return timeline
  }
  const milestones = timeline.data.milestones.map((milestone) =>
    milestone.id === id
      ? {
          ...milestone,
          ...change,
          ...(change.title === undefined
            ? {}
            : { title: cleanTitle(change.title) }),
        }
      : milestone,
  )
  return { ...timeline, data: { ...timeline.data, milestones } }
}

export function withPhase(
  timeline: TimelineElement,
  id: string,
  change: Partial<Omit<TimelinePhase, 'id'>>,
): TimelineElement {
  if (
    (change.from !== undefined && Number.isNaN(dayOf(change.from))) ||
    (change.to !== undefined && Number.isNaN(dayOf(change.to)))
  ) {
    return timeline
  }
  const phases = timeline.data.phases.map((phase) => {
    if (phase.id !== id) {
      return phase
    }
    const next = {
      ...phase,
      ...change,
      ...(change.title === undefined
        ? {}
        : { title: cleanTitle(change.title) }),
    }
    // A phase never ends before it starts: the other end follows.
    if (dayOf(next.to) < dayOf(next.from)) {
      if (change.from !== undefined) {
        next.to = next.from
      } else {
        next.from = next.to
      }
    }
    next.lane = Math.min(LANES - 1, Math.max(0, Math.round(next.lane)))
    return next
  })
  return { ...timeline, data: { ...timeline.data, phases } }
}

export function withoutMilestone(
  timeline: TimelineElement,
  id: string,
): TimelineElement {
  return {
    ...timeline,
    data: {
      ...timeline.data,
      milestones: timeline.data.milestones.filter((each) => each.id !== id),
    },
  }
}

export function withoutPhase(
  timeline: TimelineElement,
  id: string,
): TimelineElement {
  return {
    ...timeline,
    data: {
      ...timeline.data,
      phases: timeline.data.phases.filter((each) => each.id !== id),
    },
  }
}

export { notesOnTimeline }
