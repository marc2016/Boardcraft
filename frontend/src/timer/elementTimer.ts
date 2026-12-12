/**
 * How a timer element runs, as the server sends it: a countdown or a stopwatch.
 * A timer element that was never started or was reset has none.
 */

import { hasEnded, type Countdown } from './countdown'
import type { Stopwatch } from './stopwatch'

export type ElementTimer =
  (Countdown & { mode: 'countdown' }) | (Stopwatch & { mode: 'stopwatch' })

/** Whether it is a countdown that ran out by this moment of the server's clock. A stopwatch never does. */
export function elementTimerEnded(
  timer: ElementTimer | null,
  serverNow: number,
): boolean {
  return (
    timer !== null && timer.mode === 'countdown' && hasEnded(timer, serverNow)
  )
}
