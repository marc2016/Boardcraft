/**
 * How the server spins a wheel of fortune (#388), kept apart from the board's
 * code so that the test servers make the same picks. See `wheel.ts`.
 */

import type { WheelData, WheelEntry } from './model'

/** A change of a wheel that only the server makes: a spin, or bringing every entry back. */
export type WheelOp = { op: 'spin' } | { op: 'reset' }

/** How long a spin turns, in milliseconds; the server takes no new spin before. */
export const SPIN_MS = 5000

/** Whether an entry is taken out of the wheel. */
export function isOut(data: WheelData, id: string): boolean {
  return data.once === true && (data.out ?? []).includes(id)
}

/** The entries that a spin may pick now. */
export function candidatesOf(data: WheelData): WheelEntry[] {
  return data.entries.filter((entry) => !isOut(data, entry.id))
}

/** Whether a wheel turns at this time of the server. */
export function isSpinning(data: WheelData, serverNow: number): boolean {
  return data.spin !== undefined && serverNow - data.spin.at < SPIN_MS
}

/**
 * A wheel after a spin or a start over, as the server makes it, or null when
 * nothing changes: a spin while the last one turns, or without entries left.
 * `random` gives numbers from 0 to below 1.
 */
export function withWheelOp(
  data: WheelData,
  op: WheelOp,
  serverNow: number,
  random: () => number = Math.random,
): WheelData | null {
  if (op.op === 'reset') {
    if (data.spin === undefined && data.out === undefined) {
      return null
    }
    const next = { ...data }
    delete next.spin
    delete next.out
    return next
  }
  const candidates = candidatesOf(data)
  if (candidates.length === 0 || isSpinning(data, serverNow)) {
    return null
  }
  const winner =
    candidates[
      Math.min(candidates.length - 1, Math.floor(random() * candidates.length))
    ]
  const next: WheelData = {
    ...data,
    spin: {
      winner: winner.id,
      at: serverNow,
      turns: 4 + Math.min(2, Math.floor(random() * 3)),
      offset: Math.round((0.15 + random() * 0.7) * 1000) / 1000,
    },
  }
  if (data.once === true) {
    next.out = [...(data.out ?? []), winner.id]
  }
  return next
}
