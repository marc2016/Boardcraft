/**
 * Pointers in an answer of the assistant (#346): the model marks the elements
 * an answer is about as `[[<id>|<words>]]`, several as `[[<id>,<id>|<words>]]`.
 * The panel shows the words as a link that leads to the elements.
 */

/** A piece of an answer: plain words, or words that point to elements. */
export type AnswerPart =
  | { kind: 'text'; text: string }
  | { kind: 'pointer'; ids: string[]; text: string }

const ID = '[0-9a-fA-F]{8}(?:-[0-9a-fA-F]{4}){3}-[0-9a-fA-F]{12}'

/** A pointer as it should be, and anything else in double brackets with words after a bar. */
const MARKED = new RegExp(
  `\\[\\[\\s*(${ID}(?:\\s*,\\s*${ID})*)\\s*\\|([^\\[\\]|]*)\\]\\]|\\[\\[[^\\[\\]|]*\\|([^\\[\\]|]*)\\]\\]`,
  'g',
)

/**
 * Splits an answer into words and pointers. A pointer that is not written as
 * agreed shows its words only. While the answer `streams`, a pointer that has
 * begun and not ended is held back, so that no id flickers through the text.
 */
export function answerParts(text: string, streaming = false): AnswerPart[] {
  let shown = text
  if (streaming) {
    const open = shown.lastIndexOf('[[')
    if (open >= 0 && !shown.includes(']]', open)) {
      shown = shown.slice(0, open)
    } else if (shown.endsWith('[')) {
      shown = shown.slice(0, -1)
    }
  }
  const parts: AnswerPart[] = []
  const say = (words: string) => {
    if (words === '') {
      return
    }
    const last = parts.at(-1)
    if (last?.kind === 'text') {
      last.text += words
    } else {
      parts.push({ kind: 'text', text: words })
    }
  }
  let at = 0
  for (const match of shown.matchAll(MARKED)) {
    say(shown.slice(at, match.index))
    at = match.index + match[0].length
    const words = (match[2] ?? match[3] ?? '').trim()
    if (match[1] === undefined || words === '') {
      say(words)
    } else {
      parts.push({
        kind: 'pointer',
        ids: [
          ...new Set(match[1].split(',').map((id) => id.trim().toLowerCase())),
        ],
        text: words,
      })
    }
  }
  // A pointer the answer broke off in shows the words it got to.
  say(shown.slice(at).replace(/\[\[[^[\]|]*\|([^[\]|]*)$/, '$1'))
  return parts
}

/** An answer as plain words, without the marks of its pointers. */
export function plainAnswer(text: string): string {
  return answerParts(text)
    .map((part) => part.text)
    .join('')
}
