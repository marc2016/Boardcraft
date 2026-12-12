import { describe, expect, it } from 'vitest'

import { line, note } from '@/test/elements'

import { panIntoView, typeLineLabel } from './actions'
import { readLineStyle } from './lineStyle'
import { LINE_LABEL_MAX, type LineElement } from './model'
import { BoardStore } from './store'

function storeWith(...elements: ReturnType<typeof note>[]) {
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
