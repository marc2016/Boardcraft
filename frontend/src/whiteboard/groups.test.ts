import { describe, expect, it } from 'vitest'

import { note, shape, topic } from '@/test/elements'

import { duplicateSelection } from './actions'
import {
  canGroup,
  canUngroup,
  collapsedTo,
  groupOf,
  groupSelection,
  openGroup,
  pickFor,
  ungroupSelection,
  withGroups,
} from './groups'
import { withLock, type BoardElement } from './model'
import { BoardStore } from './store'

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

const grouped = <T extends BoardElement>(element: T, group = 'g') =>
  ({ ...element, data: { ...element.data, group } }) as T

describe('grouping', () => {
  it('gives the selected elements one new group, as one step', () => {
    const store = storeWith(note('a'), note('b'), note('c'))
    store.select(['a', 'b'])

    expect(canGroup(store)).toBe(true)
    groupSelection(store)

    const group = groupOf(store.get('a'))
    expect(group).toBeDefined()
    expect(groupOf(store.get('b'))).toBe(group)
    expect(groupOf(store.get('c'))).toBeUndefined()
    store.undo()
    expect(groupOf(store.get('a'))).toBeUndefined()
    expect(groupOf(store.get('b'))).toBeUndefined()
  })

  it('joins groups into one flat group', () => {
    const store = storeWith(
      grouped(note('a'), 'g1'),
      grouped(note('b'), 'g1'),
      grouped(note('c'), 'g2'),
      grouped(note('d'), 'g2'),
    )
    store.select(['a', 'b', 'c', 'd'])

    groupSelection(store)

    const group = groupOf(store.get('a'))
    expect(group).not.toBe('g1')
    expect(['b', 'c', 'd'].map((id) => groupOf(store.get(id)))).toEqual([
      group,
      group,
      group,
    ])
  })

  it('is not offered for one element or for a group as it is', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')), note('c'))
    store.select(['a'])
    expect(canGroup(store)).toBe(false)
    store.select(['a', 'b'])
    expect(canGroup(store)).toBe(false)
    expect(canUngroup(store)).toBe(true)
    store.select(['c'])
    expect(canUngroup(store)).toBe(false)
  })

  it('leaves topics and locked elements out', () => {
    const store = storeWith(
      note('a'),
      note('b'),
      topic('t'),
      withLock(shape('s'), true),
    )
    store.select(['a', 'b', 't', 's'])

    groupSelection(store)

    expect(groupOf(store.get('a'))).toBeDefined()
    expect(groupOf(store.get('t'))).toBeUndefined()
    expect(groupOf(store.get('s'))).toBeUndefined()
  })

  it('is not offered to viewers', () => {
    const store = storeWith(note('a'), note('b'))
    store.select(['a', 'b'])
    store.setRole('viewer')
    expect(canGroup(store)).toBe(false)
  })

  it('ungroups the selection and keeps it selected', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')))
    store.select(['a', 'b'])

    ungroupSelection(store)

    expect(groupOf(store.get('a'))).toBeUndefined()
    expect(groupOf(store.get('b'))).toBeUndefined()
    expect(store.selection).toEqual(['a', 'b'])
  })
})

describe('picking a group', () => {
  it('selects the whole group for a press on a member', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')), note('c'))

    expect(pickFor(store, 'a', false)).toEqual(['a', 'b'])
    expect(pickFor(store, 'c', false)).toEqual(['c'])
    expect(withGroups(store, ['b', 'c'])).toEqual(['b', 'c', 'a'])
  })

  it('opens the group at a member on a second press, and picks single members in it', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')), note('c'))
    store.select(['a', 'b'])
    expect(openGroup(store)).toBeNull()

    expect(collapsedTo(store, 'a')).toEqual(['a'])
    store.select(['a'])
    expect(openGroup(store)).toBe('g')
    expect(pickFor(store, 'b', false)).toEqual(['b'])
    expect(pickFor(store, 'b', true)).toEqual(['a', 'b'])
  })

  it('keeps the group for a press on a member of a larger selection', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')), note('c'))
    store.select(['a', 'b', 'c'])

    expect(collapsedTo(store, 'a')).toEqual(['a', 'b'])
    expect(collapsedTo(store, 'c')).toEqual(['c'])
  })

  it('adds and takes away the whole group with Shift', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')), note('c'))
    store.select(['c'])

    expect(pickFor(store, 'a', true)).toEqual(['c', 'a', 'b'])
    store.select(['c', 'a', 'b'])
    expect(pickFor(store, 'b', true)).toEqual(['c'])
  })
})

describe('copies of a group', () => {
  it('form a group of their own', () => {
    const store = storeWith(grouped(note('a')), grouped(note('b')), note('c'))
    store.select(['a', 'b', 'c'])

    duplicateSelection(store)

    const copies = store.selected()
    const groups = copies.map(groupOf)
    expect(copies).toHaveLength(3)
    expect(groups.filter((group) => group !== undefined)).toHaveLength(2)
    const copied = groups.find((group) => group !== undefined)
    expect(copied).not.toBe('g')
    expect(groups.filter((group) => group === copied)).toHaveLength(2)
  })
})
