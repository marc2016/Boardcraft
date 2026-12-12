import { describe, expect, it } from 'vitest'

import { elapsed, formatElapsed, type Stopwatch } from './stopwatch'

const running: Stopwatch = {
  run: 'r',
  state: 'running',
  since: 1_000_000,
  elapsedMs: 0,
}

describe('stopwatch', () => {
  it('counts from when it would have started', () => {
    expect(elapsed(running, 1_000_000)).toBe(0)
    expect(elapsed(running, 1_090_500)).toBe(90_500)
    expect(elapsed(running, 900_000)).toBe(0)
  })

  it('holds while paused', () => {
    const paused: Stopwatch = {
      run: 'r',
      state: 'paused',
      since: null,
      elapsedMs: 61_000,
    }
    expect(elapsed(paused, 5_000_000)).toBe(61_000)
  })

  it('shows full seconds', () => {
    expect(formatElapsed(0)).toBe('0:00')
    expect(formatElapsed(999)).toBe('0:00')
    expect(formatElapsed(61_000)).toBe('1:01')
    expect(formatElapsed(3_725_000)).toBe('1:02:05')
  })
})
