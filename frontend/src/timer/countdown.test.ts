import { describe, expect, it } from 'vitest'

import {
  format,
  hasEnded,
  remaining,
  spoken,
  type Countdown,
} from './countdown'

const running: Countdown = {
  run: 'r1',
  state: 'running',
  durationMs: 300_000,
  endsAt: 1_000_300_000,
  remainingMs: 300_000,
}

describe('a countdown', () => {
  it('counts a running countdown against the server clock', () => {
    expect(remaining(running, 1_000_060_000)).toBe(240_000)
    expect(hasEnded(running, 1_000_299_999)).toBe(false)
    expect(hasEnded(running, 1_000_300_000)).toBe(true)
    expect(remaining(running, 1_000_400_000)).toBe(0)
  })

  it('never shows more than the server had left, when this clock lags', () => {
    // The browser reads the server's clock 3 ms late, just after the start.
    expect(remaining(running, 1_000_000_000 - 3)).toBe(300_000)
    expect(format(remaining(running, 1_000_000_000 - 3))).toBe('5:00')
  })

  it('holds a paused countdown', () => {
    const paused: Countdown = {
      ...running,
      state: 'paused',
      endsAt: null,
      remainingMs: 192_000,
    }
    expect(remaining(paused, 5_000_000_000)).toBe(192_000)
    expect(hasEnded(paused, 5_000_000_000)).toBe(false)
  })

  it('has nothing left once ended', () => {
    const ended: Countdown = { ...running, state: 'ended', remainingMs: 0 }
    expect(remaining(ended, 0)).toBe(0)
    expect(hasEnded(ended, 0)).toBe(true)
  })
})

describe('showing the time', () => {
  it('counts a started second as a whole one', () => {
    expect(format(300_000)).toBe('5:00')
    expect(format(299_001)).toBe('5:00')
    expect(format(245_000)).toBe('4:05')
    expect(format(400)).toBe('0:01')
    expect(format(0)).toBe('0:00')
    expect(format(-5)).toBe('0:00')
  })

  it('shows hours from an hour', () => {
    expect(format(3_600_000)).toBe('1:00:00')
    expect(format(3_845_000)).toBe('1:04:05')
    expect(format(10_800_000)).toBe('3:00:00')
  })

  it('says the time in words', () => {
    expect(spoken(245_000)).toBe('4 minutes 5 seconds')
    expect(spoken(60_000)).toBe('1 minute')
    expect(spoken(3_601_000)).toBe('1 hour 1 second')
    expect(spoken(0)).toBe('0 seconds')
  })
})
