import { describe, expect, it } from 'vitest'

import { todo } from '@/test/elements'

import type { TodoEntry } from './model'
import {
  applyTodoOp,
  inverseOf,
  progressOf,
  progressText,
  todoFocusAt,
  todoLayout,
  type TodoOp,
} from './todo'

const entries = todo('t', ['Book room', '[x] Send invite', 'Order food']).data
  .entries

function texts(list: readonly TodoEntry[]): string[] {
  return list.map((entry) => (entry.done ? `[x] ${entry.text}` : entry.text))
}

describe('a change of one entry', () => {
  it('ticks, writes, adds, removes and moves', () => {
    expect(
      texts(applyTodoOp(entries, { op: 'done', entry: 'e1', done: true })),
    ).toEqual(['[x] Book room', '[x] Send invite', 'Order food'])
    expect(
      texts(applyTodoOp(entries, { op: 'text', entry: 'e3', text: 'Pizza' })),
    ).toEqual(['Book room', '[x] Send invite', 'Pizza'])
    expect(
      texts(
        applyTodoOp(entries, {
          op: 'add',
          entry: { id: 'n', text: 'New', done: false },
          after: 'e1',
        }),
      ),
    ).toEqual(['Book room', 'New', '[x] Send invite', 'Order food'])
    expect(
      texts(
        applyTodoOp(entries, {
          op: 'add',
          entry: { id: 'n', text: 'First', done: false },
          after: null,
        }),
      ),
    ).toEqual(['First', 'Book room', '[x] Send invite', 'Order food'])
    expect(texts(applyTodoOp(entries, { op: 'remove', entry: 'e2' }))).toEqual([
      'Book room',
      'Order food',
    ])
    expect(
      texts(applyTodoOp(entries, { op: 'move', entry: 'e3', after: null })),
    ).toEqual(['Order food', 'Book room', '[x] Send invite'])
    expect(
      texts(applyTodoOp(entries, { op: 'move', entry: 'e1', after: 'e3' })),
    ).toEqual(['[x] Send invite', 'Order food', 'Book room'])
  })

  it('changes nothing for an entry that is gone or a change that is no change', () => {
    const none: TodoOp[] = [
      { op: 'done', entry: 'gone', done: true },
      { op: 'text', entry: 'gone', text: 'x' },
      { op: 'remove', entry: 'gone' },
      { op: 'move', entry: 'gone', after: null },
      { op: 'done', entry: 'e2', done: true },
      { op: 'move', entry: 'e1', after: null },
      {
        op: 'add',
        entry: { id: 'e1', text: 'Again', done: false },
        after: null,
      },
    ]
    for (const op of none) {
      expect(applyTodoOp(entries, op)).toBe(entries)
      expect(inverseOf(entries, op)).toBeNull()
    }
  })

  it('is taken back by its inverse', () => {
    const ops: TodoOp[] = [
      { op: 'done', entry: 'e1', done: true },
      { op: 'text', entry: 'e3', text: 'Pizza' },
      { op: 'add', entry: { id: 'n', text: 'New', done: false }, after: 'e2' },
      { op: 'remove', entry: 'e2' },
      { op: 'remove', entry: 'e1' },
      { op: 'move', entry: 'e3', after: null },
      { op: 'move', entry: 'e1', after: 'e3' },
    ]
    for (const op of ops) {
      const inverse = inverseOf(entries, op)!
      expect(applyTodoOp(applyTodoOp(entries, op), inverse)).toEqual(entries)
    }
  })
})

describe('progress', () => {
  it('counts done entries of those that are not empty', () => {
    const list = todo('t', ['a', '[x] b', '', '[x] c', 'd']).data
    expect(progressText(progressOf(list))).toBe('2 of 4')
    expect(progressText(progressOf({ ...list, hideDone: true }))).toBe(
      '2 of 4 · 2 hidden',
    )
    expect(progressText(progressOf(todo('t', ['']).data))).toBe('')
  })
})

describe('the layout of a list', () => {
  it('grows with its entries and when it gets narrower', () => {
    const two = todoLayout(todo('t', ['Book room', 'Send invite']).data).h
    const three = todoLayout(
      todo('t', ['Book room', 'Send invite', 'Order food']).data,
    ).h
    expect(three).toBeGreaterThan(two)
    const long = 'A rather long entry that needs more than one line'
    const wide = todoLayout(todo('t', [long], { w: 600 }).data).h
    const narrow = todoLayout(todo('t', [long], { w: 160 }).data).h
    expect(narrow).toBeGreaterThan(wide)
  })

  it('leaves out done entries while they are hidden', () => {
    const list = todo('t', ['a', '[x] b', 'c'], { hideDone: true }).data
    expect(todoLayout(list).rows.map((row) => row.entry.id)).toEqual([
      'e1',
      'e3',
    ])
  })

  it('knows where typing starts at a point', () => {
    const list = todo('t', ['a', 'b'])
    const layout = todoLayout(list.data)
    expect(todoFocusAt(list, { x: 50, y: layout.rows[1].row.y + 2 })).toBe('e2')
    expect(todoFocusAt(list, { x: 50, y: 2 })).toBe('title')
  })
})
