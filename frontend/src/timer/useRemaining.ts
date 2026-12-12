import { useEffect, useState } from 'react'

import { hasEnded, remaining, type Countdown } from './countdown'
import type { ServerClock } from './serverClock'

/** A little after the full second, so that the shown second has surely changed. */
const SLACK = 20

/**
 * The time a countdown has left, read anew at each full second and whenever
 * the tab comes to the front: a tab in the background has its timers slowed,
 * and must show the right time at once when it is seen again. `onEnd` is
 * called when this browser's own count reaches the end.
 */
export function useRemaining(
  countdown: Countdown | null,
  clock: ServerClock,
  onEnd?: (run: string) => void,
): number {
  const [, setTick] = useState(0)

  useEffect(() => {
    if (countdown === null || countdown.state !== 'running') {
      return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const next = () => {
      const now = clock.now()
      setTick((tick) => tick + 1)
      if (hasEnded(countdown, now)) {
        onEnd?.(countdown.run)
        return
      }
      const left = remaining(countdown, now)
      timer = setTimeout(next, (left % 1000 || 1000) + SLACK)
    }
    const left = remaining(countdown, clock.now())
    timer = setTimeout(next, left === 0 ? 0 : (left % 1000 || 1000) + SLACK)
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
  }, [countdown, clock, onEnd])

  return countdown === null ? 0 : remaining(countdown, clock.now())
}
