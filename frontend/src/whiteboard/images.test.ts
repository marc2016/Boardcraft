import { describe, expect, it } from 'vitest'

import { imageFiles, placedSize, rowAt } from './images'

const roomy = { w: 4000, h: 4000 }

describe('placing images', () => {
  it('keeps small images at their size', () => {
    expect(placedSize(300, 200, roomy)).toEqual({ w: 300, h: 200 })
  })

  it('makes a large photo 640 on its longer side', () => {
    expect(placedSize(4000, 3000, roomy)).toEqual({ w: 640, h: 480 })
    expect(placedSize(1000, 2000, roomy)).toEqual({ w: 320, h: 640 })
  })

  it('keeps an image within most of the visible board', () => {
    expect(placedSize(600, 300, { w: 500, h: 1000 })).toEqual({
      w: 400,
      h: 200,
    })
  })

  it('puts several side by side around the middle', () => {
    expect(
      rowAt(
        [
          { w: 100, h: 50 },
          { w: 200, h: 100 },
        ],
        { x: 0, y: 0 },
      ),
    ).toEqual([
      { x: -162, y: -25, w: 100, h: 50 },
      { x: -38, y: -50, w: 200, h: 100 },
    ])
  })

  it('takes only files that are images', () => {
    const picture = new File([''], 'a.png', { type: 'image/png' })
    const text = new File([''], 'b.txt', { type: 'text/plain' })
    expect(imageFiles([picture, text])).toEqual([picture])
  })
})
