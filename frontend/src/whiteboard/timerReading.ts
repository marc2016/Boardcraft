import { currentMessages } from '@/i18n'
import { createContext, useCallback, useSyncExternalStore } from 'react'

import { format, hasEnded, spoken } from '@/timer/countdown'
import type { ElementTimer } from '@/timer/elementTimer'
import { formatElapsed } from '@/timer/stopwatch'
import { useElapsed } from '@/timer/useElapsed'
import { useRemaining } from '@/timer/useRemaining'

import {
  INK_COLORS,
  SHAPE_COLORS,
  TIMER_MODE_NAMES,
  type TimerElement,
} from './model'
import type { BoardStore } from './store'

/**
 * The board whose timers run. Inside a picture of the board there is none, and
 * a timer shows its set time instead of a running clock.
 */
export const LiveTimers = createContext<BoardStore | null>(null)

/** The colour of the end, the red of lines. */
export const TIMER_END_COLOR = INK_COLORS.red.stroke
/** How far everything keeps from the edge of a timer, in units of the board. */
const PADDING = 12
/** The height of the row of buttons at the bottom of a timer, in units of the board. */
export const TIMER_CONTROLS_HEIGHT = 32
/** The corner radius of a timer, the radius of the islands. */
export const TIMER_RADIUS = 12
/** The height of the progress bar of a countdown, in units of the board. */
const BAR = 4
/** Narrower than this, a timer has no room for its icon. */
const ICON_WIDTH = 120
/** How wide a figure is, in font sizes, for figures of equal width. */
const FIGURE = 0.62
/** How wide a letter is on average, in font sizes, to cut a label in time. */
export const LETTER = 0.56

/** The primary blue, for white timers, whose grey outline colour would look switched off. */
const PRIMARY = '#2f5bea'

/** The colour of a timer's icon and progress: the outline colour of its shape colour. */
export function timerAccent(element: TimerElement): string {
  const { color } = element.data
  return color === 'white' ? PRIMARY : SHAPE_COLORS[color].stroke
}

/** Where the parts of a timer lie in its box, in units of the board. */
export function timerLayout(element: TimerElement, time: string) {
  const { x, y, w, h } = element.data
  const labelSize = Math.max(11, Math.min(20, h * 0.13))
  const labelBaseline = y + PADDING + labelSize * 0.9
  const iconSize = w >= ICON_WIDTH ? labelSize * 1.15 : 0
  // The buttons take the bottom row where they fit, the bar lies above them, the time between.
  const controls = h >= 96 ? TIMER_CONTROLS_HEIGHT : 0
  const barY = y + h - (controls > 0 ? controls + 2 : PADDING) - BAR
  const top = labelBaseline + 4
  const bottom = barY - 6
  const timeSize = Math.max(
    10,
    Math.min((bottom - top) * 0.9, (w - 2 * PADDING) / (time.length * FIGURE)),
  )
  return {
    iconSize,
    iconX: x + PADDING - 1,
    iconY: labelBaseline - labelSize * 0.9 - (iconSize - labelSize) / 2,
    labelSize,
    labelBaseline,
    labelX: x + PADDING + (iconSize > 0 ? iconSize + 4 : 0),
    labelRight: x + w - PADDING,
    timeSize,
    // The middle of the free space, with the figures' height centred on it.
    timeBaseline: (top + bottom) / 2 + timeSize * 0.36,
    timeX: x + w / 2,
    bar: { x: x + PADDING, y: barY, w: Math.max(0, w - 2 * PADDING), h: BAR },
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
  /** The share of its time a started countdown has left, from 1 to 0; null for anything else. */
  progress: number | null
}

/** What a timer shows when it does not run: its set time, or 0:00 for a stopwatch. */
export function setReading(element: TimerElement): TimerReading {
  const stopwatch = element.data.mode === 'stopwatch'
  const ms = stopwatch ? 0 : element.data.seconds * 1000
  return {
    status: 'set',
    time: stopwatch ? formatElapsed(0) : format(ms),
    spokenTime: stopwatch
      ? currentMessages().board.timer.notStarted
      : currentMessages().board.timer.setTo(spoken(ms)),
    progress: null,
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
        ? currentMessages().board.timer.timesUp
        : currentMessages().board.timer.left(
            spoken(left),
            countdown.state === 'paused',
          ),
      progress: ended
        ? 0
        : Math.min(1, Math.max(0, left / Math.max(1, countdown.durationMs))),
    }
  }
  return {
    status: stopwatch!.state === 'paused' ? 'paused' : 'running',
    time: formatElapsed(counted),
    spokenTime: currentMessages().board.timer.counted(
      spoken(Math.floor(counted / 1000) * 1000),
      stopwatch!.state === 'paused',
    ),
    progress: null,
  }
}

/** A clock that is never asked: hooks are called the same way with or without a board. */
const NO_CLOCK = { now: () => 0 } as BoardStore['clock']

/** The name of a timer for a screen reader: "Group A, countdown, 4 minutes 5 seconds left". */
export function timerName(element: TimerElement, reading: TimerReading) {
  const label = element.data.label.trim()
  return [
    label === '' ? null : label,
    currentMessages().board.reading.inName(TIMER_MODE_NAMES[element.data.mode]),
    reading.spokenTime,
  ]
    .filter((part) => part !== null)
    .join(', ')
}
