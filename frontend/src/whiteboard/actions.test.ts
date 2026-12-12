import { describe, expect, it } from 'vitest'

import { note } from '@/test/elements'

import { panIntoView } from './actions'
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
