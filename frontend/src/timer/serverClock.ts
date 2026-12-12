/**
 * The server's clock as this browser can know it: the difference to its own
 * clock, measured on the live connection. The server's time leads for every
 * countdown, so that a wrong clock on a computer shows the same as everybody's.
 *
 * Each measurement takes the middle of a ping's round trip as the moment the
 * server answered; of the last five, the one with the shortest round trip is
 * the most exact and wins. Local times come from `performance`, which runs on
 * when the computer's clock is set.
 */

const KEPT = 5

interface Sample {
  offset: number
  roundTrip: number
}

export class ServerClock {
  private samples: Sample[] = []
  private offset = 0
  private readonly localNow: () => number

  constructor(
    localNow: () => number = () => performance.timeOrigin + performance.now(),
  ) {
    this.localNow = localNow
  }

  /** The browser's own time, in milliseconds since 1970, as this clock reads it. */
  local(): number {
    return this.localNow()
  }

  /** The server's time now, in milliseconds since 1970. */
  now(): number {
    return this.localNow() + this.offset
  }

  /**
   * The server said its time. With `sentAt`, the local time a ping went out,
   * the round trip is known; without, the message counts as a rough first value.
   */
  heard(serverNow: number, sentAt?: number) {
    const receivedAt = this.localNow()
    const sample: Sample =
      sentAt === undefined
        ? {
            offset: serverNow - receivedAt,
            roundTrip: Number.POSITIVE_INFINITY,
          }
        : {
            offset: serverNow - (sentAt + receivedAt) / 2,
            roundTrip: Math.max(0, receivedAt - sentAt),
          }
    this.samples = [...this.samples, sample].slice(-KEPT)
    let best = this.samples[0]
    for (const candidate of this.samples) {
      if (candidate.roundTrip <= best.roundTrip) {
        best = candidate
      }
    }
    this.offset = best.offset
  }
}
