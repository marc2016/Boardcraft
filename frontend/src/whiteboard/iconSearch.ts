/**
 * The list of icons the picker offers and the search over it. The list is the
 * `index.json` that `scripts/icons.mjs` writes next to the icons; it is loaded
 * the first time the picker opens. The icons are named in English; the list
 * also holds the categories in the other languages of the app and common
 * words of those languages with the English words they stand for
 * (`scripts/iconWords.mjs`).
 */

import type { Language } from '@/i18n/languages'

import { ICON_BASE } from './icons'
import { folded, searchWords as words, startsAny } from './searchWords'

/** As stored: the categories, per icon its name, aliases and category indexes, and the other languages. */
export interface IconIndexFile {
  categories: string[]
  icons: [name: string, aliases: string[], categories: number[]][]
  translations?: Partial<
    Record<
      Language,
      { categories: string[]; words: [word: string, english: string[]][] }
    >
  >
}

export interface IconEntry {
  name: string
  /** The words of the name, such as `trash` and `can`. */
  nameWords: string[]
  /** The words a search can start with: of the aliases and the categories, in every language. */
  aliasWords: string[]
  /** The aliases as names are written, such as `thumb-up`. */
  aliasNames: string[]
  categoryWords: string[]
  categories: number[]
}

export interface IconIndex {
  /** The English category names. */
  categories: string[]
  /** The category names in the other languages. */
  categoryNames: Partial<Record<Language, string[]>>
  /** Words of every language, without accents, with the English words they stand for. */
  dictionary: [word: string, english: string[]][]
  icons: IconEntry[]
}

/**
 * A word of the dictionary as a query word is compared: folded, without
 * hyphens; a German word with umlauts also as typed without them ("muell").
 */
function dictionaryWords(word: string): string[] {
  const plain = words(word).join('')
  const spelled = words(
    word.toLowerCase().replace(/[äöü]/g, (char) => `${folded(char)}e`),
  ).join('')
  return spelled === plain ? [plain] : [plain, spelled]
}

export function indexFrom(file: IconIndexFile): IconIndex {
  const translations = Object.entries(file.translations ?? {}) as [
    Language,
    NonNullable<NonNullable<IconIndexFile['translations']>[Language]>,
  ][]
  const categoryWords = file.categories.map((category, at) => [
    ...new Set([
      ...words(category),
      ...translations.flatMap(([, list]) => words(list.categories[at] ?? '')),
    ]),
  ])
  return {
    categories: file.categories,
    categoryNames: Object.fromEntries(
      translations.map(([language, list]) => [language, list.categories]),
    ),
    dictionary: translations.flatMap(([, list]) =>
      list.words.flatMap(([word, english]) =>
        dictionaryWords(word).map((key): [string, string[]] => [
          key,
          english.map(folded),
        ]),
      ),
    ),
    icons: file.icons.map(([name, aliases, categories]) => ({
      name,
      nameWords: name.split('-'),
      aliasWords: aliases.flatMap(words),
      aliasNames: aliases.map((alias) => words(alias).join('-')),
      categoryWords: categories.flatMap((index) => categoryWords[index] ?? []),
      categories,
    })),
  }
}

/** The name of a category in a language, English where that language has none. */
export function categoryName(
  index: IconIndex,
  category: number,
  language: Language,
): string {
  return index.categoryNames[language]?.[category] ?? index.categories[category]
}

let loading: Promise<IconIndex> | undefined

/** The list of icons, loaded once. A failed load is tried again on the next call. */
export function loadIconIndex(): Promise<IconIndex> {
  loading ??= fetch(`${ICON_BASE}index.json`)
    .then((response) => {
      if (!response.ok) {
        throw new Error('The icons could not be loaded.')
      }
      return response.json() as Promise<IconIndexFile>
    })
    .then(indexFrom)
    .catch((error: unknown) => {
      loading = undefined
      throw error
    })
  return loading
}

/** Forgets the loaded list. For tests. */
export function forgetIconIndex() {
  loading = undefined
}

/** The English words a query word stands for: those of the dictionary words it starts. */
function englishFor(index: IconIndex, part: string): string[] {
  if (part.length < 2) {
    return []
  }
  const english = new Set<string>()
  for (const [word, targets] of index.dictionary) {
    if (word.startsWith(part)) {
      targets.forEach((target) => english.add(target))
    }
  }
  english.delete(part)
  return [...english]
}

/** Whether the query word is part of the name, or one of its English words starts a word of the name. */
function nameHas(entry: IconEntry, [part, ...english]: string[]): boolean {
  return (
    entry.name.includes(part) ||
    english.some((word) =>
      word.includes('-')
        ? entry.name.includes(word)
        : entry.nameWords.includes(word),
    )
  )
}

/** Whether the query word starts a word of an alias, or one of its English words is one. */
function aliasHas(entry: IconEntry, [part, ...english]: string[]): boolean {
  return (
    startsAny(entry.aliasWords, part) ||
    english.some((word) =>
      word.includes('-')
        ? entry.aliasNames.some((alias) => alias.includes(word))
        : entry.aliasWords.includes(word),
    )
  )
}

/**
 * The icons a query finds, best first. Every word of the query, or one of the
 * English words it stands for in another language, has to be part of the
 * icon's name, or start a word of an alias or of a category (in any
 * language). Icons found by their name alone come first, then those found
 * with their aliases, then those found with their categories; within each,
 * shorter names first.
 */
export function searchIcons(index: IconIndex, query: string): IconEntry[] {
  const parts = words(query).map((part) => [part, ...englishFor(index, part)])
  if (parts.length === 0) {
    return index.icons
  }
  const ranked: { entry: IconEntry; rank: number }[] = []
  for (const entry of index.icons) {
    let rank = 0
    let found = true
    for (const alternatives of parts) {
      if (nameHas(entry, alternatives)) {
        continue
      }
      if (aliasHas(entry, alternatives)) {
        rank = Math.max(rank, 1)
      } else if (startsAny(entry.categoryWords, alternatives[0])) {
        rank = 2
      } else {
        found = false
        break
      }
    }
    if (found) {
      ranked.push({ entry, rank })
    }
  }
  return ranked
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        a.entry.name.length - b.entry.name.length ||
        (a.entry.name < b.entry.name ? -1 : 1),
    )
    .map(({ entry }) => entry)
}

/** The icons of a category, by name. */
export function iconsIn(index: IconIndex, category: number): IconEntry[] {
  return index.icons.filter((entry) => entry.categories.includes(category))
}
