import { describe, expect, it } from 'vitest'

import {
  fromMinimap,
  minimapFrame,
  readMinimap,
  storeMinimap,
  toMinimap,
} from './minimap'

describe('minimap', () => {
  const view = { x: 0, y: 0, w: 1000, h: 500 }

  it('fits everything and the view, centred, keeping the aspect', () => {
    const frame = minimapFrame([{ x: 1900, y: 0, w: 100, h: 100 }], view)
    // 2000 wide with 5 % on each side = 2200 → 192 px.
    expect(frame.scale).toBeCloseTo(192 / 2200)
    const drawn = toMinimap(frame, view)
    expect(drawn.x).toBeCloseTo(192 * (100 / 2200))
    expect(drawn.w).toBeCloseTo(1000 * frame.scale)
    expect(frame.offset.y).toBeGreaterThan(0)
  })

  it('turns a minimap point back into the board', () => {
    const frame = minimapFrame([{ x: -300, y: 800, w: 50, h: 50 }], view)
    const corner = toMinimap(frame, { x: -300, y: 800, w: 0, h: 0 })
    const back = fromMinimap(frame, { x: corner.x, y: corner.y })
    expect(back.x).toBeCloseTo(-300)
    expect(back.y).toBeCloseTo(800)
  })

  it('shows only the view on an empty board', () => {
    const frame = minimapFrame([], view)
    expect(frame.extent.w).toBeCloseTo(1100)
  })

  it('is off until turned on, and remembered', () => {
    localStorage.clear()
    expect(readMinimap()).toBe(false)
    storeMinimap(true)
    expect(readMinimap()).toBe(true)
  })
})
