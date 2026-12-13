/**
 * The words a search of the picker compares: lower case, without accents, so
 * that "cafe" finds "Café" and "loschen" finds "löschen", split at everything
 * that is not a letter or a digit.
 */

/** Lower case without accents; `ß` becomes `ss`, `ł` becomes `l`. */
export function folded(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFKD')
    .replace(/\p{M}+/gu, '')
    .replace(/ß/g, 'ss')
    .replace(/ł/g, 'l')
    .replace(/[øœæ]/g, (char) => ({ ø: 'o', œ: 'oe', æ: 'ae' })[char] ?? char)
}

export function searchWords(text: string): string[] {
  return folded(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

/** Whether a word of the list starts with the query. */
export function startsAny(list: readonly string[], query: string): boolean {
  return list.some((word) => word.startsWith(query))
}
