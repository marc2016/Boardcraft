import { describe, expect, it } from 'vitest'

import {
  hasTransparency,
  LONGEST_SIDE,
  preparePicture,
  sentSize,
} from './assistantPictures'

describe('pictures for the assistant', () => {
  it('are scaled so that the longest side fits, and never enlarged', () => {
    expect(sentSize(4032, 3024)).toEqual({ w: LONGEST_SIDE, h: 1176 })
    expect(sentSize(3024, 4032)).toEqual({ w: 1176, h: LONGEST_SIDE })
    expect(sentSize(800, 600)).toEqual({ w: 800, h: 600 })
    expect(sentSize(10000, 1)).toEqual({ w: LONGEST_SIDE, h: 1 })
  })

  it('stay PNG only when something shows through', () => {
    expect(hasTransparency(new Uint8ClampedArray([1, 2, 3, 255]))).toBe(false)
    expect(
      hasTransparency(new Uint8ClampedArray([1, 2, 3, 255, 4, 5, 6, 128])),
    ).toBe(true)
  })

  it('are refused when they are no picture the model reads', async () => {
    expect(
      await preparePicture(new Blob(['%PDF'], { type: 'application/pdf' })),
    ).toBeNull()
    expect(
      await preparePicture(new Blob(['<svg/>'], { type: 'image/svg+xml' })),
    ).toBeNull()
  })
})
