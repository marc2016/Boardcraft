import { describe, expect, it } from 'vitest'

import { line, note, pen, shape, timer } from '@/test/elements'

import {
  boundsOf,
  dockPoint,
  facingOnBoard,
  frameOf,
  hits,
  outlinePoint,
  resized,
  rotationOf,
  withRotation,
} from './geometry'
import { withLock, type BoardElement } from './model'
import {
  canTurn,
  rotateSelection,
  selectionTurned,
  snappedAngle,
  straightenSelection,
  turnOf,
  turnedAround,
} from './rotation'
import { BoardStore } from './store'

const none = () => undefined

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

function close(actual: { x: number; y: number }, x: number, y: number) {
  expect(actual.x).toBeCloseTo(x, 5)
  expect(actual.y).toBeCloseTo(y, 5)
}

describe('the angle of an element', () => {
  it('is kept within one turn, and missing when upright', () => {
    const plain = shape('s')
    expect(rotationOf(withRotation(plain, 370))).toBe(10)
    expect(rotationOf(withRotation(plain, -90))).toBe(270)
    expect('rotation' in withRotation(withRotation(plain, 30), 360).data).toBe(
      false,
    )
    expect(withRotation(plain, 0)).toBe(plain)
  })

  it('is only taken by the types that turn', () => {
    const clock = timer('t')
    expect(withRotation(clock, 45)).toBe(clock)
    expect(
      rotationOf({ ...clock, data: { ...clock.data, rotation: 45 } }),
    ).toBe(0)
  })

  it('turns the drawing around the centre of the frame', () => {
    const turned = withRotation(shape('s', { x: 0, y: 0, w: 100, h: 50 }), 30)
    expect(turnOf(turned)).toBe('rotate(30 50 25)')
    expect(turnOf(shape('u'))).toBeUndefined()
  })
})

describe('a turned element', () => {
  const bar = withRotation(shape('s', { x: 0, y: 0, w: 200, h: 20 }), 90)

  it('has bounds around its turned corners, and keeps its own frame', () => {
    const bounds = boundsOf(bar, none)
    expect(bounds.x).toBeCloseTo(90)
    expect(bounds.y).toBeCloseTo(-90)
    expect(bounds.w).toBeCloseTo(20)
    expect(bounds.h).toBeCloseTo(200)
    expect(frameOf(bar, none)).toEqual({ x: 0, y: 0, w: 200, h: 20 })
  })

  it('is hit where it is drawn', () => {
    expect(hits(bar, { x: 100, y: -80 }, 0, none)).toBe(true)
    expect(hits(bar, { x: 20, y: 10 }, 0, none)).toBe(false)
  })

  it('docks at its turned sides', () => {
    close(dockPoint(bar, 'right', none), 100, 110)
    close(dockPoint(bar, 'top', none), 110, 10)
    expect(facingOnBoard(bar, 'right')).toBe('bottom')
  })

  it('is met by a line at its turned outline', () => {
    close(outlinePoint(bar, { x: 100, y: 500 }, none), 100, 110)
  })

  it('grows evenly around its centre among others', () => {
    const square = withRotation(shape('q', { x: 0, y: 0, w: 100, h: 100 }), 45)
    const grown = resized(
      square,
      { x: -100, y: -100, w: 300, h: 300 },
      { x: -100, y: -100, w: 600, h: 300 },
      none,
    )
    // The smaller factor wins: it keeps its size; its centre moves with the box.
    expect(grown.data).toMatchObject({ w: 100, h: 100, rotation: 45 })
    expect(grown.data.x + 50).toBeCloseTo(200)
    expect(grown.data.y + 50).toBeCloseTo(50)
  })
})

describe('turning', () => {
  it('snaps near the quarters and steps by 15° with Shift', () => {
    expect(snappedAngle(88, false)).toBe(90)
    expect(snappedAngle(80, false)).toBe(80)
    expect(snappedAngle(-3, false)).toBeCloseTo(0)
    expect(snappedAngle(37, true)).toBe(30)
  })

  it('is offered for turnable elements, strokes and lines, never for lines alone', () => {
    expect(canTurn([note('n'), pen('p'), line('l')])).toBe(true)
    expect(canTurn([line('l')])).toBe(false)
    expect(canTurn([note('n'), timer('t')])).toBe(false)
    expect(canTurn([withLock(note('n'), true)])).toBe(false)
  })

  it('turns elements around a pivot: the turnable ones turn, strokes and free ends turn their points', () => {
    const pivot = { x: 0, y: 0 }
    const box = turnedAround(
      shape('s', { x: 90, y: -10, w: 20, h: 20 }),
      pivot,
      90,
      none,
    )
    expect(box.data).toMatchObject({ x: -10, y: 90, rotation: 90 })
    const stroke = turnedAround(
      pen('p', { points: [10, 0, 20, 0] }),
      pivot,
      90,
      none,
    )
    expect(stroke.data.points).toEqual([0, 10, 0, 20])
    const arrow = turnedAround(
      line('l', {
        from: { x: 10, y: 0 },
        to: { x: 50, y: 50, element: 'n', side: 'left' },
      }),
      pivot,
      90,
      none,
    )
    expect(arrow.data.from).toEqual({ x: 0, y: 10 })
    expect(arrow.data.to).toEqual({ x: 50, y: 50, element: 'n', side: 'left' })
  })

  it('turns a note with its ink by 90°, as one step, and straightens it again', () => {
    const store = storeWith(
      note('n', { x: 0, y: 0, w: 100, h: 100 }),
      pen('p', { points: [60, 50, 90, 50], note: 'n' }),
    )
    store.select(['n'])

    rotateSelection(store, 90)

    expect(rotationOf(store.get('n')!)).toBe(90)
    expect(store.get('p')!.data).toMatchObject({ points: [50, 60, 50, 90] })
    expect(selectionTurned(store)).toBe(true)

    straightenSelection(store)
    expect(rotationOf(store.get('n')!)).toBe(0)
    expect(store.get('p')!.data).toMatchObject({ points: [60, 50, 90, 50] })

    store.undo()
    store.undo()
    expect(rotationOf(store.get('n')!)).toBe(0)
    expect(store.get('p')!.data).toMatchObject({ points: [60, 50, 90, 50] })
  })
})
