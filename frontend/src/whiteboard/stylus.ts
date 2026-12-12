/**
 * What the device knows about a stylus: whether one was ever used on a board
 * here, and whether then only the stylus draws while fingers move the view.
 */

export interface StylusSetting {
  /** A stylus touched a board on this device. */
  seen: boolean
  /** Once a stylus was seen, a finger only moves and zooms the view. */
  onlyStylus: boolean
}

export const STYLUS_KEY = 'boardcraft.board.stylus'
const BEFORE_ANY_STYLUS: StylusSetting = { seen: false, onlyStylus: true }

/**
 * How long after a stylus lifts a new finger is still taken for the hand that
 * holds it, in milliseconds: the hand often lands or lifts between two strokes.
 */
export const PALM_GRACE = 600

export function readStylus(): StylusSetting {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(STYLUS_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { seen, onlyStylus } = stored as Record<string, unknown>
      return {
        seen: seen === true,
        onlyStylus:
          typeof onlyStylus === 'boolean'
            ? onlyStylus
            : BEFORE_ANY_STYLUS.onlyStylus,
      }
    }
  } catch {
    // Without storage, or with something broken in it, no stylus is known.
  }
  return { ...BEFORE_ANY_STYLUS }
}

export function storeStylus(setting: StylusSetting) {
  try {
    localStorage.setItem(STYLUS_KEY, JSON.stringify(setting))
  } catch {
    // The setting then holds until the page is closed.
  }
}

/** Whether a finger only moves the view, because the stylus draws. */
export function fingersOnlyMove(setting: StylusSetting): boolean {
  return setting.seen && setting.onlyStylus
}

/** A pressure as stored with a stroke: from 0 to 1, in two decimals. */
export function storedPressure(pressure: number): number {
  if (!Number.isFinite(pressure)) {
    return 0.5
  }
  return Math.round(Math.min(Math.max(pressure, 0), 1) * 100) / 100
}
