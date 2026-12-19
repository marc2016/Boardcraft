/**
 * The formatting the panel shows in an answer of the assistant (#347): a small,
 * fixed part of Markdown. Headings, lists with one level of nesting, bold,
 * italic and code, and the pointers of #346. Everything else is text as typed:
 * no HTML, no links, no images.
 */
import { answerParts } from './assistantPointers'

/** A run of words within a line. */
export type Inline =
  | { kind: 'text'; text: string }
  | { kind: 'bold' | 'italic'; parts: Inline[] }
  | { kind: 'code'; text: string }
  | { kind: 'pointer'; ids: string[]; text: string }

export interface ListItem {
  parts: Inline[]
  /** The entries one level below this one. */
  items: ListItem[]
  /** Whether those are numbered. */
  ordered: boolean
}

export type Block =
  | { kind: 'heading'; level: 1 | 2 | 3; parts: Inline[] }
  | { kind: 'paragraph'; parts: Inline[] }
  | { kind: 'list'; ordered: boolean; items: ListItem[] }

const SPANS =
  /\*\*(?=\S)([^\n]+?)(?<=\S)\*\*|\*(?=[^\s*])([^\n*]+?)(?<=[^\s*])\*|`([^`\n]+)`|\[\[[^[\]]*\]\]/g

/** The words of a line with what is bold, italic, code or a pointer. */
export function inline(text: string): Inline[] {
  const parts: Inline[] = []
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
  for (const match of text.matchAll(SPANS)) {
    say(text.slice(at, match.index))
    at = match.index + match[0].length
    if (match[1] !== undefined) {
      parts.push({ kind: 'bold', parts: inline(match[1]) })
    } else if (match[2] !== undefined) {
      parts.push({ kind: 'italic', parts: inline(match[2]) })
    } else if (match[3] !== undefined) {
      parts.push({ kind: 'code', text: match[3] })
    } else {
      for (const part of answerParts(match[0])) {
        if (part.kind === 'pointer') {
          parts.push(part)
        } else {
          say(part.text)
        }
      }
    }
  }
  say(text.slice(at))
  return parts
}

const HEADING = /^(#{1,3})\s+(.*)$/
const ITEM = /^(\s*)(?:([-*•])|(\d{1,3})[.)])\s+(.*)$/

/**
 * An answer as blocks. While it `streams`, a pointer that has begun and not
 * ended is held back, as in {@link answerParts}.
 */
export function answerBlocks(text: string, streaming = false): Block[] {
  let shown = text
  if (streaming) {
    const open = shown.lastIndexOf('[[')
    if (open >= 0 && !shown.includes(']]', open)) {
      shown = shown.slice(0, open)
    } else if (shown.endsWith('[')) {
      shown = shown.slice(0, -1)
    }
  }
  const blocks: Block[] = []
  let paragraph: string[] = []
  const endParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ kind: 'paragraph', parts: inline(paragraph.join('\n')) })
      paragraph = []
    }
  }
  for (const line of shown.split('\n')) {
    const heading = HEADING.exec(line)
    const item = ITEM.exec(line)
    if (line.trim() === '') {
      endParagraph()
    } else if (heading !== null) {
      endParagraph()
      blocks.push({
        kind: 'heading',
        level: heading[1].length as 1 | 2 | 3,
        parts: inline(heading[2].replace(/\s+#+\s*$/, '')),
      })
    } else if (item !== null) {
      endParagraph()
      const ordered = item[3] !== undefined
      const entry: ListItem = { parts: inline(item[4]), items: [], ordered }
      const last = blocks.at(-1)
      const list = last?.kind === 'list' ? last : null
      if (list !== null && item[1].length >= 2 && list.items.length > 0) {
        // Indented below an entry: one level down, and no deeper than that.
        const parent = list.items.at(-1)!
        if (parent.items.length === 0) {
          parent.ordered = ordered
        }
        parent.items.push(entry)
      } else if (list !== null && list.ordered === ordered) {
        list.items.push(entry)
      } else {
        blocks.push({ kind: 'list', ordered, items: [entry] })
      }
    } else {
      paragraph.push(line)
    }
  }
  endParagraph()
  return blocks
}

function plain(parts: readonly Inline[]): string {
  return parts
    .map((part) => ('parts' in part ? plain(part.parts) : part.text))
    .join('')
}

/**
 * An answer as plain text, for the clipboard and for a text element on the
 * board: headings as lines of their own, list entries with a mark, pointers as
 * their words.
 */
export function answerAsText(text: string): string {
  const lines: string[] = []
  for (const block of answerBlocks(text)) {
    if (lines.length > 0) {
      lines.push('')
    }
    if (block.kind === 'list') {
      block.items.forEach((item, at) => {
        lines.push(`${block.ordered ? `${at + 1}.` : '•'} ${plain(item.parts)}`)
        item.items.forEach((below, index) =>
          lines.push(
            `   ${item.ordered ? `${index + 1}.` : '–'} ${plain(below.parts)}`,
          ),
        )
      })
    } else {
      lines.push(plain(block.parts))
    }
  }
  return lines.join('\n')
}

/** The longest text a text element takes. */
export const TEXT_ELEMENT_LENGTH = 10_000

/** A text cut to what a text element takes, at the end of a paragraph or line where there is one. */
export function cutForBoard(text: string): { text: string; cut: boolean } {
  if (text.length <= TEXT_ELEMENT_LENGTH) {
    return { text, cut: false }
  }
  const most = text.slice(0, TEXT_ELEMENT_LENGTH)
  const paragraph = most.lastIndexOf('\n\n')
  const line = most.lastIndexOf('\n')
  const end = paragraph > 0 ? paragraph : line > 0 ? line : most.length
  return { text: most.slice(0, end).trimEnd(), cut: true }
}
