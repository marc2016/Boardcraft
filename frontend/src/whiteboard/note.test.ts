import { describe, expect, it } from 'vitest'

import { NOTE_RADIUS, notePaper, noteRadius } from './note'

function numbers(path: string): number[][] {
  return [...path.matchAll(/[MLHVA][^MLHVAZ]*/g)].map((part) =>
    part[0].slice(1).trim().split(/\s+/).map(Number),
  )
}

describe('noteRadius', () => {
  it('rounds the corners as the cards of the board are rounded', () => {
    expect(noteRadius(176, 176)).toBe(NOTE_RADIUS)
  })

  it('keeps a small note in proportion', () => {
    expect(noteRadius(30, 60)).toBe(5)
    expect(noteRadius(0, 0)).toBe(0)
  })
})

describe('notePaper', () => {
  it('spans the full rectangle with all four corners rounded', () => {
    const path = notePaper(10, 20, 100, 80)
    const points = numbers(path)
    const arcs = points.filter((p) => p.length === 7)
    expect(arcs).toHaveLength(4)
    const xs = arcs.map((p) => p[5])
    const ys = arcs.map((p) => p[6])
    expect(Math.min(...xs)).toBe(10)
    expect(Math.max(...xs)).toBe(110)
    expect(Math.min(...ys)).toBe(20)
    expect(Math.max(...ys)).toBe(100)
    expect(path).not.toContain('L')
  })
})
