import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Countdown } from './countdown'
import { ServerClock } from './serverClock'
import { useRemaining } from './useRemaining'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(1_000_000_000)
  serverClock = new ServerClock(() => Date.now())
})

afterEach(() => {
  vi.useRealTimers()
})

/** The clock of one open board: the same object on every render. */
let serverClock: ServerClock
const clock = () => serverClock

function running(seconds: number): Countdown {
  return {
    run: 'r1',
    state: 'running',
    durationMs: seconds * 1000,
    endsAt: Date.now() + seconds * 1000,
    remainingMs: seconds * 1000,
  }
}

describe('the time left', () => {
  it('goes down every second and ends once', () => {
    const onEnd = vi.fn()
    const countdown = running(3)
    const { result } = renderHook(() => useRemaining(countdown, clock(), onEnd))
    expect(result.current).toBe(3000)

    act(() => vi.advanceTimersByTime(1_100))
    expect(Math.ceil(result.current / 1000)).toBe(2)
    act(() => vi.advanceTimersByTime(2_000))
    expect(result.current).toBe(0)
    expect(onEnd).toHaveBeenCalledTimes(1)
    expect(onEnd).toHaveBeenCalledWith('r1')
    act(() => vi.advanceTimersByTime(5_000))
    expect(onEnd).toHaveBeenCalledTimes(1)
  })

  it('is right at once when the tab comes to the front', () => {
    const countdown = running(300)
    const { result } = renderHook(() => useRemaining(countdown, clock()))
    // Timers in a background tab are slowed: the time moves on without them.
    vi.setSystemTime(Date.now() + 180_000)

    act(() => {
      document.dispatchEvent(new Event('visibilitychange'))
    })

    expect(result.current).toBe(120_000)
  })

  it('stands still while paused', () => {
    const countdown: Countdown = {
      ...running(300),
      state: 'paused',
      endsAt: null,
      remainingMs: 65_000,
    }
    const { result } = renderHook(() => useRemaining(countdown, clock()))
    act(() => vi.advanceTimersByTime(10_000))
    expect(result.current).toBe(65_000)
  })
})
