import { describe, expect, it } from 'vitest'

import { line, note, pen, shape, todo, topic } from '@/test/elements'

import {
  alignSelection,
  colorSelection,
  deleteSelection,
  duplicateSelection,
  lockSelection,
  nudgeSelection,
  selectAll,
  selectionLocked,
  toggleLockSelection,
} from './actions'
import { moved } from './geometry'
import { isLocked, onlyTheLock, withLock, type BoardElement } from './model'
import { relayoutMap } from './mindmapActions'
import { BoardStore } from './store'

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

const locked = <T extends BoardElement>(element: T) => withLock(element, true)

describe('the lock of an element', () => {
  it('is a field that only a locked element has', () => {
    const plain = note('n')
    const fixed = withLock(plain, true)

    expect(isLocked(fixed)).toBe(true)
    expect(fixed.data.locked).toBe(true)
    expect(withLock(fixed, true)).toBe(fixed)
    expect('locked' in withLock(fixed, false).data).toBe(false)
    expect(onlyTheLock(fixed, plain)).toBe(true)
    expect(onlyTheLock(fixed, moved(plain, 10, 0))).toBe(false)
  })
})

describe('the store keeps a locked element as it is', () => {
  it('refuses to change or remove it, but lets it be unlocked', () => {
    const store = storeWith(locked(note('n', { text: 'Agenda' })))

    store.run(() => store.set(moved(store.get('n')!, 50, 0)))
    store.run(() => store.remove('n'))
    expect(store.get('n')?.data).toMatchObject({ x: 0, text: 'Agenda' })

    store.run(() => store.set(withLock(store.get('n')!, false)))
    expect(isLocked(store.get('n')!)).toBe(false)
  })

  it('records no step for a change it refused', () => {
    const store = storeWith(note('n'))
    store.select(['n'])
    lockSelection(store, true)

    colorSelection(store, 'blue')
    nudgeSelection(store, 10, 0)
    deleteSelection(store)
    store.undo()

    // Undo takes back the lock, the last step: the refused ones left none.
    expect(store.get('n')?.data).toMatchObject({ x: 0, color: 'yellow' })
    expect(isLocked(store.get('n')!)).toBe(false)
  })

  it('is not deleted by undoing the step that placed it after somebody locked it', () => {
    const store = storeWith(note('n'))
    const now = store.get('n')!
    store.applyRemote(
      { ...withLock(now, true), version: now.version + 5 },
      false,
    )

    store.undo()

    expect(store.get('n')).toBeDefined()
  })

  it('lets the layout of its map place a locked topic', () => {
    const store = storeWith(
      topic('c', { text: 'Centre' }),
      locked(topic('t', { parent: 'c', text: 'Child', x: 900, y: 900 })),
    )

    store.run(() => relayoutMap(store, 'c'))

    expect(store.get('t')?.data).not.toMatchObject({ x: 900, y: 900 })
    expect(store.get('t')?.data).toMatchObject({ text: 'Child' })
  })

  it('opens no text and no settings of a locked element for typing', () => {
    const store = storeWith(locked(note('n')), locked(todo('l')))

    store.startEditing('n')
    expect(store.editing).toBeNull()
    store.startEditingTodo('l')
    expect(store.editing).toBeNull()
  })

  it('lets the entries of a locked list be ticked, but not written', () => {
    const list = todo('l', ['Book room'])
    const store = storeWith(locked(list))

    store.changeTodo('l', { op: 'text', entry: 'e1', text: 'Changed' })
    store.changeTodo('l', { op: 'done', entry: 'e1', done: true })

    const after = store.get('l')
    expect(after?.type === 'todo' && after.data.entries[0]).toMatchObject({
      text: 'Book room',
      done: true,
    })
  })
})

describe('undo and redo with locks', () => {
  it('leave an element that somebody locked since as it is', () => {
    const store = storeWith(shape('s'))
    store.run(() => store.set(moved(store.get('s')!, 100, 0)))
    const now = store.get('s')!
    store.applyRemote(
      { ...withLock(now, true), version: now.version + 5 },
      false,
    )

    store.undo()

    expect(store.get('s')?.data).toMatchObject({ x: 100 })
    expect(isLocked(store.get('s')!)).toBe(true)
    expect(store.canRedo).toBe(false)
  })

  it('take back a lock and put it on again', () => {
    const store = storeWith(shape('s'))
    store.select(['s'])

    lockSelection(store, true)
    store.undo()
    expect(isLocked(store.get('s')!)).toBe(false)
    store.redo()
    expect(isLocked(store.get('s')!)).toBe(true)
  })
})

describe('locking the selection', () => {
  it('locks the rest of a mixed selection and unlocks a locked one', () => {
    const store = storeWith(locked(shape('s')), note('n', { x: 300 }))
    store.select(['s', 'n'])
    expect(selectionLocked(store)).toBe(false)

    toggleLockSelection(store)
    expect(isLocked(store.get('n')!)).toBe(true)
    expect(selectionLocked(store)).toBe(true)

    toggleLockSelection(store)
    expect(isLocked(store.get('s')!)).toBe(false)
    expect(isLocked(store.get('n')!)).toBe(false)
  })

  it('locks the ink of a note with it', () => {
    const store = storeWith(
      note('n', { x: 0, y: 0, w: 100, h: 100 }),
      pen('ink', { points: [10, 10, 50, 50], note: 'n' }),
    )
    store.select(['n'])

    lockSelection(store, true)

    expect(isLocked(store.get('ink')!)).toBe(true)
  })

  it('does nothing for a viewer', () => {
    const store = storeWith(shape('s'))
    store.select(['s'])
    store.setRole('viewer')

    lockSelection(store, true)

    expect(isLocked(store.get('s')!)).toBe(false)
  })
})

describe('actions on a selection with locked elements', () => {
  it('change only the unlocked elements', () => {
    const store = storeWith(
      locked(note('a', { color: 'yellow' })),
      note('b', { color: 'yellow', x: 300 }),
    )
    store.select(['a', 'b'])

    colorSelection(store, 'blue')
    deleteSelection(store)

    expect(store.get('a')?.data).toMatchObject({ color: 'yellow' })
    expect(store.get('b')).toBeUndefined()
  })

  it('align the unlocked elements among themselves', () => {
    const store = storeWith(
      locked(note('a', { x: -500 })),
      note('b', { x: 0 }),
      note('c', { x: 200 }),
    )
    store.select(['a', 'b', 'c'])

    alignSelection(store, 'left')

    expect(store.get('a')?.data).toMatchObject({ x: -500 })
    expect(store.get('c')?.data).toMatchObject({ x: 0 })
  })

  it('leave a line that is locked attached to a deleted element, with a free end', () => {
    const store = storeWith(
      shape('s'),
      locked(
        line('l', {
          from: { x: 100, y: 50, element: 's', side: 'right' },
          to: { x: 300, y: 50 },
        }),
      ),
    )
    store.select(['s'])

    deleteSelection(store)

    const after = store.get('l')
    expect(after?.type === 'line' && after.data.from.element).toBeUndefined()
  })

  it('make unlocked copies', () => {
    const store = storeWith(locked(note('n', { text: 'Fixed' })))
    store.select(['n'])

    duplicateSelection(store)

    const copy = store.get(store.selection[0])!
    expect(copy.id).not.toBe('n')
    expect(copy.data).toMatchObject({ text: 'Fixed' })
    expect(isLocked(copy)).toBe(false)
  })

  it('leave locked elements out of "Select all"', () => {
    const store = storeWith(locked(shape('s')), note('a'), note('b'))

    selectAll(store)

    expect(store.selection).toEqual(['a', 'b'])
  })
})
