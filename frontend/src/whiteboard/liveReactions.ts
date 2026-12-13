/**
 * Live reactions: emoji somebody sends to everybody on the board, shown for a
 * moment and never stored. The server accepts the same six only.
 */

export const LIVE_EMOJI = ['👍', '❤️', '👏', '😂', '😮', '🎉'] as const

export type LiveEmoji = (typeof LIVE_EMOJI)[number]

export function isLiveEmoji(emoji: string): emoji is LiveEmoji {
  return (LIVE_EMOJI as readonly string[]).includes(emoji)
}

/** How long one is shown, in milliseconds. */
export const LIVE_DURATION = 3200

/** How many are shown at most; the oldest leaves first. */
export const LIVE_MOST = 12

/** How many lanes there are side by side. */
export const LIVE_LANES = 4

export interface LiveReaction {
  /** Unique while the board is open. */
  key: number
  emoji: LiveEmoji
  /** The sender's name, empty for one's own. */
  name: string
  /** An index into the colours of people. */
  color: number
  mine: boolean
  /** Which lane, from the right edge. */
  lane: number
}

/**
 * The lane for the next one: a lane nobody uses, else the one whose newest
 * reaction is the oldest, so that those arriving together stand side by side.
 */
export function freeLane(shown: readonly LiveReaction[]): number {
  const newest = new Map<number, number>()
  for (const reaction of shown) {
    newest.set(
      reaction.lane,
      Math.max(newest.get(reaction.lane) ?? -1, reaction.key),
    )
  }
  let best = 0
  let bestKey = Infinity
  for (let lane = 0; lane < LIVE_LANES; lane++) {
    const key = newest.get(lane) ?? -1
    if (key < bestKey) {
      best = lane
      bestKey = key
    }
  }
  return best
}
