import { describe, expect, it } from 'vitest'

import { contrast, rgbOf } from './contrast'
import { NOTE_BACK_COLORS, NOTE_COLORS, TEXT_COLOR } from './model'
import { MAX_FOLD, MIN_FOLD, foldSize, noteFlap, notePaper } from './note'

function numbers(path: string): number[][] {
  return [...path.matchAll(/[MLHVA][^MLHVAZ]*/g)].map((part) =>
    part[0].slice(1).trim().split(/\s+/).map(Number),
  )
}

describe('foldSize', () => {
  it('takes about an eighth of the shorter side', () => {
    expect(foldSize(176, 176)).toBe(21)
    expect(foldSize(400, 100)).toBe(12)
  })

  it('stays between its bounds', () => {
    expect(foldSize(40, 40)).toBe(MIN_FOLD)
    expect(foldSize(1000, 800)).toBe(MAX_FOLD)
  })

  it('leaves a tiny note room for its corners', () => {
    expect(foldSize(10, 10)).toBe(5)
  })
})

describe('notePaper', () => {
  it('spans the full rectangle and cuts the bottom-right corner', () => {
    const path = notePaper(10, 20, 100, 80, 12)
    const points = numbers(path)
    const xs = points.flatMap((p) => (p.length === 7 ? [p[5]] : []))
    expect(path).toContain('V88')
    expect(path).toContain('L98 100')
    expect(Math.min(...xs)).toBe(10)
    expect(Math.max(...xs)).toBe(110)
  })
})

describe('noteFlap', () => {
  it('lies inside the note against the cut', () => {
    expect(noteFlap(10, 20, 100, 80, 12)).toBe('M98 100 L98 88 L110 88 Z')
  })

  it('moves the tip toward the fold line as the corner stands up, and away for a shadow', () => {
    expect(noteFlap(10, 20, 100, 80, 12, 0.5)).toBe('M98 100 L101 91 L110 88 Z')
    expect(noteFlap(10, 20, 100, 80, 12, 1.5)).toBe('M98 100 L95 85 L110 88 Z')
  })
})

describe('NOTE_BACK_COLORS', () => {
  it.each(Object.keys(NOTE_COLORS) as (keyof typeof NOTE_COLORS)[])(
    'the back of %s stands out from its front and keeps text readable',
    (color) => {
      const front = rgbOf(NOTE_COLORS[color])
      const back = rgbOf(NOTE_BACK_COLORS[color])
      expect(contrast(front, back)).toBeGreaterThanOrEqual(1.2)
      expect(contrast(back, rgbOf(TEXT_COLOR))).toBeGreaterThanOrEqual(4.5)
    },
  )
})
