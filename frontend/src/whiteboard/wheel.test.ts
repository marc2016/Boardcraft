import { describe, expect, it } from 'vitest'

import type { WheelData } from './model'
import {
  SPIN_MS,
  candidatesOf,
  entriesFromText,
  restAngle,
  slicesOf,
  spinAngle,
  withAdded,
  withWheelOp,
} from './wheel'

const data = (more: Partial<WheelData> = {}): WheelData => ({
  x: 0,
  y: 0,
  w: 400,
  h: 460,
  entries: [
    { id: 'a', text: 'Ada' },
    { id: 'b', text: 'Bob' },
    { id: 'c', text: 'Cyd' },
    { id: 'd', text: 'Dan' },
  ],
  ...more,
})

const spin = (winner: string, offset = 0.5) => ({
  winner,
  at: 1000,
  turns: 5,
  offset,
})

describe('wheels', () => {
  it('rest with the pointer in the winner’s slice', () => {
    // Four slices of 90°: the third (c) spans 180° to 270° from the top.
    expect(restAngle(data({ spin: spin('c') }))).toBe(135)
    expect(restAngle(data({ spin: spin('a', 0.25) }))).toBe(337.5)
    expect(restAngle(data())).toBe(0)
  })

  it('turn whole turns and stop on their rest', () => {
    expect(spinAngle(20, 135, 5, 0)).toBe(20)
    expect(spinAngle(20, 135, 5, 1)).toBeCloseTo(135)
    expect(spinAngle(20, 135, 5, 0.5)).not.toBeCloseTo(135)
  })

  it('keep the last winner’s slice while it is taken out', () => {
    const once = data({ once: true, out: ['a', 'b'], spin: spin('b') })
    expect(slicesOf(once).map((entry) => entry.id)).toEqual(['b', 'c', 'd'])
    expect(candidatesOf(once).map((entry) => entry.id)).toEqual(['c', 'd'])
    // Without "once", nothing is out.
    expect(candidatesOf({ ...once, once: undefined })).toHaveLength(4)
  })

  it('keep the ids of entries whose text stays when the text is edited', () => {
    const entries = entriesFromText(
      'Bob\n\n  Eve  \nAda\n',
      data().entries.slice(0, 2),
    )
    expect(entries.map((entry) => entry.text)).toEqual(['Bob', 'Eve', 'Ada'])
    expect(entries[0].id).toBe('b')
    expect(entries[2].id).toBe('a')
    expect(entries[1].id).not.toMatch(/^[ab]$/)
  })

  it('add texts that are not on the wheel yet', () => {
    const added = withAdded(data().entries, ['ada', 'Eve', 'Eve', '  '])
    expect(added.map((entry) => entry.text)).toEqual([
      'Ada',
      'Bob',
      'Cyd',
      'Dan',
      'Eve',
    ])
  })

  it('are spun as the server does it', () => {
    const spun = withWheelOp(
      data({ once: true }),
      { op: 'spin' },
      5000,
      () => 0.6,
    )!
    expect(spun.spin).toEqual({ winner: 'c', at: 5000, turns: 5, offset: 0.57 })
    expect(spun.out).toEqual(['c'])
    // Not again while it turns, and not without entries left.
    expect(withWheelOp(spun, { op: 'spin' }, 5000 + SPIN_MS - 1)).toBeNull()
    expect(
      withWheelOp(
        data({ once: true, out: ['a', 'b', 'c', 'd'] }),
        { op: 'spin' },
        0,
      ),
    ).toBeNull()
    const reset = withWheelOp(spun, { op: 'reset' }, 9000)!
    expect(reset).not.toHaveProperty('spin')
    expect(reset).not.toHaveProperty('out')
  })
})
