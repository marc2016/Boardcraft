import { describe, expect, it } from 'vitest'

import { erase, segmentDistance } from './eraser'
import type { PenData } from './model'

function stroke(points: number[], extra: Partial<PenData> = {}): PenData {
  return { points, color: 'ink', width: 2, ...extra }
}

/** A straight stroke from (0, 0) to (100, 0) with a point every 10. */
function line(extra: Partial<PenData> = {}): PenData {
  const points: number[] = []
  for (let x = 0; x <= 100; x += 10) {
    points.push(x, 0)
  }
  return stroke(points, extra)
}

describe('segmentDistance', () => {
  it('is zero for crossing segments', () => {
    expect(
      segmentDistance(
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: -5 },
        { x: 5, y: 5 },
      ),
    ).toBe(0)
  })

  it('measures between parallel segments', () => {
    expect(
      segmentDistance(
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 0, y: 3 },
        { x: 10, y: 3 },
      ),
    ).toBe(3)
  })
})

describe('erase', () => {
  it('leaves a stroke it does not touch', () => {
    expect(erase(line(), { x: 50, y: 30 }, { x: 60, y: 30 }, 5)).toBeNull()
  })

  it('cuts a stroke in two where the eraser crosses it', () => {
    const pieces = erase(line(), { x: 50, y: -20 }, { x: 50, y: 20 }, 5)!
    expect(pieces).toHaveLength(2)
    const [left, right] = pieces
    expect(left.points.slice(0, 2)).toEqual([0, 0])
    expect(right.points.slice(-2)).toEqual([100, 0])
    // Nothing remains within the eraser's reach (radius plus half the width).
    for (const piece of pieces) {
      for (let i = 0; i < piece.points.length; i += 2) {
        expect(Math.abs(piece.points[i] - 50)).toBeGreaterThan(6)
      }
    }
  })

  it('leaves lines without a fill of a filled stroke', () => {
    // A piece would fill another area than the whole stroke did (#426).
    const pieces = erase(
      line({ fill: 'yellow', fillOpacity: 40 }),
      { x: 50, y: -20 },
      { x: 50, y: 20 },
      5,
    )!
    expect(pieces).toHaveLength(2)
    for (const piece of pieces) {
      expect(piece.fill).toBeUndefined()
      expect(piece.fillOpacity).toBeUndefined()
      expect(piece.color).toBe('ink')
    }
  })

  it('cuts off an end', () => {
    const pieces = erase(line(), { x: 100, y: 0 }, { x: 100, y: 0 }, 5)!
    expect(pieces).toHaveLength(1)
    expect(pieces[0].points.slice(0, 2)).toEqual([0, 0])
    expect(pieces[0].points.at(-2)).toBeLessThan(94)
  })

  it('removes a stroke it passes over entirely', () => {
    expect(erase(line(), { x: -10, y: 0 }, { x: 110, y: 0 }, 5)).toEqual([])
  })

  it('removes a dot it touches', () => {
    expect(erase(stroke([5, 5]), { x: 6, y: 6 }, { x: 6, y: 6 }, 5)).toEqual([])
    expect(
      erase(stroke([5, 5]), { x: 30, y: 30 }, { x: 30, y: 30 }, 5),
    ).toBeNull()
  })

  it('cuts a long straight segment only where it is crossed', () => {
    const pieces = erase(
      stroke([0, 0, 200, 0]),
      { x: 100, y: -9 },
      { x: 100, y: 9 },
      4,
    )!
    expect(pieces).toHaveLength(2)
    expect(pieces[0].points.slice(0, 2)).toEqual([0, 0])
    expect(pieces[0].points.at(-2)).toBeGreaterThan(90)
    expect(pieces[1].points.slice(-2)).toEqual([200, 0])
    expect(pieces[1].points[0]).toBeLessThan(110)
  })

  it('drops a piece too small to be seen', () => {
    // Only a sliver of the right end would be left.
    const pieces = erase(
      stroke([0, 0, 10, 0, 10.4, 0]),
      { x: 4, y: 0 },
      { x: 4, y: 0 },
      5,
    )
    expect(pieces).toEqual([])
  })

  it('counts the width of the stroke', () => {
    const wide = line({ width: 16 })
    expect(erase(wide, { x: 50, y: 12 }, { x: 50, y: 12 }, 5)).not.toBeNull()
    expect(erase(line(), { x: 50, y: 12 }, { x: 50, y: 12 }, 5)).toBeNull()
  })

  it('keeps colour, width, highlight, note and other fields', () => {
    const data = {
      ...line({ color: 'red', width: 16, highlight: true, note: 'n' }),
      group: 'g',
    } as PenData
    const pieces = erase(data, { x: 50, y: -30 }, { x: 50, y: 30 }, 5)!
    expect(pieces).toHaveLength(2)
    for (const piece of pieces) {
      expect(piece).toMatchObject({
        color: 'red',
        width: 16,
        highlight: true,
        note: 'n',
        group: 'g',
      })
    }
  })

  it('carries the pressures of a stylus stroke along', () => {
    const data = stroke([0, 0, 100, 0], { pressures: [0, 1] })
    const pieces = erase(data, { x: 50, y: -10 }, { x: 50, y: 10 }, 3)!
    expect(pieces).toHaveLength(2)
    for (const piece of pieces) {
      expect(piece.pressures).toHaveLength(piece.points.length / 2)
      piece.pressures!.forEach((pressure, i) =>
        expect(pressure).toBeCloseTo(piece.points[2 * i] / 100, 2),
      )
    }
  })

  it('leaves strokes without pressures without them', () => {
    const pieces = erase(line(), { x: 50, y: -20 }, { x: 50, y: 20 }, 5)!
    for (const piece of pieces) {
      expect(piece).not.toHaveProperty('pressures')
    }
  })
})
