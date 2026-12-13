import { describe, expect, it } from 'vitest'

import { glideStep, inView, shownKind, viewAround } from './highlights'

const room = { top: 64, bottom: 820, left: 0, right: 1440 }

describe('highlights', () => {
  it('knows whether a box lies in the free room', () => {
    const view = { x: 0, y: 0, zoom: 1 }
    expect(inView({ x: 100, y: 100, w: 200, h: 200 }, view, room)).toBe(true)
    // Under the islands at the top.
    expect(inView({ x: 100, y: 10, w: 200, h: 200 }, view, room)).toBe(false)
    expect(inView({ x: 3000, y: 100, w: 200, h: 200 }, view, room)).toBe(false)
    // At half the size, the far box comes into view.
    expect(
      inView(
        { x: 2000, y: 200, w: 200, h: 200 },
        { x: 0, y: 0, zoom: 0.5 },
        room,
      ),
    ).toBe(true)
  })

  it('puts the box in the middle at the zoom it has, when it fits', () => {
    const box = { x: 3000, y: 2000, w: 176, h: 176 }
    const view = viewAround(box, { x: 0, y: 0, zoom: 1.5 }, room, 0.1)
    expect(view.zoom).toBe(1.5)
    expect(view.x + (box.x + box.w / 2) * view.zoom).toBeCloseTo(720)
    expect(view.y + (box.y + box.h / 2) * view.zoom).toBeCloseTo(442)
  })

  it('zooms out just enough for a large box, never in and never below the least', () => {
    const wide = { x: 0, y: 0, w: 2688, h: 100 }
    expect(viewAround(wide, { x: 0, y: 0, zoom: 1 }, room, 0.1).zoom).toBe(0.5)
    const huge = { x: 0, y: 0, w: 1e6, h: 1e6 }
    expect(viewAround(huge, { x: 0, y: 0, zoom: 1 }, room, 0.1).zoom).toBe(0.1)
    const small = { x: 0, y: 0, w: 10, h: 10 }
    expect(viewAround(small, { x: 0, y: 0, zoom: 0.25 }, room, 0.1).zoom).toBe(
      0.25,
    )
  })

  it('glides from one view to the other, easing out', () => {
    const from = { x: 0, y: 0, zoom: 1 }
    const to = { x: 100, y: -100, zoom: 2 }
    expect(glideStep(from, to, 0)).toEqual(from)
    expect(glideStep(from, to, 1)).toEqual(to)
    expect(glideStep(from, to, 2)).toEqual(to)
    expect(glideStep(from, to, 0.5).x).toBeGreaterThan(50)
  })

  it('names one kind, or none for several', () => {
    expect(shownKind(['note'])).toBe('note')
    expect(shownKind(['note', 'note'])).toBe('note')
    expect(shownKind(['line'])).toBe('arrow')
    expect(shownKind(['icon', 'emoji'])).toBe('icon')
    expect(shownKind(['note', 'shape'])).toBeNull()
  })
})
