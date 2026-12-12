import { afterEach, describe, expect, it, vi } from 'vitest'

import { PEN_STYLE_KEY, readPenStyle, storePenStyle } from './penStyle'
import { BoardStore } from './store'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('the colour and width of the pen', () => {
  it('are black and medium before anything was chosen', () => {
    expect(readPenStyle()).toEqual({ color: 'ink', width: 'medium' })
  })

  it('are remembered on the device', () => {
    storePenStyle({ color: 'blue', width: 'fine' })
    expect(readPenStyle()).toEqual({ color: 'blue', width: 'fine' })
  })

  it('ignore what they do not know, each on its own', () => {
    localStorage.setItem(
      PEN_STYLE_KEY,
      JSON.stringify({ color: 'gold', width: 'bold' }),
    )
    expect(readPenStyle()).toEqual({ color: 'ink', width: 'bold' })
    localStorage.setItem(PEN_STYLE_KEY, '{not json')
    expect(readPenStyle()).toEqual({ color: 'ink', width: 'medium' })
    localStorage.setItem(PEN_STYLE_KEY, JSON.stringify({ width: 'toString' }))
    expect(readPenStyle()).toEqual({ color: 'ink', width: 'medium' })
  })

  it('are set in the store and written to the device', () => {
    const store = new BoardStore()
    store.setPenStyle({ color: 'red' })
    store.setPenStyle({ width: 'highlighter' })
    expect(store.penStyle).toEqual({ color: 'red', width: 'highlighter' })
    expect(JSON.parse(localStorage.getItem(PEN_STYLE_KEY)!)).toEqual({
      color: 'red',
      width: 'highlighter',
    })
    expect(new BoardStore().penStyle).toEqual({
      color: 'red',
      width: 'highlighter',
    })
  })

  it('still hold for the page without storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    const store = new BoardStore()
    expect(store.penStyle).toEqual({ color: 'ink', width: 'medium' })
    store.setPenStyle({ color: 'green' })
    expect(store.penStyle.color).toBe('green')
  })
})
