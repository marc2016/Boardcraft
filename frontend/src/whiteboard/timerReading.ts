import { createContext, useCallback, useSyncExternalStore } from 'react'

import { format, hasEnded, spoken } from '@/timer/countdown'
import type { ElementTimer } from '@/timer/elementTimer'
import { formatElapsed } from '@/timer/stopwatch'
import { useElapsed } from '@/timer/useElapsed'
import { useRemaining } from '@/timer/useRemaining'

import { INK_COLORS, TIMER_MODE_NAMES, type TimerElement } from './model'
import type { BoardStore } from './store'

/**
 * The board whose timers run. Inside a picture of the board there is none, and
 * a timer shows its set time instead of a running clock.
 */
export const LiveTimers = createContext<BoardStore | null>(null)

/** The colour of the end, the red of lines. */
export const TIMER_END_COLOR = INK_COLORS.red.stroke
/** How far everything keeps from the edge of a timer, in units of the board. */
const PADDING = 10
/** The height of the row of buttons at the bottom of a timer, in units of the board. */
export const TIMER_CONTROLS_HEIGHT = 32
/** How wide a figure is, in font sizes, for figures of equal width. */
const FIGURE = 0.62
/** How wide a letter is on average, in font sizes, to cut a label in time. */
export const LETTER = 0.56

/** Where the parts of a timer lie in its box, in units of the board. */
export function timerLayout(element: TimerElement, time: string) {
  const { x, y, w, h } = element.data
  const labelSize = Math.max(11, Math.min(22, h * 0.14))
  const labelBaseline = y + PADDING + labelSize
  // The buttons take the bottom row where they fit; the time the rest.
  const controls = h >= 96 ? TIMER_CONTROLS_HEIGHT : 0
  const top = labelBaseline + 4
  const bottom = y + h - controls - 4
  const timeSize = Math.max(
    10,
    Math.min((bottom - top) * 0.9, (w - 2 * PADDING) / (time.length * FIGURE)),
  )
  return {
    labelSize,
    labelBaseline,
    labelX: x + PADDING,
    labelRight: x + w - PADDING,
    timeSize,
    // The middle of the free space, with the figures' height centred on it.
    timeBaseline: (top + bottom) / 2 + timeSize * 0.36,
    timeX: x + w / 2,
  }
}

/** What a timer shows: running, paused, ended, or set (never started, or reset). */
export type TimerStatus = 'set' | 'running' | 'paused' | 'ended'

export interface TimerReading {
  status: TimerStatus
  /** The time as it is shown, such as "4:05". */
  time: string
  /** The same for a screen reader, such as "4 minutes 5 seconds left". */
  spokenTime: string
}

/** What a timer shows when it does not run: its set time, or 0:00 for a stopwatch. */
export function setReading(element: TimerElement): TimerReading {
  const stopwatch = element.data.mode === 'stopwatch'
  const ms = stopwatch ? 0 : element.data.seconds * 1000
  return {
    status: 'set',
    time: stopwatch ? formatElapsed(0) : format(ms),
    spokenTime: stopwatch ? 'not started' : `set to ${spoken(ms)}`,
  }
}

/** The run of a timer element, from the store, kept up to date. */
export function useElementTimer(
  store: BoardStore | null,
  element: string,
): ElementTimer | null {
  const subscribe = useCallback(
    (listener: () => void) => store?.subscribe(listener) ?? (() => {}),
    [store],
  )
  const read = () => (store === null ? null : store.elementTimerOf(element))
  // A picture of the board is drawn on the server's way, with the same reading.
  return useSyncExternalStore(subscribe, read, read)
}

/**
 * The time of a timer element as it is now, read anew every second while it
 * runs. Its end is passed on to the store, which signals it once.
 */
export function useTimerReading(
  store: BoardStore | null,
  element: TimerElement,
): TimerReading {
  const run = useElementTimer(store, element.id)
  const onEnd = useCallback(
    (ended: string) => store?.elementTimerEnded(element.id, ended),
    [store, element.id],
  )
  const countdown = run?.mode === 'countdown' ? run : null
  const stopwatch = run?.mode === 'stopwatch' ? run : null
  const clock = store?.clock
  const left = useRemaining(countdown, clock ?? NO_CLOCK, onEnd)
  const counted = useElapsed(stopwatch, clock ?? NO_CLOCK)
  if (store === null || run === null) {
    return setReading(element)
  }
  if (countdown !== null) {
    const ended = hasEnded(countdown, store.clock.now())
    return {
      status: ended
        ? 'ended'
        : countdown.state === 'paused'
          ? 'paused'
          : 'running',
      time: format(left),
      spokenTime: ended
        ? "time's up"
        : `${spoken(left)} left${countdown.state === 'paused' ? ', paused' : ''}`,
    }
  }
  return {
    status: stopwatch!.state === 'paused' ? 'paused' : 'running',
    time: formatElapsed(counted),
    spokenTime: `${spoken(Math.floor(counted / 1000) * 1000)}${stopwatch!.state === 'paused' ? ', paused' : ''}`,
  }
}

/** A clock that is never asked: hooks are called the same way with or without a board. */
const NO_CLOCK = { now: () => 0 } as BoardStore['clock']

/** The name of a timer for a screen reader: "Group A, countdown, 4 minutes 5 seconds left". */
export function timerName(element: TimerElement, reading: TimerReading) {
  const label = element.data.label.trim()
  return [
    label === '' ? null : label,
    TIMER_MODE_NAMES[element.data.mode].toLowerCase(),
    reading.spokenTime,
  ]
    .filter((part) => part !== null)
    .join(', ')
}
