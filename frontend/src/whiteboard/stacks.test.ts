import { describe, expect, it } from 'vitest'

import { note, shape } from '@/test/elements'

import { canGroup, groupOf, pickFor } from './groups'
import { withLock, type BoardElement, type NoteElement } from './model'
import {
  canSpread,
  canStack,
  settleStacks,
  spreadSelection,
  stackPlaces,
  stackSelection,
  takeTopNote,
} from './stacks'
import { BoardStore } from './store'

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

const at = (id: string, x: number, y: number, z = 1) => ({
  ...note(id, { x, y }),
  z,
})

function data(store: BoardStore, id: string) {
  return (store.get(id) as NoteElement).data
}

describe('stacking from the menu', () => {
  it('piles the selected notes on the lowest one, as one step', () => {
    const store = storeWith(
      at('a', 0, 0, 1),
      at('b', 300, 0, 2),
      at('c', 600, 0, 3),
    )
    store.select(['c', 'a', 'b'])

    expect(canStack(store)).toBe(true)
    stackSelection(store)

    for (const id of ['a', 'b', 'c']) {
      expect(data(store, id)).toMatchObject({ x: 0, y: 0, stacked: true })
    }
    const group = groupOf(store.get('a'))
    expect(groupOf(store.get('b'))).toBe(group)
    expect(store.selection).toHaveLength(3)
    const places = stackPlaces(store.all())
    expect(places.get('c')).toMatchObject({ depth: 0, count: 3 })
    expect(places.get('a')).toMatchObject({ depth: 2, count: 3 })

    store.undo()
    expect(data(store, 'b')).toMatchObject({ x: 300 })
    expect(data(store, 'b').stacked).toBeUndefined()
  })

  it('applies to unlocked notes only, and not to one stack', () => {
    const store = storeWith(
      at('a', 0, 0),
      shape('s'),
      withLock(at('l', 0, 0), true),
    )
    store.select(['a', 's'])
    expect(canStack(store)).toBe(false)
    store.select(['a', 'l'])
    expect(canStack(store)).toBe(false)

    const other = storeWith(at('a', 0, 0, 1), at('b', 300, 0, 2))
    other.select(['a', 'b'])
    stackSelection(other)
    expect(canStack(other)).toBe(false)
    expect(canGroup(other)).toBe(false)
  })
})

describe('dropping notes on a note', () => {
  it('piles them on it and a stack moves as one', () => {
    const store = storeWith(at('a', 0, 0, 1), at('b', 300, 0, 2))
    store.begin()
    store.set({
      ...store.get('b')!,
      data: { ...data(store, 'b'), x: 20, y: 20 },
    } as NoteElement)
    settleStacks(store, ['b'], { x: 50, y: 50 })
    store.commit()

    expect(data(store, 'b')).toMatchObject({ x: 0, y: 0, stacked: true })
    expect(groupOf(store.get('a'))).toBe(groupOf(store.get('b')))
    expect(pickFor(store, 'b', false).sort()).toEqual(['a', 'b'])

    store.undo()
    expect(data(store, 'b')).toMatchObject({ x: 300, y: 0 })
    expect(data(store, 'b').stacked).toBeUndefined()
  })

  it('puts dropped notes on top of an existing stack', () => {
    const store = storeWith(
      at('a', 0, 0, 1),
      at('b', 300, 0, 2),
      at('c', 600, 0, 3),
    )
    store.select(['a', 'b'])
    stackSelection(store)
    store.begin()
    settleStacks(store, ['c'], { x: 10, y: 10 })
    store.commit()

    expect(stackPlaces(store.all()).get('c')).toMatchObject({
      depth: 0,
      count: 3,
    })
  })

  it('takes a note pulled away off its stack, and a stack of one is a note', () => {
    const store = storeWith(at('a', 0, 0, 1), at('b', 300, 0, 2))
    store.select(['a', 'b'])
    stackSelection(store)
    store.begin()
    store.set({
      ...store.get('b')!,
      data: { ...data(store, 'b'), x: 500 },
    } as NoteElement)
    settleStacks(store, ['b'], { x: 550, y: 50 })
    store.commit()

    expect(data(store, 'b').stacked).toBeUndefined()
    expect(data(store, 'a').stacked).toBeUndefined()
    expect(groupOf(store.get('a'))).toBeUndefined()
  })

  it('leaves a whole stack a stack when it moves', () => {
    const store = storeWith(at('a', 0, 0, 1), at('b', 300, 0, 2))
    store.select(['a', 'b'])
    stackSelection(store)
    store.begin()
    settleStacks(store, ['a', 'b'], { x: 900, y: 900 })
    store.commit()

    expect(stackPlaces(store.all()).size).toBe(2)
  })
})

describe('taking a stack apart', () => {
  function stacked() {
    const store = storeWith(
      at('a', 0, 0, 1),
      at('b', 300, 0, 2),
      at('c', 600, 0, 3),
      at('d', 900, 0, 4),
    )
    store.select(['a', 'b', 'c', 'd'])
    stackSelection(store)
    return store
  }

  it('spreads into a grid from the top note on', () => {
    const store = stacked()
    expect(canSpread(store)).toBe(true)
    spreadSelection(store, 'grid')

    expect(data(store, 'd')).toMatchObject({ x: 0, y: 0 })
    expect(data(store, 'c')).toMatchObject({ x: 116, y: 0 })
    expect(data(store, 'b')).toMatchObject({ x: 0, y: 116 })
    expect(stackPlaces(store.all()).size).toBe(0)
    expect(groupOf(store.get('a'))).toBeUndefined()
  })

  it('spreads into a row', () => {
    const store = stacked()
    spreadSelection(store, 'row')
    expect(data(store, 'a')).toMatchObject({ x: 348, y: 0 })
  })

  it('takes the top note off beside the stack', () => {
    const store = stacked()
    takeTopNote(store)

    expect(data(store, 'd')).toMatchObject({ x: 116, y: 0 })
    expect(data(store, 'd').stacked).toBeUndefined()
    expect(store.selection).toEqual(['d'])
    expect(stackPlaces(store.all()).get('c')).toMatchObject({
      depth: 0,
      count: 3,
    })
  })
})
