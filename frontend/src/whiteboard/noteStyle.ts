/** How the next sticky note looks, as the person chose it last and the device remembers it. */

import { NOTE_COLORS, type NoteColor } from './model'

export interface NoteStyle {
  color: NoteColor
}

export const NOTE_STYLE_KEY = 'boardcraft.board.note'
const BEFORE_ANY_CHOICE: NoteStyle = { color: 'yellow' }

export function readNoteStyle(): NoteStyle {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(NOTE_STYLE_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { color } = stored as Record<string, unknown>
      return {
        color:
          typeof color === 'string' && Object.hasOwn(NOTE_COLORS, color)
            ? (color as NoteColor)
            : BEFORE_ANY_CHOICE.color,
      }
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
