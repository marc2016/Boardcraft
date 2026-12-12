import { describe, expect, it } from 'vitest'

import { ServerClock } from './serverClock'

/** A local clock the test moves by hand. */
function localClock(start: number) {
  let time = start
  return {
    read: () => time,
    advance: (ms: number) => {
      time += ms
    },
  }
}

describe('the server clock', () => {
  it('follows the server when the computer clock is two minutes ahead', () => {
    const local = localClock(1_000_120_000)
    const clock = new ServerClock(local.read)

    clock.heard(1_000_000_000)

    expect(clock.now()).toBe(1_000_000_000)
    local.advance(5_000)
    expect(clock.now()).toBe(1_000_005_000)
  })

  it('takes the middle of a round trip as the moment the server answered', () => {
    const local = localClock(2_000_000)
    const clock = new ServerClock(local.read)
    const sentAt = local.read()
    local.advance(200)

    clock.heard(1_000_100, sentAt)

    // The server answered at local 2_000_100, which was 1_000_100 on its clock.
    expect(clock.now()).toBe(1_000_200)
  })

  it('trusts the shortest round trip of the last five', () => {
    const local = localClock(0)
    const clock = new ServerClock(local.read)
    // A quick round trip: exact.
    local.advance(20)
    clock.heard(1_010, 0)
    // A slow one, whose server time lies off by its half: ignored.
    const sentAt = local.read()
    local.advance(4_000)
    clock.heard(5_000 + 1_000, sentAt)

    expect(clock.now() - local.read()).toBe(1_000)
  })

  it('takes a measured round trip over the greeting', () => {
    const local = localClock(10_000)
    const clock = new ServerClock(local.read)
    clock.heard(50_000)
    const sentAt = local.read()
    local.advance(100)
    clock.heard(20_050, sentAt)

    expect(clock.now() - local.read()).toBe(10_000)
  })

  it('reads the browser clock from performance', () => {
    const clock = new ServerClock()
    expect(Math.abs(clock.local() - Date.now())).toBeLessThan(1_000)
  })
})
