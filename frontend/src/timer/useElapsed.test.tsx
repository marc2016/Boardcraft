import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { ServerClock } from './serverClock'
import type { Stopwatch } from './stopwatch'
import { useElapsed } from './useElapsed'

beforeEach(() => {
  vi.useFakeTimers()
  vi.setSystemTime(1_000_000_000)
  serverClock = new ServerClock(() => Date.now())
})

afterEach(() => {
  vi.useRealTimers()
})

let serverClock: ServerClock

describe('the time elapsed', () => {
  it('goes up every second', () => {
    const stopwatch: Stopwatch = {
      run: 'r1',
      state: 'running',
      since: Date.now(),
      elapsedMs: 0,
    }
    const { result } = renderHook(() => useElapsed(stopwatch, serverClock))
    expect(result.current).toBe(0)

    act(() => vi.advanceTimersByTime(1_100))
    expect(Math.floor(result.current / 1000)).toBe(1)
    act(() => vi.advanceTimersByTime(60_000))
    expect(Math.floor(result.current / 1000)).toBe(61)
  })

  it('stands still while paused', () => {
    const stopwatch: Stopwatch = {
      run: 'r1',
      state: 'paused',
      since: null,
      elapsedMs: 5_000,
    }
    const { result } = renderHook(() => useElapsed(stopwatch, serverClock))
    act(() => vi.advanceTimersByTime(10_000))
    expect(result.current).toBe(5_000)
  })
})
