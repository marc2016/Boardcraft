import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  BEFORE_ANY_CHOICE,
  LINE_ROUTE_KEY,
  LINE_STYLE_KEY,
  readLineStyle,
  storeLineStyle,
} from './lineStyle'
import { BoardStore } from './store'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('the style of new lines', () => {
  it('is a solid, medium, straight arrow before anything was chosen', () => {
    expect(readLineStyle()).toEqual({
      start: 'none',
      end: 'arrow',
      dash: 'solid',
      width: 'medium',
      route: 'straight',
    })
  })

  it('is remembered on the device', () => {
    const style = {
      start: 'circle',
      end: 'crowfoot',
      dash: 'dotted',
      width: 'thick',
      route: 'curved',
    } as const
    storeLineStyle(style)
    expect(JSON.parse(localStorage.getItem(LINE_STYLE_KEY)!)).toEqual(style)
    expect(readLineStyle()).toEqual(style)
  })

  it('keeps the form chosen before lines had a style', () => {
    localStorage.setItem(LINE_ROUTE_KEY, 'elbow')
    expect(readLineStyle()).toEqual({ ...BEFORE_ANY_CHOICE, route: 'elbow' })
  })

  it('ignores what it does not know, field by field', () => {
    localStorage.setItem(
      LINE_STYLE_KEY,
      JSON.stringify({
        start: 'star',
        end: 'none',
        dash: 'wavy',
        route: 'elbow',
      }),
    )
    expect(readLineStyle()).toEqual({
      ...BEFORE_ANY_CHOICE,
      end: 'none',
      route: 'elbow',
    })
    localStorage.setItem(LINE_STYLE_KEY, '{broken')
    expect(readLineStyle()).toEqual(BEFORE_ANY_CHOICE)
  })

  it('looks as always, and still holds for the page, without storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    expect(readLineStyle()).toEqual(BEFORE_ANY_CHOICE)
    const store = new BoardStore()
    store.setLineStyle({ route: 'elbow' })
    expect(store.lineStyle.route).toBe('elbow')
  })

  it('is what a new store starts with', () => {
    storeLineStyle({ ...BEFORE_ANY_CHOICE, dash: 'dashed' })
    expect(new BoardStore().lineStyle.dash).toBe('dashed')
  })
})
