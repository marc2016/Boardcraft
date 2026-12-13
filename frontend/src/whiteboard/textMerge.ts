/**
 * Merging what two people typed into the same text at the same time. Each
 * side's change against the text both started from is taken as one replaced
 * range, found from the common start and end; changes in different places
 * are both kept, and changes that overlap keep the typed text of both, the
 * own first. It is no full merge of any edits, but it covers people typing in
 * different places of a note, and loses no typed character in the others.
 */

/** One change of a text: `base` from `start` to `end` replaced by `text`. */
interface Change {
  start: number
  end: number
  text: string
}

/** The one range in which `after` differs from `before`. */
export function changeBetween(before: string, after: string): Change {
  let start = 0
  const shorter = Math.min(before.length, after.length)
  while (start < shorter && before[start] === after[start]) {
    start++
  }
  let fromEnd = 0
  while (
    fromEnd < shorter - start &&
    before[before.length - 1 - fromEnd] === after[after.length - 1 - fromEnd]
  ) {
    fromEnd++
  }
  return {
    start,
    end: before.length - fromEnd,
    text: after.slice(start, after.length - fromEnd),
  }
}

/** The text with both changes against `base`: `own` was typed here, `theirs` came from somebody else. */
export function mergeTexts(base: string, own: string, theirs: string): string {
  if (own === theirs || theirs === base) {
    return own
  }
  if (own === base) {
    return theirs
  }
  const mine = changeBetween(base, own)
  const other = changeBetween(base, theirs)
  // Apart, or both typed at the same place: each change where it was made, the own first.
  if (mine.end <= other.start) {
    return (
      base.slice(0, mine.start) +
      mine.text +
      base.slice(mine.end, other.start) +
      other.text +
      base.slice(other.end)
    )
  }
  if (other.end <= mine.start) {
    return (
      base.slice(0, other.start) +
      other.text +
      base.slice(other.end, mine.start) +
      mine.text +
      base.slice(mine.end)
    )
  }
  // Overlapping: what both replaced goes, what both typed stays.
  const start = Math.min(mine.start, other.start)
  const end = Math.max(mine.end, other.end)
  return base.slice(0, start) + mine.text + other.text + base.slice(end)
}

/**
 * Where a caret goes when the text around it changes from `before` to
 * `after`: it keeps its place in the text, so that a change before it moves
 * it along and one after it leaves it.
 */
export function caretAfter(
  before: string,
  after: string,
  caret: number,
): number {
  const change = changeBetween(before, after)
  if (caret <= change.start) {
    return caret
  }
  if (caret >= change.end) {
    return caret + change.text.length - (change.end - change.start)
  }
  return change.start + change.text.length
}
