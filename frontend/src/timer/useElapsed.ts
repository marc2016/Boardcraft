import { useEffect, useState } from 'react'

import type { ServerClock } from './serverClock'
import { elapsed, type Stopwatch } from './stopwatch'

/** A little after the full second, so that the shown second has surely changed. */
const SLACK = 20

/**
 * The time a stopwatch has counted, read anew at each full second and whenever
 * the tab comes to the front, like `useRemaining` for a countdown.
 */
export function useElapsed(
  stopwatch: Stopwatch | null,
  clock: ServerClock,
): number {
  const [, setTick] = useState(0)

  useEffect(() => {
    if (stopwatch === null || stopwatch.state !== 'running') {
      return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const wait = () => 1000 - (elapsed(stopwatch, clock.now()) % 1000) + SLACK
    const next = () => {
      setTick((tick) => tick + 1)
      timer = setTimeout(next, wait())
    }
    timer = setTimeout(next, wait())
    const seen = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timer)
        next()
      }
    }
    document.addEventListener('visibilitychange', seen)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', seen)
    }
  }, [stopwatch, clock])

  return stopwatch === null ? 0 : elapsed(stopwatch, clock.now())
}
