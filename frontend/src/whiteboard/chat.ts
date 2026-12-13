/**
 * The chat of a board (#241): short messages of the people on it, members and
 * guests. They are kept by the server apart from the elements and are not part
 * of the history of the board: a message is written and deleted, not undone.
 */

import { translated } from '@/i18n'

/** The longest message, in characters, as the server allows it. */
export const CHAT_LENGTH = 1000

/** One message, as the server has it. */
export interface ChatMessage {
  id: string
  /** The account or guest who wrote it; null once a guest is gone. */
  writer: string | null
  name: string
  guest: boolean
  text: string
  /** When it was written, in the server's milliseconds since 1970. */
  at: number
}

/** What the server's refusals of chat messages mean, in words. */
export const CHAT_REFUSALS: Record<string, string> = translated(
  (texts) => texts.chat.refusals,
)

/** In the order the server keeps them: by time, then by id. */
export function byTime(a: ChatMessage, b: ChatMessage): number {
  return a.at - b.at || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
}

/** The messages of both lists once, each by id, in order; the second wins. */
export function mergeMessages(
  known: readonly ChatMessage[],
  arriving: readonly ChatMessage[],
): ChatMessage[] {
  const byId = new Map(known.map((message) => [message.id, message]))
  for (const message of arriving) {
    byId.set(message.id, message)
  }
  return [...byId.values()].sort(byTime)
}

/** Messages from the same writer within this time are shown under one name. */
export const GROUP_WITHIN = 5 * 60_000

/** Whether a message continues the one before it: same writer, a few minutes apart. */
export function continues(
  message: ChatMessage,
  before: ChatMessage | undefined,
): boolean {
  return (
    before !== undefined &&
    message.writer !== null &&
    message.writer === before.writer &&
    message.name === before.name &&
    message.at - before.at < GROUP_WITHIN
  )
}

/** A piece of a message: plain text, or a web address to show as a link. */
export type ChatPart = { text: string; href?: string }

const LINK = /https?:\/\/[^\s<>"]+/g

/** Punctuation that ends a sentence rather than the address. */
const TRAILING = /[.,;:!?)\]}'"]+$/

/** Splits a message into text and links; only http and https become links. */
export function chatParts(text: string): ChatPart[] {
  const parts: ChatPart[] = []
  let from = 0
  for (const match of text.matchAll(LINK)) {
    const trailing = TRAILING.exec(match[0])?.[0] ?? ''
    const address = match[0].slice(0, match[0].length - trailing.length)
    const start = match.index
    if (start > from) {
      parts.push({ text: text.slice(from, start) })
    }
    // "https://" alone is no address.
    parts.push(
      /^https?:\/\/./.test(address)
        ? { text: address, href: address }
        : { text: address },
    )
    from = start + address.length
  }
  if (from < text.length) {
    parts.push({ text: text.slice(from) })
  }
  return parts
}

/** Whether this message was written by the person, a member or a guest. */
export function isMine(
  message: ChatMessage,
  me: { accountId: string } | null,
): boolean {
  return (
    me !== null &&
    message.writer !== null &&
    (me.accountId === message.writer ||
      me.accountId === `guest:${message.writer}`)
  )
}

/** The badge of a count: up to 99, then "99+". */
export function badge(count: number): string {
  return count > 99 ? '99+' : String(count)
}

const READ_KEY = 'boardcraft.board.chat.'

/** Until when the chat of a board was read on this device, in the server's milliseconds, or null. */
export function readMark(board: string): number | null {
  try {
    const value = Number(localStorage.getItem(READ_KEY + board))
    return Number.isFinite(value) && value > 0 ? value : null
  } catch {
    return null
  }
}

/** Notes that the chat of a board was read until this time. */
export function storeReadMark(board: string, at: number) {
  try {
    if ((readMark(board) ?? 0) < at) {
      localStorage.setItem(READ_KEY + board, String(at))
    }
  } catch {
    // Without storage the count starts again next time.
  }
}
