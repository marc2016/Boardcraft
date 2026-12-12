/**
 * What the icon tool remembers on the device: the colour of the next icon and
 * the icons used last, the most recent first.
 */

import { SHAPE_COLORS, type ShapeColor } from './model'

export interface IconChoice {
  color: ShapeColor
  recent: string[]
}

export const ICON_CHOICE_KEY = 'boardcraft.board.icon'
/** How many icons "Recent" holds. */
export const RECENT_ICONS = 24

function isName(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(value)
}

export function readIconChoice(): IconChoice {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(ICON_CHOICE_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { color, recent } = stored as Record<string, unknown>
      return {
        color:
          typeof color === 'string' && Object.hasOwn(SHAPE_COLORS, color)
            ? (color as ShapeColor)
            : 'ink',
        recent: Array.isArray(recent)
          ? recent.filter(isName).slice(0, RECENT_ICONS)
          : [],
      }
    }
  } catch {
    // Without storage, or with something broken in it, icons start black.
  }
  return { color: 'ink', recent: [] }
}

export function storeIconChoice(choice: IconChoice) {
  try {
    localStorage.setItem(ICON_CHOICE_KEY, JSON.stringify(choice))
  } catch {
    // The choice then holds until the page is closed.
  }
}

/** The recent icons with `name` in front. */
export function withRecent(recent: readonly string[], name: string): string[] {
  return [name, ...recent.filter((other) => other !== name)].slice(
    0,
    RECENT_ICONS,
  )
}
