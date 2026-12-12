import { afterEach, describe, expect, it } from 'vitest'

import { NOTE_STYLE_KEY, readNoteStyle, storeNoteStyle } from './noteStyle'
import { BoardStore } from './store'

afterEach(() => {
  localStorage.clear()
})

describe('the colour of the next sticky note', () => {
  it('is yellow before anything was chosen', () => {
    expect(readNoteStyle()).toEqual({ color: 'yellow' })
  })

  it('is remembered on the device', () => {
    storeNoteStyle({ color: 'pink' })
    expect(readNoteStyle()).toEqual({ color: 'pink' })
  })

  it('ignores what it does not know', () => {
    localStorage.setItem(NOTE_STYLE_KEY, JSON.stringify({ color: 'gold' }))
    expect(readNoteStyle()).toEqual({ color: 'yellow' })
    localStorage.setItem(NOTE_STYLE_KEY, '{not json')
    expect(readNoteStyle()).toEqual({ color: 'yellow' })
    localStorage.setItem(NOTE_STYLE_KEY, JSON.stringify({ color: 'toString' }))
    expect(readNoteStyle()).toEqual({ color: 'yellow' })
  })

  it('is set in the store, written to the device and read by the next board', () => {
    const store = new BoardStore()
    store.setNoteColor('blue')
    expect(JSON.parse(localStorage.getItem(NOTE_STYLE_KEY)!)).toEqual({
      color: 'blue',
    })
    expect(new BoardStore().noteColor).toBe('blue')
  })
})

describe('the size of the next sticky note', () => {
  it('follows the instance until a note is resized, then the device remembers it', () => {
    const store = new BoardStore()
    expect(store.newNoteSize()).toEqual({ w: 144, h: 144 })
    store.setInstanceNoteSize(120)
    expect(store.newNoteSize()).toEqual({ w: 120, h: 120 })

    store.rememberNoteSize({ w: 192, h: 120.4 })
    expect(store.newNoteSize()).toEqual({ w: 192, h: 120 })
    const next = new BoardStore()
    next.setInstanceNoteSize(96)
    expect(next.newNoteSize()).toEqual({ w: 192, h: 120 })

    next.forgetNoteSize()
    expect(next.newNoteSize()).toEqual({ w: 96, h: 96 })
    expect(readNoteStyle().size).toBeUndefined()
  })

  it('keeps the colour and the size apart', () => {
    const store = new BoardStore()
    store.rememberNoteSize({ w: 168, h: 168 })
    store.setNoteColor('green')
    expect(readNoteStyle()).toEqual({
      color: 'green',
      size: { w: 168, h: 168 },
    })
  })

  it('ignores a size that is broken', () => {
    for (const size of [
      { w: 0, h: 100 },
      { w: 'big', h: 100 },
      { w: 100 },
      3,
    ]) {
      localStorage.setItem(
        NOTE_STYLE_KEY,
        JSON.stringify({ color: 'pink', size }),
      )
      expect(readNoteStyle()).toEqual({ color: 'pink' })
    }
  })
})
