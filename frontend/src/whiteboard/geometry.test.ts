import { describe, expect, it } from 'vitest'

import {
  emoji,
  icon,
  image,
  line,
  note,
  pen,
  shape,
  text,
} from '@/test/elements'

import {
  arrowHead,
  boundsOf,
  boxFrom,
  curvedRoute,
  detachedFrom,
  dockPoint,
  elbowRoute,
  elementAt,
  grownToFitText,
  headShape,
  hits,
  inProportion,
  intersects,
  lineEnds,
  lineLabelLayout,
  linePath,
  moved,
  normalized,
  outlinePoint,
  pathLength,
  pathMiddle,
  resized,
  strokePath,
  hasPressures,
  inkWidth,
  strokeOutline,
  textLayout,
  NOTE_MIN_FONT_SIZE,
  trimmedPath,
  union,
  type Point,
  type RouteEnd,
  type Scene,
  withRotation,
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

describe('docking points', () => {
  it('are the middles of the sides of a rectangle', () => {
    const box = shape('s', { x: 10, y: 20, w: 100, h: 60 })
    expect(dockPoint(box, 'top', nothing)).toEqual({ x: 60, y: 20 })
    expect(dockPoint(box, 'right', nothing)).toEqual({ x: 110, y: 50 })
    expect(dockPoint(box, 'bottom', nothing)).toEqual({ x: 60, y: 80 })
    expect(dockPoint(box, 'left', nothing)).toEqual({ x: 10, y: 50 })
  })

  it('are the tips of an ellipse and a diamond, on their outline', () => {
    for (const kind of ['ellipse', 'diamond'] as const) {
      const round = shape('s', { shape: kind, w: 100, h: 60 })
      const right = dockPoint(round, 'right', nothing)
      expect(right).toEqual({ x: 100, y: 30 })
      expect(outlinePoint(round, { x: 500, y: 30 }, nothing)).toEqual(right)
      expect(dockPoint(round, 'top', nothing)).toEqual({ x: 50, y: 0 })
    }
  })

  it('of a text take its height from its lines', () => {
    const words = text('t', { w: 200, text: 'One\nTwo\nThree' })
    const height = textLayout(words).box.h
    expect(dockPoint(words, 'bottom', nothing)).toEqual({ x: 100, y: height })
    expect(dockPoint(words, 'left', nothing)).toEqual({ x: 0, y: height / 2 })
  })
})

describe('docked lines', () => {
  const a = note('a')
  const b = note('b', { x: 300 })
  const docked = line('l', {
    from: { x: 0, y: 0, element: 'a', side: 'top' },
    to: { x: 0, y: 0, element: 'b', side: 'left' },
  })

  it('stay at the middle of their side while it faces the other end', () => {
    const above = moved(b, 0, -400)
    expect(lineEnds(docked, sceneOf(a, above))).toEqual([
      { x: 50, y: 0 },
      { x: 300, y: -350 },
    ])
    expect(lineEnds(docked, sceneOf(a, moved(above, 0, -100)))[0]).toEqual({
      x: 50,
      y: 0,
    })
  })

  it('switch to the side facing the other end instead of crossing their element', () => {
    // b beside a: a straight line from the top of a would cut through a.
    expect(lineEnds(docked, sceneOf(a, b))).toEqual([
      { x: 100, y: 50 },
      { x: 300, y: 50 },
    ])
    // b left of a: the left side of b turns away from a as well.
    expect(lineEnds(docked, sceneOf(a, moved(b, -600, 0)))).toEqual([
      { x: 0, y: 50 },
      { x: -200, y: 50 },
    ])
    // The line keeps its sides and shows them again once they face each other.
    expect(docked.data.from.side).toBe('top')
    expect(docked.data.to.side).toBe('left')
  })

  it('keep their side while an elbow or curved line can leave it without crossing', () => {
    for (const route of ['elbow', 'curved'] as const) {
      const routed = { ...docked, data: { ...docked.data, route } }
      // b beside a: the line leaves the top and turns towards b.
      expect(lineEnds(routed, sceneOf(a, b))).toEqual([
        { x: 50, y: 0 },
        { x: 300, y: 50 },
      ])
      // b below a: leaving the top would loop around a, so it leaves the bottom.
      expect(lineEnds(routed, sceneOf(a, moved(b, -300, 300)))[0]).toEqual({
        x: 50,
        y: 100,
      })
    }
  })

  it('switch sides on a turned element in its own frame', () => {
    const turned = withRotation(a, 90)
    // Turned a quarter, the top of a faces right, towards b: no switch.
    const [from] = lineEnds(docked, sceneOf(turned, b))
    expect(from.x).toBeCloseTo(100)
    expect(from.y).toBeCloseTo(50)
    // b below: the turned top faces away, the side facing b is shown.
    const [under] = lineEnds(docked, sceneOf(turned, moved(b, -300, 400)))
    expect(under.x).toBeCloseTo(50)
    expect(under.y).toBeCloseTo(100)
  })

  it('follow a resize to the new middle of their side', () => {
    const wider = resized(
      b,
      { x: 300, y: 0, w: 100, h: 100 },
      { x: 300, y: 0, w: 100, h: 300 },
      nothing,
    )
    expect(lineEnds(docked, sceneOf(a, wider))[1]).toEqual({ x: 300, y: 150 })
  })

  it('give a loose end their docking point to aim at', () => {
    const half = line('l', {
      from: { x: 0, y: 0, element: 'a' },
      to: { x: 0, y: 0, element: 'b', side: 'bottom' },
    })
    const [from, to] = lineEnds(half, sceneOf(a, moved(b, 0, -200)))
    expect(to).toEqual({ x: 350, y: -100 })
    // Aimed at (350, -100) from the centre (50, 50): the right side, a quarter of the way down.
    expect(from.x).toBe(100)
    expect(from.y).toBeCloseTo(25)
  })

  it('without a form are straight, with loose ends as before', () => {
    const old = line('l', {
      from: { x: 0, y: 0, element: 'a' },
      to: { x: 0, y: 0, element: 'b' },
    })
    expect(linePath(old, sceneOf(a, b))).toEqual([
      { x: 100, y: 50 },
      { x: 300, y: 50 },
    ])
  })
})

function isOrthogonal(path: Point[]): boolean {
  return path.every(
    (point, index) =>
      index === 0 ||
      point.x === path[index - 1].x ||
      point.y === path[index - 1].y,
  )
}

/** Whether a segment runs through the inside of a box grown by 12. */
function runsThrough(
  path: Point[],
  box: { x: number; y: number; w: number; h: number },
) {
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1]
    const b = path[i]
    if (
      Math.min(a.x, b.x) < box.x + box.w + 12 &&
      Math.max(a.x, b.x) > box.x - 12 &&
      Math.min(a.y, b.y) < box.y + box.h + 12 &&
      Math.max(a.y, b.y) > box.y - 12 &&
      // The stubs at the ends leave the box on purpose.
      i !== 1 &&
      i !== path.length - 1
    ) {
      return true
    }
  }
  return false
}

describe('elbow routes', () => {
  const boxA = { x: 0, y: 0, w: 100, h: 100 }
  const end = (point: Point, side?: RouteEnd['side'], box = boxA): RouteEnd =>
    side === undefined ? { point } : { point, side, box }

  it('run straight between facing sides that line up', () => {
    const boxB = { x: 300, y: 0, w: 100, h: 100 }
    expect(
      elbowRoute(
        end({ x: 100, y: 50 }, 'right'),
        end({ x: 300, y: 50 }, 'left', boxB),
      ),
    ).toEqual([
      { x: 100, y: 50 },
      { x: 300, y: 50 },
    ])
  })

  it('turn twice through the middle between facing sides', () => {
    const boxB = { x: 300, y: 200, w: 100, h: 100 }
    expect(
      elbowRoute(
        end({ x: 100, y: 50 }, 'right'),
        end({ x: 300, y: 250 }, 'left', boxB),
      ),
    ).toEqual([
      { x: 100, y: 50 },
      { x: 200, y: 50 },
      { x: 200, y: 250 },
      { x: 300, y: 250 },
    ])
  })

  it('turn once between sides at right angles', () => {
    const boxB = { x: 300, y: 200, w: 100, h: 100 }
    expect(
      elbowRoute(
        end({ x: 100, y: 50 }, 'right'),
        end({ x: 350, y: 200 }, 'top', boxB),
      ),
    ).toEqual([
      { x: 100, y: 50 },
      { x: 350, y: 50 },
      { x: 350, y: 200 },
    ])
  })

  it('come round into the same side', () => {
    const boxB = { x: 300, y: 200, w: 100, h: 100 }
    const path = elbowRoute(
      end({ x: 100, y: 50 }, 'right'),
      end({ x: 400, y: 250 }, 'right', boxB),
    )
    expect(path[path.length - 2]).toEqual({ x: 424, y: 250 })
    expect(isOrthogonal(path)).toBe(true)
    expect(runsThrough(path, boxA) || runsThrough(path, boxB)).toBe(false)
  })

  it('go round their own element when the other end lies behind it', () => {
    const path = elbowRoute(
      end({ x: 100, y: 50 }, 'right'),
      end({ x: -200, y: 50 }),
    )
    expect(path[1]).toEqual({ x: 124, y: 50 })
    expect(isOrthogonal(path)).toBe(true)
    expect(runsThrough(path, boxA)).toBe(false)
    expect(path[path.length - 1]).toEqual({ x: -200, y: 50 })
  })

  it('turn once towards a free end', () => {
    expect(
      elbowRoute(end({ x: 50, y: 100 }, 'bottom'), end({ x: 300, y: 300 })),
    ).toEqual([
      { x: 50, y: 100 },
      { x: 50, y: 300 },
      { x: 300, y: 300 },
    ])
  })

  it('fall back on the middle when the elements overlap', () => {
    const boxB = { x: 50, y: 50, w: 100, h: 100 }
    const path = elbowRoute(
      end({ x: 100, y: 50 }, 'right'),
      end({ x: 50, y: 100 }, 'left', boxB),
    )
    expect(isOrthogonal(path)).toBe(true)
    expect(path[0]).toEqual({ x: 100, y: 50 })
    expect(path[path.length - 1]).toEqual({ x: 50, y: 100 })
  })
})

describe('elbow lines', () => {
  const a = note('a')
  const b = note('b', { x: 300, y: 200 })
  const elbow = line('l', {
    from: { x: 0, y: 0, element: 'a', side: 'right' },
    to: { x: 0, y: 0, element: 'b', side: 'left' },
    route: 'elbow',
    width: 2,
  })
  const scene = sceneOf(a, b)

  it('have bounds around every segment', () => {
    expect(boundsOf(elbow, scene)).toEqual({ x: 100, y: 50, w: 200, h: 200 })
  })

  it('are hit on their segments and not in the empty corner', () => {
    expect(hits(elbow, { x: 200, y: 150 }, 4, scene)).toBe(true)
    expect(hits(elbow, { x: 150, y: 50 }, 4, scene)).toBe(true)
    expect(hits(elbow, { x: 150, y: 200 }, 4, scene)).toBe(false)
  })

  it('leave a loose element from the side that faces the other end', () => {
    const loose = line('l', {
      from: { x: 0, y: 0, element: 'a' },
      to: { x: 50, y: 500 },
      route: 'elbow',
    })
    expect(linePath(loose, sceneOf(a))[0]).toEqual({ x: 50, y: 100 })
  })

  it('get a free end at their last point when their element is deleted', () => {
    const detached = detachedFrom(elbow, new Set(['b']), scene)
    expect(detached.data.to).toEqual({ x: 300, y: 250 })
  })
})

describe('curved lines', () => {
  const a = note('a')
  const b = note('b', { x: 300, y: 300 })
  const curve = line('l', {
    from: { x: 0, y: 0, element: 'a', side: 'right' },
    to: { x: 0, y: 0, element: 'b', side: 'top' },
    route: 'curved',
  })
  const scene = sceneOf(a, b)

  it('run from docking point to docking point', () => {
    const path = linePath(curve, scene)
    expect(path[0]).toEqual({ x: 100, y: 50 })
    expect(path[path.length - 1]).toEqual({ x: 350, y: 300 })
  })

  it('leave and enter docked ends at a right angle to the side', () => {
    const path = linePath(curve, scene)
    // Out of the right side: to the right, level.
    expect(path[1].x).toBeGreaterThan(path[0].x)
    expect(Math.abs(path[1].y - path[0].y)).toBeLessThan(
      (path[1].x - path[0].x) / 4,
    )
    // Into the top side: downwards, from above.
    const last = path[path.length - 1]
    const before = path[path.length - 2]
    expect(before.y).toBeLessThan(last.y)
    expect(Math.abs(before.x - last.x)).toBeLessThan((last.y - before.y) / 4)
  })

  it('bend between free ends instead of running straight', () => {
    const path = curvedRoute(
      { point: { x: 0, y: 0 } },
      { point: { x: 200, y: 100 } },
    )
    expect(path[1].y).toBeCloseTo(0, 0)
    expect(path[path.length - 2].y).toBeCloseTo(100, 0)
    expect(path[16]).toEqual({ x: 100, y: 50 })
  })

  it('are hit on the curve and not on the chord', () => {
    const path = linePath(curve, scene)
    expect(hits(curve, path[16], 4, scene)).toBe(true)
    expect(hits(curve, { x: 225, y: 175 }, 4, scene)).toBe(false)
  })

  it('stay one point when both ends meet', () => {
    expect(
      curvedRoute({ point: { x: 5, y: 5 } }, { point: { x: 5, y: 5 } }),
    ).toEqual([
      { x: 5, y: 5 },
      { x: 5, y: 5 },
    ])
  })
})

describe('trimming a path', () => {
  const path = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
  ]

  it('measures along every segment', () => {
    expect(pathLength(path)).toBe(20)
  })

  it('cuts both ends along the path, across corners', () => {
    expect(trimmedPath(path, 4, 15)).toEqual([
      { x: 4, y: 0 },
      { x: 5, y: 0 },
    ])
  })

  it('leaves the path whole without cuts', () => {
    expect(trimmedPath(path, 0, 0)).toEqual(path)
  })
})

describe('heads', () => {
  const from = { x: 0, y: 0 }
  const tip = { x: 100, y: 0 }
  const numbers = (d: string) => d.match(/-?[\d.]+(e-?\d+)?/g)!.map(Number)

  it.each(['arrow', 'open', 'circle', 'diamond', 'bar', 'crowfoot'] as const)(
    'draw a %s behind the tip, never beyond it',
    (kind) => {
      const head = headShape(kind, from, tip, 3)
      const xs = numbers(head.d).filter((_, index) => index % 2 === 0)
      expect(Math.max(...xs.filter(Number.isFinite))).toBeLessThanOrEqual(
        100.0001,
      )
      expect(head.inset).toBeGreaterThan(0)
    },
  )

  it('fill the closed kinds and stroke the open ones', () => {
    expect(headShape('arrow', from, tip, 3).filled).toBe(true)
    expect(headShape('circle', from, tip, 3).filled).toBe(true)
    expect(headShape('diamond', from, tip, 3).filled).toBe(true)
    expect(headShape('open', from, tip, 3).filled).toBe(false)
    expect(headShape('bar', from, tip, 3).filled).toBe(false)
    expect(headShape('crowfoot', from, tip, 3).filled).toBe(false)
  })

  it('grow with the width of the line', () => {
    expect(headShape('diamond', from, tip, 6).inset).toBeGreaterThan(
      headShape('diamond', from, tip, 2).inset,
    )
  })

  it("give a crow's foot three prongs that end at the tip", () => {
    const d = headShape('crowfoot', from, tip, 2).d
    expect(d.match(/M/g)).toHaveLength(3)
    const xs = numbers(d).filter((_, index) => index % 2 === 0)
    expect(xs.filter((x) => Math.abs(x - 100) < 0.001)).toHaveLength(3)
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

  it('keeps an icon square when its right side is dragged', () => {
    const alone = icon('i', { x: 10, y: 20, w: 48, h: 48 })
    const box = { x: 10, y: 20, w: 48, h: 48 }
    expect(resized(alone, box, { ...box, w: 96 }, nothing).data).toMatchObject({
      x: 10,
      y: 20,
      w: 96,
      h: 96,
    })
    expect(
      resized(alone, box, { x: 10, y: 20, w: 60, h: 80 }, nothing).data,
    ).toMatchObject({ w: 80, h: 80 })
  })

  it('keeps an icon square and in its place inside a larger selection', () => {
    // A selection of a shape (0..100) and an icon (50..100), made twice as wide.
    const inside = icon('i', { x: 50, y: 50, w: 50, h: 50 })
    const stretched = resized(inside, from, to, nothing).data
    expect(stretched.w).toBe(stretched.h)
    expect(stretched.w).toBe(25)
    // Its centre (75, 75) is mapped like any point: to (150, 37.5).
    expect(stretched.x + stretched.w / 2).toBeCloseTo(150)
    expect(stretched.y + stretched.h / 2).toBeCloseTo(37.5)
  })

  it('never makes an icon smaller than the smallest size', () => {
    const box = { x: 0, y: 0, w: 48, h: 48 }
    const tiny = resized(icon('i'), box, { x: 0, y: 0, w: 2, h: 2 }, nothing)
    expect(tiny.data).toMatchObject({ w: 12, h: 12 })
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

describe('icons', () => {
  it('are hit anywhere in their box and moved like boxes', () => {
    const element = icon('i', { x: 0, y: 0, w: 48, h: 48 })
    expect(hits(element, { x: 24, y: 24 }, 0, nothing)).toBe(true)
    expect(hits(element, { x: 60, y: 24 }, 0, nothing)).toBe(false)
    expect(boundsOf(element, nothing)).toEqual({ x: 0, y: 0, w: 48, h: 48 })
    expect(moved(element, 5, 6).data).toMatchObject({ x: 5, y: 6 })
  })

  it('have docking points in the middle of their sides, which arrows follow', () => {
    const element = icon('i', { x: 100, y: 0, w: 48, h: 48 })
    expect(dockPoint(element, 'left', nothing)).toEqual({ x: 100, y: 24 })
    const arrow = line('a', {
      from: { x: 0, y: 24 },
      to: { x: 100, y: 24, element: 'i', side: 'left' },
    })
    const larger = resized(
      element,
      { x: 100, y: 0, w: 48, h: 48 },
      { x: 100, y: 0, w: 96, h: 96 },
      nothing,
    )
    expect(lineEnds(arrow, sceneOf(larger))[1]).toEqual({ x: 100, y: 48 })
  })
})

describe('emoji', () => {
  it('stay square alone and inside a larger selection', () => {
    const alone = emoji('e', { x: 0, y: 0, w: 64, h: 64 })
    const box = { x: 0, y: 0, w: 64, h: 64 }
    expect(
      resized(alone, box, { x: 0, y: 0, w: 128, h: 74 }, nothing).data,
    ).toMatchObject({ w: 128, h: 128 })
    const inside = resized(
      emoji('e', { x: 50, y: 50, w: 50, h: 50 }),
      { x: 0, y: 0, w: 100, h: 100 },
      { x: 0, y: 0, w: 200, h: 50 },
      nothing,
    ).data
    expect(inside.w).toBe(inside.h)
  })

  it('have docking points in the middle of their sides', () => {
    const element = emoji('e', { x: 0, y: 0, w: 64, h: 64 })
    expect(dockPoint(element, 'right', nothing)).toEqual({ x: 64, y: 32 })
    expect(hits(element, { x: 10, y: 60 }, 0, nothing)).toBe(true)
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

  it('keeps the usual size on a note while the text fits', () => {
    expect(textLayout(note('a', { text: 'Hi' })).fontSize).toBe(16)
  })

  it('sets the text of a full note smaller until it fits', () => {
    const full = note('a', { text: 'word '.repeat(8).trim() })
    const layout = textLayout(full)
    expect(layout.fontSize).toBeLessThan(16)
    expect(layout.fontSize).toBeGreaterThanOrEqual(NOTE_MIN_FONT_SIZE)
    expect(layout.lines.length * layout.fontSize * 1.3).toBeLessThanOrEqual(76)
    expect(grownToFitText(full)).toBe(full)
  })

  it('draws a note made too small elsewhere with smaller text still, rather than spill out', () => {
    const made = note('a', { text: 'word '.repeat(40).trim() })
    const layout = textLayout(made)
    expect(layout.fontSize).toBeLessThan(NOTE_MIN_FONT_SIZE)
    expect(layout.lines.length * layout.fontSize * 1.3).toBeLessThanOrEqual(76)
  })

  it('makes a note higher only when the smallest size does not fit', () => {
    const long = note('a', { text: 'word '.repeat(40).trim() })
    const grown = grownToFitText(long)
    expect(grown.data.h).toBeGreaterThan(100)
    const layout = textLayout(grown)
    expect(layout.fontSize).toBe(NOTE_MIN_FONT_SIZE)
    expect(grown.data.h).toBeGreaterThanOrEqual(
      layout.lines.length * NOTE_MIN_FONT_SIZE * 1.3 + 24,
    )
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

describe('images', () => {
  it('have the bounds of their box and move and resize like a note', () => {
    const picture = image('p', { x: 10, y: 20, w: 200, h: 100 })
    expect(boundsOf(picture, nothing)).toEqual({ x: 10, y: 20, w: 200, h: 100 })
    expect(hits(picture, { x: 100, y: 60 }, 0, nothing)).toBe(true)
    expect(moved(picture, 5, 5).data).toMatchObject({ x: 15, y: 25 })
    expect(
      resized(
        picture,
        { x: 10, y: 20, w: 200, h: 100 },
        { x: 10, y: 20, w: 400, h: 200 },
        nothing,
      ).data,
    ).toMatchObject({ w: 400, h: 200, image: 'img-p' })
  })

  it('take docked and loose ends of lines', () => {
    const picture = image('p', { x: 0, y: 0, w: 200, h: 100 })
    expect(dockPoint(picture, 'right', nothing)).toEqual({ x: 200, y: 50 })
    expect(outlinePoint(picture, { x: 100, y: 500 }, nothing)).toEqual({
      x: 100,
      y: 100,
    })
    const arrow = line('l', {
      from: { x: 0, y: 0, element: 'p', side: 'bottom' },
      to: { x: 100, y: 300 },
    })
    expect(lineEnds(arrow, sceneOf(picture))[0]).toEqual({ x: 100, y: 100 })
  })

  it('keep their proportions at a corner', () => {
    const from = { x: 0, y: 0, w: 200, h: 100 }
    expect(inProportion(from, 'se', { x: 0, y: 0, w: 300, h: 110 })).toEqual({
      x: 0,
      y: 0,
      w: 300,
      h: 150,
    })
    expect(
      inProportion(from, 'nw', { x: 100, y: -20, w: 100, h: 120 }),
    ).toEqual({ x: -40, y: -20, w: 240, h: 120 })
    // At a side, the drag stays as it was.
    const stretched = { x: 0, y: 0, w: 300, h: 100 }
    expect(inProportion(from, 'e', stretched)).toBe(stretched)
  })

  it('take no colour', () => {
    const picture = image('p')
    expect(withColor(picture, 'red')).toBe(picture)
  })
})

describe('labels on lines', () => {
  it('lie halfway along the path, not at the middle of its bounds', () => {
    expect(
      pathMiddle([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 300 },
      ]),
    ).toEqual({ x: 100, y: 100 })
    expect(pathMiddle([{ x: 5, y: 5 }])).toEqual({ x: 5, y: 5 })
  })

  const a = note('a')
  const b = note('b', { x: 300, y: 200 })
  const scene = sceneOf(a, b)
  const ends = {
    from: { x: 0, y: 0, element: 'a', side: 'right' as const },
    to: { x: 0, y: 0, element: 'b', side: 'left' as const },
  }

  it('sit at the middle of straight, elbow and curved lines', () => {
    const straight = line('s', { ...ends, label: 'yes' })
    const elbow = line('e', { ...ends, route: 'elbow', label: 'yes' })
    const curved = line('c', { ...ends, route: 'curved', label: 'yes' })
    expect(lineLabelLayout(straight, scene)!.center).toEqual(
      pathMiddle(linePath(straight, scene)),
    )
    expect(lineLabelLayout(elbow, scene)!.center).toEqual({ x: 200, y: 150 })
    const middle = lineLabelLayout(curved, scene)!.center
    // The curve is symmetric about the middle between the two docking points.
    expect(middle.x).toBeCloseTo(200, 0)
    expect(middle.y).toBeCloseTo(150, 0)
  })

  it('are centred on the middle and hold every line of the text', () => {
    const labelled = line('l', { ...ends, route: 'elbow', label: 'yes\nno' })
    const layout = lineLabelLayout(labelled, scene)!
    expect(layout.lines).toEqual(['yes', 'no'])
    expect(layout.box.x + layout.box.w / 2).toBeCloseTo(200)
    expect(layout.box.y + layout.box.h / 2).toBeCloseTo(150)
    expect(lineLabelLayout(line('n', ends), scene)).toBeNull()
  })

  it('can be clicked and widen the bounds of their line', () => {
    const labelled = line('l', {
      from: { x: 0, y: 0 },
      to: { x: 100, y: 0 },
      label: 'a long label on a short line',
    })
    const box = lineLabelLayout(labelled, scene)!.box
    const inside = { x: box.x + 2, y: box.y + 2 }
    expect(hits(labelled, inside, 0, scene)).toBe(true)
    expect(
      hits(
        line('n', { from: { x: 0, y: 0 }, to: { x: 100, y: 0 } }),
        inside,
        0,
        scene,
      ),
    ).toBe(false)
    const bounds = boundsOf(labelled, scene)
    expect(bounds.y).toBeCloseTo(box.y)
    expect(bounds.h).toBeCloseTo(box.h)
  })
})

describe('strokes with pressure', () => {
  const stroke = {
    points: [0, 0, 50, 0, 100, 0],
    width: 4,
    pressures: [0.1, 0.5, 1],
  }

  it('knows whether a stroke has one pressure for each point', () => {
    expect(hasPressures(stroke)).toBe(true)
    expect(hasPressures({ points: [0, 0, 5, 5] })).toBe(false)
    expect(hasPressures({ points: [0, 0, 5, 5], pressures: [1] })).toBe(false)
  })

  it('is as wide as full pressure draws it', () => {
    expect(inkWidth(stroke)).toBeCloseTo(6.4)
    expect(inkWidth({ points: [0, 0], width: 4 })).toBe(4)
    const box = boundsOf(
      {
        id: 'p',
        type: 'pen',
        z: 0,
        version: 0,
        data: { ...stroke, color: 'ink' },
      },
      () => undefined,
    )
    expect(box.y).toBeCloseTo(-3.2)
    expect(box.h).toBeCloseTo(6.4)
  })

  it('draws a closed outline, wider where pressed harder', () => {
    const path = strokeOutline(stroke.points, stroke.pressures, stroke.width)
    expect(path.startsWith('M')).toBe(true)
    expect(path.endsWith('Z')).toBe(true)
    const ys = [...path.matchAll(/-?\d+(?:\.\d+)?/g)]
      .map((match) => Number(match[0]))
      .filter((_, index) => index % 2 === 1)
    expect(Math.max(...ys)).toBeGreaterThan(2)
    expect(Math.max(...ys)).toBeLessThanOrEqual(3.2)
    // The same stroke gives the same outline, for everybody.
    expect(strokeOutline(stroke.points, stroke.pressures, 4)).toBe(path)
  })

  it('draws a dot for a single point', () => {
    expect(strokeOutline([5, 5], [0.5], 4)).toMatch(/^M.*Z$/)
  })
})

describe('a filled pen stroke', () => {
  const square = (fill?: 'yellow'): BoardElement => ({
    id: 'p',
    type: 'pen',
    z: 0,
    version: 0,
    data: {
      points: [0, 0, 100, 0, 100, 100, 0, 100],
      color: 'ink',
      width: 4,
      ...(fill ? { fill, fillOpacity: 40 as const } : {}),
    },
  })
  const scene = () => undefined

  it('is hit inside its area, also where the stroke is not closed', () => {
    expect(hits(square('yellow'), { x: 50, y: 50 }, 4, scene)).toBe(true)
    expect(hits(square('yellow'), { x: 3, y: 50 }, 0, scene)).toBe(true)
    expect(hits(square('yellow'), { x: 150, y: 50 }, 4, scene)).toBe(false)
  })

  it('without a fill is hit on its line only', () => {
    expect(hits(square(), { x: 50, y: 50 }, 4, scene)).toBe(false)
    expect(hits(square(), { x: 50, y: 1 }, 4, scene)).toBe(true)
  })
})
