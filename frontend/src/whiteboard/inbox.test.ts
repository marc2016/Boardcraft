import { describe, expect, it } from 'vitest'

import { durationName, INBOX_MIN, INBOX_SIZE, timeLeft } from './inbox'

describe('note inboxes', () => {
  it('say how long they stay open', () => {
    const now = 1_000_000
    expect(timeLeft(now + 30 * 60_000 - 800, now)).toBe('30 min left')
    expect(timeLeft(now + 112 * 60_000, now)).toBe('1 h 52 min left')
    expect(timeLeft(now + 120 * 60_000, now)).toBe('2 h left')
    expect(timeLeft(now + 20_000, now)).toBe('less than a minute left')
  })

  it('name the durations they can be opened for', () => {
    expect([30, 120, 1440].map((m) => durationName(m as 30))).toEqual([
      '30 min',
      '2 h',
      '1 day',
    ])
  })

  it('have the sizes of the grid on the server', () => {
    expect(INBOX_SIZE).toEqual({ w: 752, h: 568 })
    expect(INBOX_MIN).toEqual({ w: 384, h: 384 })
  })
})
