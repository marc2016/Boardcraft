import { describe, expect, it } from 'vitest'

import { freePlace } from './assistantPlace'

const visible = { x: 0, y: 0, w: 1200, h: 800 }
const size = { w: 420, h: 200 }

describe('a free place for an answer', () => {
  it('is in what the person sees when there is room', () => {
    expect(freePlace([], visible, size)).toEqual({ x: 48, y: 48 })
    // Past a note in the top left corner.
    const place = freePlace([{ x: 0, y: 0, w: 300, h: 300 }], visible, size)
    expect(place.x).toBeGreaterThanOrEqual(300)
    expect(place.x + size.w).toBeLessThanOrEqual(1200)
  })

  it('is to the right of everything when the view is full', () => {
    const full = { x: -100, y: -100, w: 1500, h: 1100 }
    expect(freePlace([full], visible, size)).toEqual({ x: 1448, y: 48 })
    // And past what lies there already.
    const beside = { x: 1400, y: 0, w: 500, h: 300 }
    expect(freePlace([full, beside], visible, size).x).toBeGreaterThan(1900)
  })
})
