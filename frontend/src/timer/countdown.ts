import { currentMessages } from '@/i18n'

/**
 * A countdown as the server sends it, and what follows from it. The board timer
 * uses it now; timer elements are to use the same. The browser never changes a
 * countdown itself: it shows what the server sent, counted against the
 * server's clock (see `serverClock.ts`).
 */

/** The shortest and the longest time a countdown can be started with, in seconds. */
export const SHORTEST_SECONDS = 5
export const LONGEST_SECONDS = 3 * 60 * 60

export type CountdownState = 'running' | 'paused' | 'ended'

export interface Countdown {
  /** New at every start. */
  run: string
  state: CountdownState
  durationMs: number
  /** When a running countdown ends, in milliseconds of the server's clock; null while paused. */
  endsAt: number | null
  /** What was left when the server sent it. */
  remainingMs: number
}

/**
 * What is left at this moment of the server's clock, never less than nothing,
 * and never more than was left when the server sent it: the browser only
 * knows the server's clock to a few milliseconds, and one that lags would show
 * a 2:00 countdown just started as 2:01.
 */
export function remaining(countdown: Countdown, serverNow: number): number {
  if (countdown.state === 'ended') {
    return 0
  }
  if (countdown.state === 'paused' || countdown.endsAt === null) {
    return Math.max(0, countdown.remainingMs)
  }
  return Math.max(
    0,
    Math.min(countdown.remainingMs, countdown.endsAt - serverNow),
  )
}

/** Whether it ran out by this moment of the server's clock. */
export function hasEnded(countdown: Countdown, serverNow: number): boolean {
  return (
    countdown.state === 'ended' ||
    (countdown.state === 'running' &&
      countdown.endsAt !== null &&
      countdown.endsAt <= serverNow)
  )
}

/** "4:05" or, from an hour, "1:04:05". A started second counts as a whole one. */
export function format(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`
}

/** The same for a screen reader: "4 minutes 5 seconds". */
export function spoken(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000))
  const units = currentMessages().timer.units
  const parts: string[] = []
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours > 0) parts.push(units.hours(hours))
  if (minutes > 0) parts.push(units.minutes(minutes))
  if (seconds > 0 || parts.length === 0) parts.push(units.seconds(seconds))
  return parts.join(' ')
}
