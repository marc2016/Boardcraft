/**
 * The drawings of the emoji on a board. The app ships every emoji of Twemoji
 * as a file of its own (see `scripts/emoji.mjs`); a board fetches only the ones
 * it shows, once, and keeps the inside of their SVG here. Components that draw
 * an emoji subscribe, so that they draw it as soon as it has come.
 */

import { useEffect, useSyncExternalStore } from 'react'

/** The version of `@iconify-json/twemoji`; a unit test keeps the two in step. */
export const EMOJI_SET_VERSION = '1.2.5'

/** Where the files of the emoji set lie. */
export const EMOJI_BASE = `${import.meta.env.BASE_URL}assets/emoji/twemoji-${EMOJI_SET_VERSION}/`

/** The size of the square every emoji file is drawn in. */
export const EMOJI_VIEWBOX = '0 0 36 36'

/** The credit the licence of the set asks for. */
export const EMOJI_CREDIT = {
  text: 'Emoji: Twemoji, CC-BY 4.0',
  set: 'https://github.com/jdecked/twemoji',
  licence: 'https://creativecommons.org/licenses/by/4.0/',
}

/**
 * The name of an emoji's file: its code points in lower-case hex, at least
 * four digits each, without U+FE0F (as `scripts/emojiIndex.mjs` names them).
 */
export function emojiKey(emoji: string): string {
  return [...emoji]
    .map((char) => (char.codePointAt(0) ?? 0).toString(16).padStart(4, '0'))
    .filter((hex) => hex !== 'fe0f')
    .join('-')
}

/** A key as the files have it; anything else is not looked up at all. */
function wellFormed(key: string): boolean {
  return /^[0-9a-f]{4,6}(-[0-9a-f]{4,6}){0,9}$/.test(key)
}

export function emojiUrl(emoji: string): string {
  return `${EMOJI_BASE}${emojiKey(emoji)}.svg`
}

/** The inside of an emoji's SVG, or `missing` when the app has no such emoji. */
export type EmojiBody = string | 'missing'

const bodies = new Map<string, EmojiBody>()
const pending = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) {
    listener()
  }
}

/** What lies between the outer `<svg>` tags of a file. */
export function bodyOfSvg(svg: string): string | null {
  const match = /^<svg[^>]*>([\s\S]*)<\/svg>\s*$/.exec(svg.trim())
  return match === null ? null : match[1]
}

/** The body of an emoji if it has been loaded. */
export function emojiBody(emoji: string): EmojiBody | undefined {
  return bodies.get(emoji)
}

function loadOne(emoji: string): Promise<void> {
  const known = pending.get(emoji)
  if (known !== undefined) {
    return known
  }
  const done = (async () => {
    let body: EmojiBody = 'missing'
    if (emoji.length <= 32 && wellFormed(emojiKey(emoji))) {
      try {
        const response = await fetch(emojiUrl(emoji))
        if (response.ok) {
          body = bodyOfSvg(await response.text()) ?? 'missing'
        } else if (response.status !== 404) {
          // Try again later: the connection, not the emoji, may be at fault.
          pending.delete(emoji)
          return
        }
      } catch {
        pending.delete(emoji)
        return
      }
    }
    bodies.set(emoji, body)
    notify()
  })()
  pending.set(emoji, done)
  return done
}

/** Fetches the emoji not loaded yet. Resolves when all of them have come or failed. */
export async function loadEmoji(list: Iterable<string>): Promise<void> {
  await Promise.all([...new Set(list)].map(loadOne))
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The body of an emoji, starting to load it if needed; undefined while it loads. */
export function useEmojiBody(emoji: string): EmojiBody | undefined {
  const body = useSyncExternalStore(subscribe, () => bodies.get(emoji))
  useEffect(() => {
    if (!bodies.has(emoji)) {
      void loadOne(emoji)
    }
  }, [emoji])
  return body
}

/** Forgets every loaded emoji. For tests. */
export function forgetEmoji(): void {
  bodies.clear()
  pending.clear()
}
