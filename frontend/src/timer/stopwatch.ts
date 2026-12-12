/**
 * A stopwatch as the server sends it, the counterpart of a countdown for timer
 * elements that count up. As with a countdown, the browser never changes it
 * itself: it shows what the server sent, counted against the server's clock.
 */

export interface Stopwatch {
  /** New at every start. */
  run: string
  state: 'running' | 'paused'
  /** When a running stopwatch would have started without its pauses, in milliseconds of the server's clock; null while paused. */
  since: number | null
  /** What it had counted when the server sent it. */
  elapsedMs: number
}

/** What it has counted by this moment of the server's clock, never less than nothing. */
export function elapsed(stopwatch: Stopwatch, serverNow: number): number {
  if (stopwatch.state === 'paused' || stopwatch.since === null) {
    return Math.max(0, stopwatch.elapsedMs)
  }
  return Math.max(0, serverNow - stopwatch.since)
}

/** "4:05" for what has elapsed: a second counts once it is full. */
export function formatElapsed(ms: number): string {
  // `format` rounds a started second up, as a countdown wants; a stopwatch counts full ones.
  const total = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = String(total % 60).padStart(2, '0')
  return hours > 0
    ? `${hours}:${String(minutes).padStart(2, '0')}:${seconds}`
    : `${minutes}:${seconds}`
}
