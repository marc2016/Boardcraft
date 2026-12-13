/**
 * What `icons.mjs` makes of the `meta.json` of `@mdi/svg`, kept apart so that
 * the unit tests can check it against the installed set.
 */

import { iconTranslations } from './iconWords.mjs'

/** Categories whose icons the picker does not offer: logos are marks of others. */
export const HIDDEN_CATEGORIES = ['Brand / Logo']

/**
 * The search index of the picker: the category names, per icon its name, its
 * aliases and the indexes of its categories, sorted by name, and per other
 * language of the app the category names and the words of `iconWords.mjs`.
 */
export function iconIndex(meta) {
  const categories = []
  const icons = []
  for (const icon of [...meta].sort((a, b) => a.name.localeCompare(b.name))) {
    if (
      icon.deprecated ||
      icon.tags.some((tag) => HIDDEN_CATEGORIES.includes(tag))
    ) {
      continue
    }
    const tags = icon.tags.map((tag) => {
      let index = categories.indexOf(tag)
      if (index < 0) {
        index = categories.push(tag) - 1
      }
      return index
    })
    icons.push([icon.name, icon.aliases, tags])
  }
  return { categories, icons, translations: iconTranslations(categories) }
}

/** Every name the server takes: those it took before and those of the set, sorted. */
export function mergedNames(before, meta) {
  const current = new Set(meta.map((icon) => icon.name))
  const gone = before.filter((name) => !current.has(name))
  const names = [...new Set([...before, ...current])].sort()
  return { names, gone }
}
