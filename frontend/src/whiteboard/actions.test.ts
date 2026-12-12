import { describe, expect, it } from 'vitest'

import { line, note } from '@/test/elements'

import {
  canConnect,
  connectSelection,
  connectedCopyTowards,
  panIntoView,
  typeLineLabel,
} from './actions'
import { readLineStyle } from './lineStyle'
import { LINE_LABEL_MAX, type BoardElement, type LineElement } from './model'
import { BoardStore } from './store'

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

describe('panIntoView', () => {
  it('moves the view up until an element low down lies above the bottom', () => {
    const store = storeWith(note('n', { x: 10, y: 500, w: 100, h: 100 }))

    panIntoView(store, 'n', 64, 400)

    expect(store.view).toMatchObject({ x: 0, y: -200 })
  })

  it('moves the view down for an element above the top', () => {
    const store = storeWith(note('n', { x: 10, y: 0, w: 100, h: 100 }))

    panIntoView(store, 'n', 64, 400)

    expect(store.view).toMatchObject({ x: 0, y: 64 })
  })

  it('leaves the view for an element in the free part', () => {
    const store = storeWith(note('n', { x: 10, y: 100, w: 100, h: 100 }))

    panIntoView(store, 'n', 64, 400)

    expect(store.view).toMatchObject({ x: 0, y: 0 })
  })

  it('shows the lower end of an element taller than the free part', () => {
    const store = storeWith(note('n', { x: 10, y: 100, w: 100, h: 500 }))

    panIntoView(store, 'n', 64, 400)

    expect(store.view.y).toBe(-200)
  })
})

describe('typing the label of a line', () => {
  function editing() {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() => store.set(line('l')))
    store.startEditing('l')
    return store
  }

  it('keeps line breaks, and no more than the server takes', () => {
    const store = editing()
    typeLineLabel(store, 'yes\r\nno')
    expect(store.get('l')?.data).toMatchObject({ label: 'yes\nno' })
    typeLineLabel(store, 'a'.repeat(LINE_LABEL_MAX + 5))
    expect((store.get('l') as LineElement).data.label).toHaveLength(
      LINE_LABEL_MAX,
    )
  })

  it('removes the label when it is emptied', () => {
    const store = editing()
    typeLineLabel(store, 'yes')
    typeLineLabel(store, '')
    expect(store.get('l')?.data).not.toHaveProperty('label')
  })

  it('does not carry a label to the next line', () => {
    const store = editing()
    typeLineLabel(store, 'yes')
    store.stopEditing()
    expect(readLineStyle()).not.toHaveProperty('label')
  })
})

describe('connecting the selection with arrows', () => {
  const left = note('a', { x: 0, y: 0, w: 100, h: 100 })
  const right = note('b', { x: 300, y: 0, w: 100, h: 100 })
  const below = note('c', { x: 300, y: 300, w: 100, h: 100 })

  function lines(store: BoardStore) {
    return store.all().filter((e): e is LineElement => e.type === 'line')
  }

  it('draws an arrow between facing sides, in the order of selecting, as one step', () => {
    const store = storeWith(left, right)
    store.select(['b', 'a'])
    expect(canConnect(store)).toBe(true)
    connectSelection(store)
    const [arrow] = lines(store)
    expect(arrow.data.from).toMatchObject({ element: 'b', side: 'left' })
    expect(arrow.data.to).toMatchObject({
      element: 'a',
      side: 'right',
      x: 100,
      y: 50,
    })
    expect(store.selection).toEqual([arrow.id])
    store.undo()
    expect(lines(store)).toHaveLength(0)
  })

  it('makes a chain of three', () => {
    const store = storeWith(left, right, below)
    store.select(['a', 'b', 'c'])
    connectSelection(store)
    expect(
      lines(store).map((l) => [
        l.data.from.element,
        l.data.from.side,
        l.data.to.element,
        l.data.to.side,
      ]),
    ).toEqual([
      ['a', 'right', 'b', 'left'],
      ['b', 'bottom', 'c', 'top'],
    ])
  })

  it('needs two elements arrows dock to, and an editor', () => {
    const store = storeWith(left, right, line('l'))
    store.select(['a', 'l'])
    expect(canConnect(store)).toBe(false)
    store.select(['a', 'b'])
    store.setRole('viewer')
    expect(canConnect(store)).toBe(false)
  })
})

describe('a connected copy with the keyboard', () => {
  it('places an empty copy on the chosen side', () => {
    const store = storeWith(
      note('a', { x: 0, y: 0, w: 100, h: 100, text: 'Hi' }),
    )
    store.select(['a'])
    expect(connectedCopyTowards(store, 'right')).toBe(true)
    const copy = store.selected()[0]
    expect(copy.type).toBe('note')
    expect(copy.id).not.toBe('a')
    expect((copy.data as { x: number }).x).toBeGreaterThan(100)
  })

  it('does nothing without exactly one element', () => {
    const store = storeWith(note('a'), note('b'))
    store.select(['a', 'b'])
    expect(connectedCopyTowards(store, 'right')).toBe(false)
  })
})
