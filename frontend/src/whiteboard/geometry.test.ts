import { describe, expect, it } from 'vitest'

import { line, note, pen, shape, text } from '@/test/elements'

import {
  arrowHead,
  boundsOf,
  boxFrom,
  detachedFrom,
  elementAt,
  grownToFitText,
  hits,
  intersects,
  lineEnds,
  moved,
  normalized,
  outlinePoint,
  resized,
  strokePath,
  textLayout,
  union,
  type Scene,
} from './geometry'
import { inOrder, withColor, type BoardElement } from './model'

function sceneOf(...elements: BoardElement[]): Scene {
  const byId = new Map(elements.map((element) => [element.id, element]))
  return (id) => byId.get(id)
}

const nothing: Scene = () => undefined

describe('bounds', () => {
  it('are the box of a note or a shape', () => {
    expect(
      boundsOf(note('a', { x: 10, y: 20, w: 30, h: 40 }), nothing),
    ).toEqual({ x: 10, y: 20, w: 30, h: 40 })
  })

  it('of text follow from its lines', () => {
    const one = boundsOf(text('a', { text: 'Hello' }), nothing)
    const three = boundsOf(text('a', { text: 'One\nTwo\nThree' }), nothing)
    expect(one.h).toBeCloseTo(16 * 1.3)
    expect(three.h).toBeCloseTo(3 * 16 * 1.3)
  })

  it('of a stroke include its width', () => {
    expect(
      boundsOf(pen('a', { points: [10, 10, 50, 30], width: 4 }), nothing),
    ).toEqual({ x: 8, y: 8, w: 44, h: 24 })
  })

  it('of a line span its two ends', () => {
    expect(
      boundsOf(
        line('a', { from: { x: 50, y: 80 }, to: { x: 10, y: 20 } }),
        nothing,
      ),
    ).toEqual({ x: 10, y: 20, w: 40, h: 60 })
  })

  it('can be united and compared', () => {
    expect(union([])).toBeNull()
    expect(
      union([
        { x: 0, y: 0, w: 10, h: 10 },
        { x: 20, y: 5, w: 10, h: 10 },
      ]),
    ).toEqual({ x: 0, y: 0, w: 30, h: 15 })
    expect(
      intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 5, y: 5, w: 10, h: 10 }),
    ).toBe(true)
    expect(
      intersects({ x: 0, y: 0, w: 10, h: 10 }, { x: 11, y: 0, w: 10, h: 10 }),
    ).toBe(false)
    expect(boxFrom({ x: 10, y: 10 }, { x: 0, y: 30 })).toEqual({
      x: 0,
      y: 10,
      w: 10,
      h: 20,
    })
  })
})

describe('where a line meets an outline', () => {
  it('is on the edge of a rectangle', () => {
    expect(outlinePoint(note('a'), { x: 200, y: 50 }, nothing)).toEqual({
      x: 100,
      y: 50,
    })
    expect(outlinePoint(note('a'), { x: 50, y: -300 }, nothing)).toEqual({
      x: 50,
      y: 0,
    })
  })

  it('is on the curve of an ellipse', () => {
    const point = outlinePoint(
      shape('a', { shape: 'ellipse' }),
      { x: 150, y: 150 },
      nothing,
    )
    expect(point.x).toBeCloseTo(50 + 50 / Math.SQRT2)
    expect(point.y).toBeCloseTo(50 + 50 / Math.SQRT2)
  })

  it('is on the side of a diamond', () => {
    expect(
      outlinePoint(
        shape('a', { shape: 'diamond' }),
        { x: 150, y: 150 },
        nothing,
      ),
    ).toEqual({ x: 75, y: 75 })
  })

  it('is the centre when the other end lies inside the element', () => {
    expect(outlinePoint(note('a'), { x: 60, y: 60 }, nothing)).toEqual({
      x: 50,
      y: 50,
    })
  })
})

describe('attached lines', () => {
  const a = note('a')
  const b = note('b', { x: 300 })
  const arrow = line('l', {
    from: { x: 0, y: 0, element: 'a' },
    to: { x: 0, y: 0, element: 'b' },
  })

  it('run between the outlines of the two elements', () => {
    expect(lineEnds(arrow, sceneOf(a, b))).toEqual([
      { x: 100, y: 50 },
      { x: 300, y: 50 },
    ])
  })

  it('follow an element that moves', () => {
    const [from, to] = lineEnds(arrow, sceneOf(a, moved(b, 0, 400)))
    expect(from).toEqual({ x: 87.5, y: 100 })
    expect(to).toEqual({ x: 312.5, y: 400 })
  })

  it('aim at a free end from the outline', () => {
    const half = line('l', {
      from: { x: 0, y: 0, element: 'a' },
      to: { x: 50, y: 300 },
    })
    expect(lineEnds(half, sceneOf(a))).toEqual([
      { x: 50, y: 100 },
      { x: 50, y: 300 },
    ])
  })

  it('fall back on where the end was drawn when the element is gone', () => {
    const lost = line('l', {
      from: { x: 7, y: 8, element: 'gone' },
      to: { x: 90, y: 8 },
    })
    expect(lineEnds(lost, nothing)).toEqual([
      { x: 7, y: 8 },
      { x: 90, y: 8 },
    ])
  })

  it('get a free end where they are drawn when their element is deleted', () => {
    const detached = detachedFrom(arrow, new Set(['b']), sceneOf(a, b))
    expect(detached.data.to).toEqual({ x: 300, y: 50 })
    expect(detached.data.from).toEqual(arrow.data.from)
    expect(detachedFrom(arrow, new Set(['other']), sceneOf(a, b))).toBe(arrow)
  })
})

describe('hitting', () => {
  it('finds a point on a box', () => {
    expect(hits(note('a'), { x: 50, y: 50 }, 4, nothing)).toBe(true)
    expect(hits(note('a'), { x: 150, y: 50 }, 4, nothing)).toBe(false)
  })

  it('finds a point near a stroke', () => {
    const stroke = pen('a', { points: [0, 0, 100, 0, 100, 100], width: 4 })
    expect(hits(stroke, { x: 50, y: 3 }, 4, nothing)).toBe(true)
    expect(hits(stroke, { x: 103, y: 60 }, 4, nothing)).toBe(true)
    expect(hits(stroke, { x: 50, y: 50 }, 4, nothing)).toBe(false)
  })

  it('finds a dot', () => {
    const dot = pen('a', { points: [10, 10], width: 4 })
    expect(hits(dot, { x: 12, y: 11 }, 4, nothing)).toBe(true)
    expect(hits(dot, { x: 30, y: 10 }, 4, nothing)).toBe(false)
  })

  it('finds a point near a line, not in the box around it', () => {
    const diagonal = line('a', { from: { x: 0, y: 0 }, to: { x: 100, y: 100 } })
    expect(hits(diagonal, { x: 50, y: 52 }, 4, nothing)).toBe(true)
    expect(hits(diagonal, { x: 90, y: 10 }, 4, nothing)).toBe(false)
  })

  it('takes the element that lies on top', () => {
    const below = { ...note('below'), z: 1 }
    const above = { ...note('above', { x: 50 }), z: 2 }
    const ordered = inOrder([above, below])
    const scene = sceneOf(below, above)
    expect(elementAt(ordered, { x: 75, y: 50 }, 4, scene)?.id).toBe('above')
    expect(elementAt(ordered, { x: 25, y: 50 }, 4, scene)?.id).toBe('below')
    expect(elementAt(ordered, { x: 400, y: 50 }, 4, scene)).toBeUndefined()
    expect(
      elementAt(ordered, { x: 75, y: 50 }, 4, scene, (e) => e.id !== 'above')
        ?.id,
    ).toBe('below')
  })
})

describe('moving', () => {
  it('shifts a box', () => {
    expect(moved(note('a'), 10, -5).data).toMatchObject({ x: 10, y: -5 })
  })

  it('shifts every point of a stroke', () => {
    expect(
      moved(pen('a', { points: [0, 0, 10, 20] }), 5, 7).data.points,
    ).toEqual([5, 7, 15, 27])
  })

  it('shifts both ends of a line and keeps what they are attached to', () => {
    const shifted = moved(
      line('a', {
        from: { x: 0, y: 0, element: 'x' },
        to: { x: 10, y: 10 },
      }),
      5,
      5,
    )
    expect(shifted.data.from).toEqual({ x: 5, y: 5, element: 'x' })
    expect(shifted.data.to).toEqual({ x: 15, y: 15 })
  })
})

describe('resizing', () => {
  const from = { x: 0, y: 0, w: 100, h: 100 }
  const to = { x: 0, y: 0, w: 200, h: 50 }

  it('turns a box dragged backwards the right way round', () => {
    expect(normalized({ x: 100, y: 100, w: -40, h: -2 })).toEqual({
      x: 60,
      y: 98,
      w: 40,
      h: 12,
    })
  })

  it('stretches a box', () => {
    expect(
      resized(note('a', { x: 50, y: 50, w: 50, h: 50 }), from, to, nothing)
        .data,
    ).toMatchObject({ x: 100, y: 25, w: 100, h: 25 })
  })

  it('never makes a box smaller than the smallest size', () => {
    const tiny = resized(note('a'), from, { x: 0, y: 0, w: 1, h: 1 }, nothing)
    expect(tiny.data.w).toBe(12)
    expect(tiny.data.h).toBe(12)
  })

  it('changes the width of text, whose height follows', () => {
    const wide = resized(text('a', { w: 100 }), from, to, nothing)
    expect(wide.data.w).toBe(200)
    expect(wide.data).not.toHaveProperty('h')
  })

  it('stretches a stroke', () => {
    expect(
      resized(pen('a', { points: [0, 0, 100, 100] }), from, to, nothing).data
        .points,
    ).toEqual([0, 0, 200, 50])
  })

  it('moves the free ends of a line and leaves attached ends alone', () => {
    const a = note('n', { x: -200, y: 0 })
    const arrow = line('a', {
      from: { x: 0, y: 0, element: 'n' },
      to: { x: 100, y: 100 },
    })
    const stretched = resized(arrow, from, to, sceneOf(a))
    expect(stretched.data.from).toEqual(arrow.data.from)
    expect(stretched.data.to).toEqual({ x: 200, y: 50 })
  })
})

describe('text on elements', () => {
  it('is set inside the padding of a note', () => {
    const layout = textLayout(note('a', { text: 'Hi' }))
    expect(layout.box).toEqual({ x: 12, y: 12, w: 76, h: 76 })
    expect(layout.lines).toEqual(['Hi'])
  })

  it('gets less room in a round shape', () => {
    const round = textLayout(shape('a', { shape: 'ellipse', w: 200, h: 200 }))
    expect(round.box.w).toBeCloseTo(200 * 0.72 - 24)
    expect(round.box.x).toBeCloseTo((200 - round.box.w) / 2)
  })

  it('makes a note higher when it does not fit', () => {
    const long = note('a', { text: 'word '.repeat(40).trim() })
    const grown = grownToFitText(long)
    expect(grown.data.h).toBeGreaterThan(100)
    const lines = textLayout(grown).lines.length
    expect(grown.data.h).toBeGreaterThanOrEqual(lines * 16 * 1.3 + 24)
  })

  it('leaves a note alone when its text fits', () => {
    const short = note('a', { text: 'Hi' })
    expect(grownToFitText(short)).toBe(short)
    const empty = note('a', { h: 12 })
    expect(grownToFitText(empty)).toBe(empty)
    const stroke = pen('p')
    expect(grownToFitText(stroke)).toBe(stroke)
  })
})

describe('paths', () => {
  it('draw a dot as a line of no length', () => {
    expect(strokePath([5, 6])).toBe('M5 6L5 6')
  })

  it('run smoothly through the points of a stroke', () => {
    expect(strokePath([0, 0, 10, 0, 20, 10])).toBe('M0 0Q10 0 15 5L20 10')
  })

  it('give an arrowhead three corners, the first at the tip', () => {
    const corners = arrowHead({ x: 0, y: 0 }, { x: 100, y: 0 }, 2).split(' ')
    expect(corners).toHaveLength(3)
    expect(corners[0]).toBe('100,0')
    const [x1, y1] = corners[1].split(',').map(Number)
    const [x2, y2] = corners[2].split(',').map(Number)
    expect(x1).toBeLessThan(100)
    expect(x1).toBeCloseTo(x2)
    expect(y1).toBeCloseTo(-y2)
  })
})

describe('the model', () => {
  it('orders elements the same for everybody', () => {
    const ordered = inOrder([
      { ...note('b'), z: 2 },
      { ...note('c'), z: 1 },
      { ...note('a'), z: 2 },
    ])
    expect(ordered.map((element) => element.id)).toEqual(['c', 'a', 'b'])
  })

  it('gives an element only a colour of its kind', () => {
    expect(withColor(note('a'), 'pink').data).toMatchObject({ color: 'pink' })
    const same = note('a')
    expect(withColor(same, 'ink')).toBe(same)
    expect(withColor(pen('p'), 'red').data).toMatchObject({ color: 'red' })
  })
})
