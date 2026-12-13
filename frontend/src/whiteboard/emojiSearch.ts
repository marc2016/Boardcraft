/**
 * The list of emoji the picker offers and the search over it. The list is the
 * `index.json` that `scripts/emoji.mjs` writes next to the emoji; it is loaded
 * the first time the emoji tab is shown. Its names are English; `names.json`
 * adds those of the other languages of the app and is loaded after it.
 */

import type { Language } from '@/i18n/languages'

import { EMOJI_BASE } from './emoji'
import type { SkinTone } from './emojiChoice'
import { searchWords as words, startsAny } from './searchWords'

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

/** As stored: per language the group names and per emoji its name and keywords, in the order of the index. */
export type EmojiNamesFile = Partial<
  Record<Language, { groups: string[]; emoji: [string, string[]][] }>
>

export interface EmojiEntry {
  emoji: string
  /** The English name. */
  label: string
  /** The names in the other languages, once loaded. */
  names: Partial<Record<Language, string>>
  labelWords: string[]
  keywordWords: string[]
  shortcodes: string[]
  group: number
  /** The five toned forms, if the emoji has skin tones. */
  tones?: string[]
}

export interface EmojiIndex {
  /** The English group names. */
  groups: string[]
  /** The group names in the other languages, once loaded. */
  groupNames: Partial<Record<Language, string[]>>
  emoji: EmojiEntry[]
  /** The entries by their emoji without tone. */
  byEmoji: Map<string, EmojiEntry>
}

export function emojiIndexFrom(file: EmojiIndexFile): EmojiIndex {
  const emoji = file.emoji.map(
    ([value, label, keywords, shortcodes, group, tones]): EmojiEntry => ({
      emoji: value,
      label,
      names: {},
      labelWords: words(label),
      keywordWords: keywords.flatMap(words),
      shortcodes: shortcodes.map((code) => code.toLowerCase()),
      group,
      tones,
    }),
  )
  return {
    groups: file.groups,
    groupNames: {},
    emoji,
    byEmoji: new Map(emoji.map((entry) => [entry.emoji, entry])),
  }
}

/** The index with the names and keywords of the other languages added, for search and labels. */
export function withNames(index: EmojiIndex, file: EmojiNamesFile): EmojiIndex {
  const languages = Object.entries(file) as [
    Language,
    NonNullable<EmojiNamesFile[Language]>,
  ][]
  const emoji = index.emoji.map((entry, at): EmojiEntry => {
    const names: EmojiEntry['names'] = { ...entry.names }
    const labelWords = new Set(entry.labelWords)
    const keywordWords = new Set(entry.keywordWords)
    for (const [language, list] of languages) {
      const [name, keywords] = list.emoji[at] ?? ['', []]
      if (name !== '') {
        names[language] = name
      }
      words(name).forEach((word) => labelWords.add(word))
      keywords.flatMap(words).forEach((word) => keywordWords.add(word))
    }
    return {
      ...entry,
      names,
      labelWords: [...labelWords],
      keywordWords: [...keywordWords],
    }
  })
  return {
    ...index,
    groupNames: {
      ...index.groupNames,
      ...Object.fromEntries(
        languages.map(([language, list]) => [language, list.groups]),
      ),
    },
    emoji,
    byEmoji: new Map(emoji.map((entry) => [entry.emoji, entry])),
  }
}

/** The name of an emoji in a language, English where that language has none. */
export function emojiLabel(entry: EmojiEntry, language: Language): string {
  return entry.names[language] ?? entry.label
}

/** The name of a group in a language, English where that language has none. */
export function groupName(
  index: EmojiIndex,
  group: number,
  language: Language,
): string {
  return index.groupNames[language]?.[group] ?? index.groups[group]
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

let loadingNames: Promise<EmojiNamesFile> | undefined

/** The names in the other languages, loaded once. A failed load is tried again on the next call. */
export function loadEmojiNames(): Promise<EmojiNamesFile> {
  loadingNames ??= fetch(`${EMOJI_BASE}names.json`)
    .then((response) => {
      if (!response.ok) {
        throw new Error('The names of the emoji could not be loaded.')
      }
      return response.json() as Promise<EmojiNamesFile>
    })
    .catch((error: unknown) => {
      loadingNames = undefined
      throw error
    })
  return loadingNames
}

/** Forgets the loaded lists. For tests. */
export function forgetEmojiIndex() {
  loading = undefined
  loadingNames = undefined
}

/** The emoji in a skin tone; one without tones stays as it is. */
export function toned(entry: EmojiEntry, tone: SkinTone): string {
  return tone === 0 || entry.tones === undefined
    ? entry.emoji
    : (entry.tones[tone - 1] ?? entry.emoji)
}

/**
 * The emoji a query finds, best first. A query that starts with `:` looks at
 * the shortcodes only, such as `:+1`. Otherwise every word of the query has to
 * start a word of the name or a keyword, in any language loaded, or a
 * shortcode; emoji found by their name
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
