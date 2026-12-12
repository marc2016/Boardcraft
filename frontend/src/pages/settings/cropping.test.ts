import { describe, expect, it } from 'vitest'

import { centred, clamp, FRAME, sourceOf, zoomed } from './cropping'

describe('cropping a profile picture', () => {
  it('starts with the middle of the picture, just covering the frame', () => {
    const crop = centred(1000, 500)
    expect(crop.zoom).toBe(1)
    expect(crop.y).toBe(0)
    expect(crop.x).toBe((FRAME - 512) / 2)
    expect(sourceOf(crop, 1000, 500)).toEqual({ x: 250, y: 0, side: 500 })
  })

  it('keeps the picture covering the frame when it is moved too far', () => {
    expect(clamp({ x: 50, y: -80, zoom: 1 }, 1000, 500)).toEqual({
      x: 0,
      y: 0,
      zoom: 1,
    })
    expect(clamp({ x: -9999, y: 0, zoom: 1 }, 1000, 500).x).toBe(FRAME - 512)
  })

  it('zooms around the middle and never below covering or above four times', () => {
    const crop = zoomed(centred(500, 500), 2, 500, 500)
    expect(crop).toEqual({ x: -FRAME / 2, y: -FRAME / 2, zoom: 2 })
    expect(sourceOf(crop, 500, 500)).toEqual({ x: 125, y: 125, side: 250 })
    expect(zoomed(crop, 10, 500, 500).zoom).toBe(4)
    expect(zoomed(crop, 0.2, 500, 500)).toEqual({ x: 0, y: 0, zoom: 1 })
  })
})
