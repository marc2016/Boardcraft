/** How the next sticky note looks, as the person chose it last and the device remembers it. */

import { NOTE_COLORS, type NoteColor } from './model'

export interface NoteStyle {
  color: NoteColor
  /** The size the person last gave a single note by resizing it; new notes take it. */
  size?: Size
}

export interface Size {
  w: number
  h: number
}

export const NOTE_STYLE_KEY = 'boardcraft.board.note'
const BEFORE_ANY_CHOICE: NoteStyle = { color: 'yellow' }

export function readNoteStyle(): NoteStyle {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(NOTE_STYLE_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { color, size } = stored as Record<string, unknown>
      const style: NoteStyle = {
        color:
          typeof color === 'string' && Object.hasOwn(NOTE_COLORS, color)
            ? (color as NoteColor)
            : BEFORE_ANY_CHOICE.color,
      }
      if (isSize(size)) {
        style.size = { w: size.w, h: size.h }
      }
      return style
    }
  } catch {
    // Without storage, or with something broken in it, notes start yellow.
  }
  return { ...BEFORE_ANY_CHOICE }
}

export function storeNoteStyle(style: NoteStyle) {
  try {
    localStorage.setItem(NOTE_STYLE_KEY, JSON.stringify(style))
  } catch {
    // The choice then holds until the page is closed.
  }
}

/** The bounds a remembered size must keep; anything else is taken as broken. */
const SMALLEST = 24
const LARGEST = 2000

function isSize(value: unknown): value is Size {
  if (typeof value !== 'object' || value === null) {
    return false
  }
  const { w, h } = value as Record<string, unknown>
  return [w, h].every(
    (side) =>
      typeof side === 'number' &&
      Number.isFinite(side) &&
      side >= SMALLEST &&
      side <= LARGEST,
  )
}
