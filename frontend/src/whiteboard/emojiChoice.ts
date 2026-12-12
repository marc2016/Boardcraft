/**
 * What the picker of emoji and icons remembers on the device besides the
 * icons: the tab shown last, the skin tone of the next emoji, and the emoji
 * used last, the most recent first.
 */

/** No tone (the yellow emoji), or one of the five tones of Unicode. */
export type SkinTone = 0 | 1 | 2 | 3 | 4 | 5

export const SKIN_TONES: readonly SkinTone[] = [0, 1, 2, 3, 4, 5]

export const SKIN_TONE_NAMES: Record<SkinTone, string> = {
  0: 'No skin tone',
  1: 'Light skin tone',
  2: 'Medium-light skin tone',
  3: 'Medium skin tone',
  4: 'Medium-dark skin tone',
  5: 'Dark skin tone',
}

/** The tab of the picker. */
export type PickerTab = 'emoji' | 'icon'

export interface EmojiChoice {
  tab: PickerTab
  tone: SkinTone
  /** The emoji without a tone; the tone is put on when one is placed. */
  recent: string[]
}

export const EMOJI_CHOICE_KEY = 'boardcraft.board.emoji'
/** How many emoji "Recent" holds. */
export const RECENT_EMOJI = 24

function isEmoji(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value.length <= 32 &&
    /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u.test(value)
  )
}

export function readEmojiChoice(): EmojiChoice {
  try {
    const stored: unknown = JSON.parse(
      localStorage.getItem(EMOJI_CHOICE_KEY) ?? 'null',
    )
    if (typeof stored === 'object' && stored !== null) {
      const { tab, tone, recent } = stored as Record<string, unknown>
      return {
        tab: tab === 'icon' ? 'icon' : 'emoji',
        tone:
          typeof tone === 'number' && SKIN_TONES.includes(tone as SkinTone)
            ? (tone as SkinTone)
            : 0,
        recent: Array.isArray(recent)
          ? recent.filter(isEmoji).slice(0, RECENT_EMOJI)
          : [],
      }
    }
  } catch {
    // Without storage, or with something broken in it, the picker starts afresh.
  }
  return { tab: 'emoji', tone: 0, recent: [] }
}

export function storeEmojiChoice(choice: EmojiChoice) {
  try {
    localStorage.setItem(EMOJI_CHOICE_KEY, JSON.stringify(choice))
  } catch {
    // The choice then holds until the page is closed.
  }
}

/** The recent emoji with `emoji` in front. */
export function withRecentEmoji(
  recent: readonly string[],
  emoji: string,
): string[] {
  return [emoji, ...recent.filter((other) => other !== emoji)].slice(
    0,
    RECENT_EMOJI,
  )
}
