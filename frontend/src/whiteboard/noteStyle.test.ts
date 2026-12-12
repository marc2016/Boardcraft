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
