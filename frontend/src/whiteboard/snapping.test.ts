import { afterEach, describe, expect, it, vi } from 'vitest'

import { icon, line, note, pen, shape, text } from '@/test/elements'

import type { Box } from './geometry'
import type { BoardElement } from './model'
import {
  readSnapping,
  SNAP_ELEMENTS_KEY,
  SNAP_GRID_KEY,
  snapBox,
  snapPoint,
  snapTargets,
  WHOLE,
  type SnapOptions,
} from './snapping'
import { BoardStore } from './store'

const WINDOW: Box = { x: -5000, y: -5000, w: 10000, h: 10000 }
const BOTH: SnapOptions = { grid: true, elements: true, tolerance: 8 }
const ELEMENTS: SnapOptions = { grid: false, elements: true, tolerance: 8 }
const GRID_ONLY: SnapOptions = { grid: true, elements: false, tolerance: 8 }
const NONE: SnapOptions = { grid: false, elements: false, tolerance: 8 }

function targetsOf(...elements: BoardElement[]) {
  const byId = new Map(elements.map((element) => [element.id, element]))
  return snapTargets(elements, new Set(), WINDOW, (id) => byId.get(id))
}

describe('targets to snap to', () => {
  it('are notes, shapes, text and strokes in the window, with their lines', () => {
    const targets = snapTargets(
      [
        note('n', { x: 0, y: 0, w: 100, h: 60 }),
        shape('s', { x: 200, y: 0 }),
        text('t', { x: 400, y: 0 }),
        pen('p', { points: [0, 300, 100, 300], width: 4 }),
        line('l'),
        note('far', { x: 9000, y: 9000 }),
        note('mine', { x: 0, y: 500 }),
      ],
      new Set(['mine']),
      { x: -100, y: -100, w: 1000, h: 1000 },
      () => undefined,
    )
    expect(targets).toHaveLength(4)
    expect(targets[0]).toMatchObject({ xs: [0, 50, 100], ys: [0, 30, 60] })
  })
})

describe('an icon', () => {
  it('is a target by its box, and a box catches on it', () => {
    const targets = targetsOf(icon('i', { x: 300, y: 100, w: 48, h: 48 }))
    expect(targets[0]).toMatchObject({
      xs: [300, 324, 348],
      ys: [100, 124, 148],
    })
    expect(
      snapBox({ x: 0, y: 104, w: 100, h: 50 }, WHOLE, targets, ELEMENTS).box,
    ).toEqual({ x: 0, y: 100, w: 100, h: 50 })
  })
})

describe('a box that is moved', () => {
  it('catches on the top edge of a neighbour within the tolerance, not beyond it', () => {
    const targets = targetsOf(note('n', { x: 300, y: 100, w: 100, h: 100 }))
    const near = snapBox(
      { x: 0, y: 105, w: 100, h: 50 },
      WHOLE,
      targets,
      ELEMENTS,
    )
    expect(near.box).toEqual({ x: 0, y: 100, w: 100, h: 50 })
    const far = snapBox(
      { x: 0, y: 109, w: 100, h: 50 },
      WHOLE,
      targets,
      ELEMENTS,
    )
    expect(far.box).toEqual({ x: 0, y: 109, w: 100, h: 50 })
    expect(far.guides).toEqual([])
  })

  it('lines up its centre with a centre', () => {
    const targets = targetsOf(shape('s', { x: 0, y: 0, w: 200, h: 80 }))
    const { box } = snapBox(
      { x: 53, y: 300, w: 100, h: 100 },
      WHOLE,
      targets,
      ELEMENTS,
    )
    expect(box.x + box.w / 2).toBe(100)
  })

  it('snaps on both axes at once', () => {
    const targets = targetsOf(
      note('left', { x: 0, y: -400, w: 100, h: 100 }),
      note('below', { x: 400, y: 200, w: 100, h: 100 }),
    )
    const { box, guides } = snapBox(
      { x: 4, y: 197, w: 100, h: 100 },
      WHOLE,
      targets,
      ELEMENTS,
    )
    expect(box).toEqual({ x: 0, y: 200, w: 100, h: 100 })
    expect(guides).toHaveLength(2)
  })

  it('prefers an element to the grid on its axis and uses the grid on the other', () => {
    const targets = targetsOf(note('n', { x: 300, y: 103, w: 100, h: 100 }))
    const { box } = snapBox(
      { x: 13, y: 100, w: 100, h: 50 },
      WHOLE,
      targets,
      BOTH,
    )
    expect(box.y).toBe(103)
    expect(box.x).toBe(24)
  })

  it('rounds its top left corner to the grid, also left of and above the origin', () => {
    expect(
      snapBox({ x: 10, y: 5, w: 30, h: 30 }, WHOLE, [], GRID_ONLY).box,
    ).toEqual({
      x: 0,
      y: 0,
      w: 30,
      h: 30,
    })
    expect(
      snapBox({ x: -37, y: -13, w: 30, h: 30 }, WHOLE, [], GRID_ONLY).box,
    ).toEqual({
      x: -48,
      y: -24,
      w: 30,
      h: 30,
    })
  })

  it('comes back unchanged without guides when snapping is off', () => {
    const targets = targetsOf(note('n', { x: 0, y: 0 }))
    const box = { x: 3, y: 2, w: 100, h: 100 }
    expect(snapBox(box, WHOLE, targets, NONE)).toEqual({ box, guides: [] })
  })
})

describe('a box that is resized', () => {
  it('moves only its dragged edge onto the grid', () => {
    const { box } = snapBox(
      { x: 10, y: 10, w: 87, h: 50 },
      { x: ['end'], y: [] },
      [],
      GRID_ONLY,
    )
    expect(box).toEqual({ x: 10, y: 10, w: 86, h: 50 })
  })

  it('moves its west edge and keeps the east edge where it was', () => {
    const { box } = snapBox(
      { x: 29, y: 0, w: 71, h: 50 },
      { x: ['start'], y: [] },
      [],
      GRID_ONLY,
    )
    expect(box).toEqual({ x: 24, y: 0, w: 76, h: 50 })
  })

  it('lines its bottom edge up with a neighbour', () => {
    const targets = targetsOf(note('n', { x: 300, y: 0, w: 100, h: 160 }))
    const { box } = snapBox(
      { x: 0, y: 0, w: 100, h: 155 },
      { x: [], y: ['end'] },
      targets,
      ELEMENTS,
    )
    expect(box).toEqual({ x: 0, y: 0, w: 100, h: 160 })
  })
})

describe('guide lines', () => {
  it('run along the shared line from the box to the farthest element on it', () => {
    const targets = targetsOf(
      note('near', { x: 0, y: 300, w: 100, h: 100 }),
      note('far', { x: 0, y: 700, w: 60, h: 100 }),
      note('elsewhere', { x: 500, y: 230, w: 100, h: 100 }),
    )
    const { guides } = snapBox(
      { x: 3, y: 0, w: 100, h: 100 },
      WHOLE,
      targets,
      ELEMENTS,
    )
    expect(guides).toEqual([{ x1: 0, y1: 0, x2: 0, y2: 800 }])
  })

  it('are not drawn for the grid', () => {
    expect(
      snapBox({ x: 3, y: 3, w: 10, h: 10 }, WHOLE, [], GRID_ONLY).guides,
    ).toEqual([])
  })
})

describe('a point', () => {
  it('snaps to the grid and to the lines of elements', () => {
    expect(snapPoint({ x: 30, y: 50 }, [], GRID_ONLY).point).toEqual({
      x: 24,
      y: 48,
    })
    const targets = targetsOf(note('n', { x: 100, y: 0, w: 100, h: 100 }))
    expect(snapPoint({ x: 96, y: 500 }, targets, ELEMENTS).point).toEqual({
      x: 100,
      y: 500,
    })
  })
})

describe('the switches', () => {
  afterEach(() => {
    localStorage.clear()
    vi.restoreAllMocks()
  })

  it('are on before anything was chosen', () => {
    expect(readSnapping(SNAP_GRID_KEY)).toBe(true)
    expect(readSnapping(SNAP_ELEMENTS_KEY)).toBe(true)
    const store = new BoardStore()
    expect(store.snapToGrid).toBe(true)
    expect(store.snapToElements).toBe(true)
  })

  it('are remembered on the device', () => {
    const store = new BoardStore()
    store.setSnapToGrid(false)
    expect(localStorage.getItem(SNAP_GRID_KEY)).toBe('off')
    expect(readSnapping(SNAP_GRID_KEY)).toBe(false)
    expect(readSnapping(SNAP_ELEMENTS_KEY)).toBe(true)
    const next = new BoardStore()
    expect(next.snapToGrid).toBe(false)
    expect(next.snapToElements).toBe(true)
    next.setSnapToGrid(true)
    expect(new BoardStore().snapToGrid).toBe(true)
  })

  it('are on, and still hold for the page, without storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('no storage')
    })
    expect(readSnapping(SNAP_ELEMENTS_KEY)).toBe(true)
    const store = new BoardStore()
    store.setSnapToElements(false)
    expect(store.snapToElements).toBe(false)
  })
})
