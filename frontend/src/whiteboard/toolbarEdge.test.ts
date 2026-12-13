import { describe, expect, it } from 'vitest'

import {
  facing,
  letGo,
  placeAt,
  readSpot,
  TOOLBAR_SPOT_KEY,
} from './toolbarEdge'

const view = { width: 1400, height: 800 }
// A flat bar, 600 by 44 pixels.
const flat = { width: 600, height: 44 }

function at(left: number, top: number, size = flat) {
  return { left, top, ...size }
}

function centreOf(box: {
  left: number
  top: number
  width: number
  height: number
}) {
  return { x: box.left + box.width / 2, y: box.top + box.height / 2 }
}

describe('letting the toolbar go', () => {
  it('floats where it is let go, away from every edge, and keeps its orientation', () => {
    const box = at(400, 300)
    const placed = letGo(box, centreOf(box), 'bottom', view, [])
    expect(placed.edge).toBe('bottom')
    expect(placed.spot).toEqual({ x: 700 / 1400, y: 322 / 800, docked: false })
  })

  it('docks at the bottom where it is let go along the edge', () => {
    const box = at(40, 730)
    const placed = letGo(box, { x: 50, y: 750 }, 'bottom', view, [])
    expect(placed.edge).toBe('bottom')
    expect(placed.spot?.docked).toBe(true)
    expect(placed.spot?.x).toBeCloseTo(340 / 1400)
  })

  it('snaps to the middle of an edge near its middle', () => {
    const box = at(420, 740)
    expect(letGo(box, centreOf(box), 'bottom', view, [])).toEqual({
      edge: 'bottom',
      spot: null,
    })
  })

  it('turns upright at a side when the pointer is near it', () => {
    const box = at(40, 380)
    expect(letGo(box, { x: 30, y: 400 }, 'bottom', view, [])).toEqual({
      edge: 'left',
      spot: null,
    })
  })

  it('stays upright when taken off a side into the window', () => {
    const upright = { width: 44, height: 600 }
    const box = at(500, 100, upright)
    const placed = letGo(box, centreOf(box), 'left', view, [])
    expect(placed.edge).toBe('left')
    expect(placed.spot?.docked).toBe(false)
  })

  it('is pushed clear of another island it is let go on', () => {
    const island = { left: 12, top: 740, width: 240, height: 48 }
    const box = at(100, 720)
    const placed = letGo(box, { x: 110, y: 740 }, 'bottom', view, [island])
    const { left } = placeAt('bottom', placed.spot!, flat, view)
    expect(left).toBeGreaterThanOrEqual(island.left + island.width)
  })

  it('is kept inside the window when let go partly outside it', () => {
    const box = at(1000, 300)
    const placed = letGo(box, centreOf(box), 'bottom', view, [])
    const { left } = placeAt('bottom', placed.spot!, flat, view)
    expect(left + flat.width).toBeLessThanOrEqual(view.width - 12)
  })
})

describe('placing the toolbar', () => {
  it('stays inside a window made smaller', () => {
    const spot = { x: 0.9, y: 0.5, docked: false }
    const { left } = placeAt('bottom', spot, flat, { width: 700, height: 600 })
    expect(left).toBe(700 - 12 - 600)
  })

  it('opens flyouts towards the middle of the window', () => {
    expect(facing('bottom', { x: 700, y: 200 }, view)).toBe('top')
    expect(facing('bottom', { x: 700, y: 600 }, view)).toBe('bottom')
    expect(facing('left', { x: 1200, y: 400 }, view)).toBe('right')
  })

  it('ignores a spot that cannot be read', () => {
    localStorage.setItem(TOOLBAR_SPOT_KEY, '{"x":"a"}')
    expect(readSpot()).toBeNull()
  })
})
