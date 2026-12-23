/// <reference types="node" />
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { grownToFitText } from './geometry'
import { forestOf, layoutOf } from './mindmap'
import type {
  NoteElement,
  TableElement,
  TimelineElement,
  TimelineMilestone,
  TimelinePhase,
  TimelineScale,
  TopicElement,
} from './model'
import { tableLayout } from './tableLayout'
import { timelineLayout } from './timelineLayout'

/**
 * The cases the layouts of mind maps, tables and timelines are checked against
 * here and on the server (`MindMapLayout`, `TableCells` and `TimelineLayout` in
 * Java), so that both give every topic and note the same place. Run with UPDATE_LAYOUT_CASES=1 to write
 * what this code computes into the cases, after a wanted change of a layout;
 * the server's tests then show what has to follow there.
 */
const CASES = join(
  __dirname,
  '../../../backend/src/test/resources/layout-cases',
)
const update = process.env.UPDATE_LAYOUT_CASES === '1'

function cases<T>(kind: string): { file: string; data: T }[] {
  const folder = join(CASES, kind)
  return readdirSync(folder)
    .filter((name) => name.endsWith('.json'))
    .sort()
    .map((name) => ({
      file: join(folder, name),
      data: JSON.parse(readFileSync(join(folder, name), 'utf8')) as T,
    }))
}

function settle<T extends { expected?: unknown }>(
  file: string,
  data: T,
  computed: unknown,
) {
  if (update) {
    writeFileSync(
      file,
      JSON.stringify({ ...data, expected: computed }, null, 2) + '\n',
    )
    return
  }
  expect(computed).toEqual(data.expected)
}

interface MapCase {
  name: string
  topics: (TopicElement['data'] & { id: string })[]
  centre: string
  expected?: Record<string, { x: number; y: number }>
}

interface NoteCase {
  name: string
  text: string
  w: number
  h: number
  /** The height the server gives the note (`NoteFit` in Java); the server's tests write and check it. */
  expected: { h: number }
}

interface TableCase {
  name: string
  table: { id: string; x: number; y: number; columns: string[]; rows: string[] }
  notes: {
    id: string
    w: number
    h: number
    column: string
    row?: string
    order: number
  }[]
  expected?: {
    w: number
    h: number
    notes: Record<string, { x: number; y: number }>
  }
}

interface TimelineCase {
  name: string
  timeline: {
    id: string
    x: number
    y: number
    start: string
    end: string
    scale: TimelineScale
    milestones: TimelineMilestone[]
    phases: TimelinePhase[]
  }
  notes: { id: string; w: number; h: number; date: string }[]
  expected?: {
    w: number
    h: number
    notes: Record<string, { x: number; y: number }>
  }
}

describe('layout cases shared with the server', () => {
  for (const { file, data } of cases<MapCase>('mindmap')) {
    it(`mind map: ${data.name}`, () => {
      const topics: TopicElement[] = data.topics.map(({ id, ...rest }) => ({
        id,
        type: 'topic',
        z: 1,
        version: 1,
        data: { ...rest, text: '' },
      }))
      const placed = layoutOf(forestOf(topics), data.centre)
      settle(file, data, Object.fromEntries([...placed].sort()))
    })
  }

  for (const { file, data } of cases<TableCase>('table')) {
    it(`table: ${data.name}`, () => {
      const table: TableElement = {
        id: data.table.id,
        type: 'table',
        z: 1,
        version: 1,
        data: {
          x: data.table.x,
          y: data.table.y,
          w: 0,
          h: 0,
          columns: data.table.columns.map((id) => ({ id, name: '' })),
          rows: data.table.rows.map((id) => ({ id, name: '' })),
          color: 'blue',
        },
      }
      const notes: NoteElement[] = data.notes.map((note) => ({
        id: note.id,
        type: 'note',
        z: 2,
        version: 1,
        data: {
          x: 0,
          y: 0,
          w: note.w,
          h: note.h,
          color: 'yellow',
          text: '',
          cell: {
            table: data.table.id,
            column: note.column,
            ...(note.row !== undefined && { row: note.row }),
            order: note.order,
          },
        },
      }))
      const layout = tableLayout(table, notes)
      const places: [string, { x: number; y: number }][] = layout.cells
        .flatMap((cell) => cell.notes)
        .map((note) => [note.id, { x: note.x, y: note.y }])
      settle(file, data, {
        w: layout.w,
        h: layout.h,
        notes: Object.fromEntries(places.sort()),
      })
    })
  }

  for (const { file, data } of cases<TimelineCase>('timeline')) {
    it(`timeline: ${data.name}`, () => {
      const { id, ...rest } = data.timeline
      const timeline: TimelineElement = {
        id,
        type: 'timeline',
        z: 1,
        version: 1,
        data: { ...rest, w: 0, h: 0, color: 'blue' },
      }
      const notes: NoteElement[] = data.notes.map((note) => ({
        id: note.id,
        type: 'note',
        z: 2,
        version: 1,
        data: {
          x: 0,
          y: 0,
          w: note.w,
          h: note.h,
          color: 'yellow',
          text: '',
          dated: { timeline: id, date: note.date },
        },
      }))
      const layout = timelineLayout(timeline, notes)
      settle(file, data, {
        w: layout.w,
        h: layout.h,
        notes: Object.fromEntries(
          layout.notes
            .map((note) => [note.id, { x: note.x, y: note.y }] as const)
            .sort(([a], [b]) => (a < b ? -1 : 1)),
        ),
      })
    })
  }

  for (const { data } of cases<NoteCase>('note')) {
    it(`note: ${data.name} is high enough as the server sizes it`, () => {
      const note: NoteElement = {
        id: 'note',
        type: 'note',
        z: 1,
        version: 1,
        data: {
          x: 0,
          y: 0,
          w: data.w,
          h: data.expected.h,
          color: 'yellow',
          text: data.text,
        },
      }
      // The app would not make a note the server sized any taller.
      expect(grownToFitText(note).data.h).toBe(data.expected.h)
    })
  }
})
