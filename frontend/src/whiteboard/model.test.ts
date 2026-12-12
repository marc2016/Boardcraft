import { describe, expect, it } from 'vitest'

import { icon, shape, topic } from '@/test/elements'

import { colorDistance, contrast, rgbOf } from './contrast'
import {
  COLOR_NAMES,
  FILL_OPACITIES,
  ICON_COLORS,
  INK_COLORS,
  SHAPE_COLORS,
  colorsFor,
  fillOpacityOf,
  hasText,
  isAttachable,
  isBox,
  isTopic,
  paletteEdge,
  shapeBackground,
  shapeTextColor,
  withColor,
  type ShapeColor,
} from './model'

const SHAPE_COLOR_NAMES = Object.keys(SHAPE_COLORS) as ShapeColor[]

describe('the palette of shapes', () => {
  it('has fifteen named colours', () => {
    expect(SHAPE_COLOR_NAMES).toHaveLength(15)
    for (const color of SHAPE_COLOR_NAMES) {
      expect(COLOR_NAMES[color]).toBeTruthy()
    }
    expect(colorsFor('shape')).toEqual(SHAPE_COLOR_NAMES)
  })

  it('keeps text readable on every colour at every opacity', () => {
    for (const color of SHAPE_COLOR_NAMES) {
      for (const fillOpacity of FILL_OPACITIES) {
        const element = shape('s', { color, fill: true, fillOpacity })
        const ratio = contrast(
          rgbOf(shapeTextColor(element)),
          shapeBackground(color, fillOpacity),
        )
        expect(ratio, `${color} at ${fillOpacity} %`).toBeGreaterThanOrEqual(
          4.5,
        )
      }
    }
  })

  it('has colours that can be told apart at full opacity', () => {
    for (const [i, a] of SHAPE_COLOR_NAMES.entries()) {
      for (const b of SHAPE_COLOR_NAMES.slice(i + 1)) {
        expect(
          colorDistance(shapeBackground(a, 100), shapeBackground(b, 100)),
          `${a} and ${b}`,
        ).toBeGreaterThanOrEqual(0.08)
      }
    }
  })

  it('draws the seven ink colours with the outline a line has', () => {
    for (const color of Object.keys(
      INK_COLORS,
    ) as (keyof typeof INK_COLORS)[]) {
      expect(SHAPE_COLORS[color].stroke).toBe(INK_COLORS[color].stroke)
    }
  })

  it('reads a shape stored without an opacity as 20 %', () => {
    expect(
      fillOpacityOf(shape('s', { fill: true, fillOpacity: undefined })),
    ).toBe(20)
    expect(fillOpacityOf(shape('s', { fill: true, fillOpacity: 60 }))).toBe(60)
  })

  it('gives shapes the new colours and lines only the ink colours', () => {
    expect(withColor(shape('s'), 'magenta').data).toMatchObject({
      color: 'magenta',
    })
    const notAColour = shape('s')
    expect(withColor(notAColour, 'gold')).toBe(notAColour)
  })
})

describe('text on a shape', () => {
  it('is white on black at full opacity', () => {
    expect(
      shapeTextColor(
        shape('s', { color: 'ink', fill: true, fillOpacity: 100 }),
      ),
    ).toBe('#ffffff')
  })

  it('is dark on black at 20 %', () => {
    expect(
      shapeTextColor(shape('s', { color: 'ink', fill: true, fillOpacity: 20 })),
    ).toBe('#111827')
  })

  it('is dark on yellow at full opacity', () => {
    expect(
      shapeTextColor(
        shape('s', { color: 'yellow', fill: true, fillOpacity: 100 }),
      ),
    ).toBe('#111827')
  })

  it('is dark on a black shape without fill', () => {
    expect(
      shapeTextColor(
        shape('s', { color: 'ink', fill: false, fillOpacity: 100 }),
      ),
    ).toBe('#111827')
  })
})

describe('the fields of the palette', () => {
  const white = rgbOf('#ffffff')

  it('stand out from the palette by their edge, as parts of a control do', () => {
    for (const color of [...Object.keys(SHAPE_COLORS), null] as const) {
      expect(
        contrast(rgbOf(paletteEdge(color as ShapeColor | null)), white),
        String(color),
      ).toBeGreaterThanOrEqual(3)
    }
  })

  it('show the outline of their colour where it is strong enough already', () => {
    expect(paletteEdge('blue')).toBe(SHAPE_COLORS.blue.stroke)
    expect(paletteEdge('ink')).toBe(SHAPE_COLORS.ink.stroke)
    // Pale outlines are only darkened a little, so the field still shows the colour.
    expect(
      colorDistance(
        rgbOf(paletteEdge('yellow')),
        rgbOf(SHAPE_COLORS.yellow.stroke),
      ),
    ).toBeLessThan(0.08)
  })
})

describe('the colours of icons', () => {
  it('are the fifteen colours of shapes', () => {
    expect(colorsFor('icon')).toEqual(SHAPE_COLOR_NAMES)
    expect(Object.keys(ICON_COLORS)).toEqual(SHAPE_COLOR_NAMES)
  })

  it('stand out against the white board, all but white', () => {
    for (const color of SHAPE_COLOR_NAMES.filter((name) => name !== 'white')) {
      expect(
        contrast(rgbOf(ICON_COLORS[color]), rgbOf('#ffffff')),
        color,
      ).toBeGreaterThanOrEqual(3)
    }
    expect(ICON_COLORS.white).toBe('#ffffff')
  })

  it('draw the seven ink colours as a line does, the others as the outline of a shape', () => {
    for (const color of Object.keys(
      INK_COLORS,
    ) as (keyof typeof INK_COLORS)[]) {
      expect(ICON_COLORS[color]).toBe(INK_COLORS[color].stroke)
    }
    expect(ICON_COLORS.teal).toBe(SHAPE_COLORS.teal.stroke)
    // Yellow is the one that has to be darkened a little.
    expect(ICON_COLORS.yellow).not.toBe(SHAPE_COLORS.yellow.stroke)
  })

  it('can be given to an icon, but not those of notes', () => {
    const element = icon('i')
    expect(withColor(element, 'magenta').data).toMatchObject({
      color: 'magenta',
    })
    expect(withColor(element, 'yellow').data).toMatchObject({ color: 'yellow' })
    expect(withColor(element, 'turquoise')).toBe(element)
  })
})

describe('topics of a mind map', () => {
  it('carry text, take lines and the colours of shapes', () => {
    const centre = topic('trip')
    expect(isTopic(centre)).toBe(true)
    expect(hasText(centre)).toBe(true)
    expect(isBox(centre)).toBe(true)
    expect(isAttachable(centre)).toBe(true)
    expect(colorsFor('topic')).toEqual(Object.keys(SHAPE_COLORS))
    expect(withColor(centre, 'teal')).toMatchObject({ data: { color: 'teal' } })
  })
})
