/**
 * The list of icons the picker offers and the search over it. The list is the
 * `index.json` that `scripts/icons.mjs` writes next to the icons; it is loaded
 * the first time the picker opens.
 */

import { ICON_BASE } from './icons'

/** As stored: the categories, and per icon its name, aliases and category indexes. */
export interface IconIndexFile {
  categories: string[]
  icons: [name: string, aliases: string[], categories: number[]][]
}

export interface IconEntry {
  name: string
  /** The words a search can start with: of the aliases and the categories. */
  aliasWords: string[]
  categoryWords: string[]
  categories: number[]
}

export interface IconIndex {
  categories: string[]
  icons: IconEntry[]
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean)
}

export function indexFrom(file: IconIndexFile): IconIndex {
  const categoryWords = file.categories.map(words)
  return {
    categories: file.categories,
    icons: file.icons.map(([name, aliases, categories]) => ({
      name,
      aliasWords: aliases.flatMap(words),
      categoryWords: categories.flatMap((index) => categoryWords[index] ?? []),
      categories,
    })),
  }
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

function startsAny(list: readonly string[], query: string): boolean {
  return list.some((word) => word.startsWith(query))
}

/**
 * The icons a query finds, best first. Every word of the query has to be part
 * of the icon's name, or start a word of an alias or of a category. Icons found by their
 * name alone come first, then those found with their aliases, then those found
 * with their categories; within each, shorter names first.
 */
export function searchIcons(index: IconIndex, query: string): IconEntry[] {
  const parts = words(query)
  if (parts.length === 0) {
    return index.icons
  }
  const ranked: { entry: IconEntry; rank: number }[] = []
  for (const entry of index.icons) {
    let rank = 0
    let found = true
    for (const part of parts) {
      if (entry.name.includes(part)) {
        continue
      }
      if (startsAny(entry.aliasWords, part)) {
        rank = Math.max(rank, 1)
      } else if (startsAny(entry.categoryWords, part)) {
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
