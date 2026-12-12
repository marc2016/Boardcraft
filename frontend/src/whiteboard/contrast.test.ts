import { describe, expect, it } from 'vitest'

import {
  colorDistance,
  contrast,
  luminance,
  overWhite,
  rgbOf,
  standingOut,
} from './contrast'

describe('contrast', () => {
  it('reads colours written as #rrggbb', () => {
    expect(rgbOf('#111827')).toEqual([17, 24, 39])
    expect(rgbOf('#ffffff')).toEqual([255, 255, 255])
  })

  it('measures luminance from black to white', () => {
    expect(luminance([0, 0, 0])).toBe(0)
    expect(luminance([255, 255, 255])).toBeCloseTo(1)
  })

  it('gives the contrast ratios WCAG gives', () => {
    expect(contrast([0, 0, 0], [255, 255, 255])).toBeCloseTo(21)
    expect(contrast([255, 255, 255], [0, 0, 0])).toBeCloseTo(21)
    expect(contrast(rgbOf('#111827'), [255, 255, 255])).toBeCloseTo(17.7, 1)
    expect(contrast(rgbOf('#777777'), rgbOf('#777777'))).toBe(1)
  })

  it('lays a colour over white', () => {
    expect(overWhite(rgbOf('#000000'), 0)).toEqual([255, 255, 255])
    expect(overWhite(rgbOf('#000000'), 1)).toEqual([0, 0, 0])
    expect(overWhite(rgbOf('#000000'), 0.5)).toEqual([127.5, 127.5, 127.5])
  })

  it('tells how far apart colours look', () => {
    expect(colorDistance(rgbOf('#2563eb'), rgbOf('#2563eb'))).toBe(0)
    expect(colorDistance([0, 0, 0], [255, 255, 255])).toBeCloseTo(1, 2)
    expect(colorDistance(rgbOf('#ff0000'), rgbOf('#fe0000'))).toBeLessThan(0.01)
  })
})

describe('a colour standing out', () => {
  it('stays as it is when it stands out enough', () => {
    expect(standingOut('#2563eb', '#ffffff', 3)).toBe('#2563eb')
  })

  it('is darkened just until it stands out', () => {
    const darker = standingOut('#9ca3af', '#ffffff', 3)
    const ratio = contrast(rgbOf(darker), rgbOf('#ffffff'))
    expect(ratio).toBeGreaterThanOrEqual(3)
    expect(ratio).toBeLessThan(3.5)
  })

  it('can move towards another colour, such as white on a dark background', () => {
    const lighter = standingOut('#4b5563', '#111827', 4.5, '#ffffff')
    expect(contrast(rgbOf(lighter), rgbOf('#111827'))).toBeGreaterThanOrEqual(
      4.5,
    )
  })
})
