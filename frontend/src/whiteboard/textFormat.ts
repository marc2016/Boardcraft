/**
 * The format of the text in a shape: where it lies in the shape, its font and
 * size, and whether it is bold, italic, underlined or struck through. It holds
 * for the whole text. Shapes store only what differs from the default, so that
 * shapes from before look as they did.
 */

import type { ShapeData, ShapeElement } from './model'
import { FONT_FAMILY, PLAIN_FACE, type Face } from './text'

export type TextAlign = 'left' | 'center' | 'right'
export type TextVerticalAlign = 'top' | 'middle' | 'bottom'
export type TextFont = 'sans' | 'serif' | 'mono' | 'hand'
export type ShapeTextSize = 's' | 'm' | 'l' | 'xl'
export type TextFlag = 'bold' | 'italic' | 'underline' | 'strike'

export const TEXT_ALIGNS: readonly TextAlign[] = ['left', 'center', 'right']
export const TEXT_VERTICAL_ALIGNS: readonly TextVerticalAlign[] = [
  'top',
  'middle',
  'bottom',
]
export const TEXT_FONTS: readonly TextFont[] = ['sans', 'serif', 'mono', 'hand']
export const SHAPE_TEXT_SIZE_NAMES: readonly ShapeTextSize[] = [
  's',
  'm',
  'l',
  'xl',
]
export const TEXT_FLAGS: readonly TextFlag[] = [
  'bold',
  'italic',
  'underline',
  'strike',
]

/** The font sizes of shape text in pixels; M is the size shape text always had. */
export const SHAPE_TEXT_SIZES: Record<ShapeTextSize, number> = {
  s: 12,
  m: 16,
  l: 24,
  xl: 36,
}

/** The CSS families of the fonts, each shipped with the app, with fallbacks for the moment before it has loaded. */
export const FONT_FAMILIES: Record<TextFont, string> = {
  sans: FONT_FAMILY,
  serif: "'Source Serif 4 Variable', ui-serif, Georgia, serif",
  mono: "'JetBrains Mono Variable', ui-monospace, Menlo, monospace",
  hand: "'Caveat Variable', cursive",
}

export interface TextFormat {
  align: TextAlign
  valign: TextVerticalAlign
  font: TextFont
  size: ShapeTextSize
  bold: boolean
  italic: boolean
  underline: boolean
  strike: boolean
}

export const DEFAULT_TEXT_FORMAT: TextFormat = {
  align: 'center',
  valign: 'middle',
  font: 'sans',
  size: 'm',
  bold: false,
  italic: false,
  underline: false,
  strike: false,
}

/** The format of a shape's text, with the default for every part it does not store. */
export function formatOf(data: ShapeData): TextFormat {
  return {
    align: data.align ?? 'center',
    valign: data.valign ?? 'middle',
    font: data.font ?? 'sans',
    size: data.textSize ?? 'm',
    bold: data.bold === true,
    italic: data.italic === true,
    underline: data.underline === true,
    strike: data.strike === true,
  }
}

/** Whether a format is the default one, which draws text as shapes always did. */
export function isPlain(format: TextFormat): boolean {
  return (Object.keys(DEFAULT_TEXT_FORMAT) as (keyof TextFormat)[]).every(
    (part) => format[part] === DEFAULT_TEXT_FORMAT[part],
  )
}

/** The face the text of this format is measured and drawn in. */
export function faceOf(format: TextFormat): Face {
  if (format.font === 'sans' && !format.bold && !format.italic) {
    return PLAIN_FACE
  }
  return {
    family: FONT_FAMILIES[format.font],
    weight: format.bold ? 700 : 400,
    italic: format.italic,
  }
}

/**
 * The shape with parts of its format changed. A part set back to its default
 * is removed, so that the shape stores only what differs; a shape whose format
 * does not change is returned as it is.
 */
export function withFormat(
  shape: ShapeElement,
  change: Partial<TextFormat>,
): ShapeElement {
  const before = formatOf(shape.data)
  const after = { ...before, ...change }
  if (
    (Object.keys(after) as (keyof TextFormat)[]).every(
      (part) => after[part] === before[part],
    )
  ) {
    return shape
  }
  const data: ShapeData = { ...shape.data }
  delete data.align
  delete data.valign
  delete data.font
  delete data.textSize
  delete data.bold
  delete data.italic
  delete data.underline
  delete data.strike
  if (after.align !== 'center') data.align = after.align
  if (after.valign !== 'middle') data.valign = after.valign
  if (after.font !== 'sans') data.font = after.font
  if (after.size !== 'm') data.textSize = after.size
  if (after.bold) data.bold = true
  if (after.italic) data.italic = true
  if (after.underline) data.underline = true
  if (after.strike) data.strike = true
  return { ...shape, data }
}
