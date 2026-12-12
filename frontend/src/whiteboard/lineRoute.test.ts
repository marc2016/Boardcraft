import { afterEach, describe, expect, it, vi } from 'vitest'

import { LINE_ROUTE_KEY, readLineRoute, storeLineRoute } from './lineRoute'
import { BoardStore } from './store'

afterEach(() => {
  localStorage.clear()
  vi.restoreAllMocks()
})

describe('the form of new lines', () => {
  it('is straight before anything was chosen', () => {
    expect(readLineRoute()).toBe('straight')
  })

  it('is remembered on the device', () => {
    storeLineRoute('elbow')
    expect(localStorage.getItem(LINE_ROUTE_KEY)).toBe('elbow')
    expect(readLineRoute()).toBe('elbow')
  })

  it('ignores what it does not know', () => {
    localStorage.setItem(LINE_ROUTE_KEY, 'curved')
    expect(readLineRoute()).toBe('straight')
  })

  it('is straight, and still holds for the page, without storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    expect(readLineRoute()).toBe('straight')
    const store = new BoardStore()
    store.setLineRoute('elbow')
    expect(store.lineRoute).toBe('elbow')
  })

  it('is what a new store starts with', () => {
    storeLineRoute('elbow')
    expect(new BoardStore().lineRoute).toBe('elbow')
  })
})
