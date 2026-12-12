/** The colour and width the pen draws in, which the person chooses last and the device remembers. */

import { INK_COLORS, PEN_WIDTHS, type InkColor, type PenWidth } from './model'

export interface PenStyle {
  color: InkColor
  width: PenWidth
}

export const PEN_STYLE_KEY = 'boardcraft.board.pen'
const BEFORE_ANY_CHOICE: PenStyle = { color: 'ink', width: 'medium' }

export function readPenStyle(): PenStyle {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(PEN_STYLE_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { color, width } = stored as Record<string, unknown>
      return {
        color:
          typeof color === 'string' && Object.hasOwn(INK_COLORS, color)
            ? (color as InkColor)
            : BEFORE_ANY_CHOICE.color,
        width:
          typeof width === 'string' && Object.hasOwn(PEN_WIDTHS, width)
            ? (width as PenWidth)
            : BEFORE_ANY_CHOICE.width,
      }
    }
  } catch {
    // Without storage, or with something broken in it, the pen starts black and medium.
  }
  return { ...BEFORE_ANY_CHOICE }
}

export function storePenStyle(style: PenStyle) {
  try {
    localStorage.setItem(PEN_STYLE_KEY, JSON.stringify(style))
  } catch {
    // The choice then holds until the page is closed.
  }
}
