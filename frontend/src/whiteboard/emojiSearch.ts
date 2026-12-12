/**
 * The list of emoji the picker offers and the search over it. The list is the
 * `index.json` that `scripts/emoji.mjs` writes next to the emoji; it is loaded
 * the first time the emoji tab is shown.
 */

import { EMOJI_BASE } from './emoji'
import type { SkinTone } from './emojiChoice'

/** As stored: the group names, and per emoji its data in the order of Unicode. */
export interface EmojiIndexFile {
  groups: string[]
  emoji: [
    emoji: string,
    label: string,
    keywords: string[],
    shortcodes: string[],
    group: number,
    tones?: string[],
  ][]
}

export interface EmojiEntry {
  emoji: string
  label: string
  labelWords: string[]
  keywordWords: string[]
  shortcodes: string[]
  group: number
  /** The five toned forms, if the emoji has skin tones. */
  tones?: string[]
}

export interface EmojiIndex {
  groups: string[]
  emoji: EmojiEntry[]
  /** The entries by their emoji without tone. */
  byEmoji: Map<string, EmojiEntry>
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

export function emojiIndexFrom(file: EmojiIndexFile): EmojiIndex {
  const emoji = file.emoji.map(
    ([value, label, keywords, shortcodes, group, tones]): EmojiEntry => ({
      emoji: value,
      label,
      labelWords: words(label),
      keywordWords: keywords.flatMap(words),
      shortcodes: shortcodes.map((code) => code.toLowerCase()),
      group,
      tones,
    }),
  )
  return {
    groups: file.groups,
    emoji,
    byEmoji: new Map(emoji.map((entry) => [entry.emoji, entry])),
  }
}

let loading: Promise<EmojiIndex> | undefined

/** The list of emoji, loaded once. A failed load is tried again on the next call. */
export function loadEmojiIndex(): Promise<EmojiIndex> {
  loading ??= fetch(`${EMOJI_BASE}index.json`)
    .then((response) => {
      if (!response.ok) {
        throw new Error('The emoji could not be loaded.')
      }
      return response.json() as Promise<EmojiIndexFile>
    })
    .then(emojiIndexFrom)
    .catch((error: unknown) => {
      loading = undefined
      throw error
    })
  return loading
}

/** Forgets the loaded list. For tests. */
export function forgetEmojiIndex() {
  loading = undefined
}

/** The emoji in a skin tone; one without tones stays as it is. */
export function toned(entry: EmojiEntry, tone: SkinTone): string {
  return tone === 0 || entry.tones === undefined
    ? entry.emoji
    : (entry.tones[tone - 1] ?? entry.emoji)
}

function startsAny(list: readonly string[], query: string): boolean {
  return list.some((word) => word.startsWith(query))
}

/**
 * The emoji a query finds, best first. A query that starts with `:` looks at
 * the shortcodes only, such as `:+1`. Otherwise every word of the query has to
 * start a word of the name, a keyword or a shortcode; emoji found by their name
 * alone come first, then those found with keywords and shortcodes; within
 * each, the order of Unicode.
 */
export function searchEmoji(index: EmojiIndex, query: string): EmojiEntry[] {
  const text = query.trim().toLowerCase()
  if (text.startsWith(':')) {
    const code = text.slice(1).replace(/:$/, '')
    if (code === '') {
      return index.emoji
    }
    const exact: EmojiEntry[] = []
    const starting: EmojiEntry[] = []
    for (const entry of index.emoji) {
      if (entry.shortcodes.includes(code)) {
        exact.push(entry)
      } else if (entry.shortcodes.some((c) => c.startsWith(code))) {
        starting.push(entry)
      }
    }
    return [...exact, ...starting]
  }
  const parts = words(text)
  if (parts.length === 0) {
    return index.emoji
  }
  const ranked: { entry: EmojiEntry; rank: number; at: number }[] = []
  index.emoji.forEach((entry, at) => {
    let rank = 0
    for (const part of parts) {
      if (startsAny(entry.labelWords, part)) {
        continue
      }
      if (
        startsAny(entry.keywordWords, part) ||
        entry.shortcodes.some((code) => code.startsWith(part))
      ) {
        rank = 1
      } else {
        return
      }
    }
    ranked.push({ entry, rank, at })
  })
  return ranked
    .sort((a, b) => a.rank - b.rank || a.at - b.at)
    .map(({ entry }) => entry)
}

/** The emoji of a group, in the order of Unicode. */
export function emojiIn(index: EmojiIndex, group: number): EmojiEntry[] {
  return index.emoji.filter((entry) => entry.group === group)
}
