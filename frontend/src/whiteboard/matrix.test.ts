import { describe, expect, it } from 'vitest'

import { anonymousArea, matrix, note } from '@/test/elements'

import { deleteSelection } from './actions'
import { describeElement } from './reading'
import { moved } from './geometry'
import { setCarrying } from './ink'
import {
  applyTemplate,
  keptInPlace,
  matrixName,
  newMatrixSize,
  placeMatrix,
  quadrantCounts,
  quadrantDrop,
  setCountsShown,
  templateOf,
  templateParts,
  typeMatrixPart,
} from './matrix'
import {
  AXIS_BAND,
  grabsMatrix,
  matrixPartAt,
  quadrantAt,
  quadrantBoxes,
} from './matrixLayout'
import {
  inOrder,
  withColor,
  type BoardElement,
  type MatrixElement,
  type NoteElement,
} from './model'
import { liesIn } from './roomContents'
import type { RoomData } from './model'
import { BoardStore } from './store'

const room = (id: string, data: Partial<RoomData> = {}) =>
  anonymousArea(id, { anonymous: false, label: 'Room', ...data })

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

/** A note of 100 whose middle lies at the point. */
const noteAt = (id: string, x: number, y: number, z = 5): NoteElement => ({
  ...note(id, { x: x - 50, y: y - 50 }),
  z,
})

const scene = (elements: BoardElement[]) => (id: string) =>
  elements.find((element) => element.id === id)

describe('2×2 matrices', () => {
  it('splits the part beside the axes into four quadrants', () => {
    const m = matrix('m')
    expect(quadrantBoxes(m)).toEqual([
      { x: AXIS_BAND, y: 0, w: 500, h: 400 },
      { x: AXIS_BAND + 500, y: 0, w: 500, h: 400 },
      { x: AXIS_BAND, y: 400, w: 500, h: 400 },
      { x: AXIS_BAND + 500, y: 400, w: 500, h: 400 },
    ])
    expect(quadrantAt(m, { x: 100, y: 100 })).toBe(0)
    expect(quadrantAt(m, { x: 900, y: 100 })).toBe(1)
    expect(quadrantAt(m, { x: 100, y: 700 })).toBe(2)
    expect(quadrantAt(m, { x: 900, y: 700 })).toBe(3)
    // The axis bands count to the quadrant beside them.
    expect(quadrantAt(m, { x: 10, y: 830 })).toBe(2)
    expect(quadrantAt(m, { x: 1100, y: 100 })).toBeUndefined()
  })

  it('counts the notes in each quadrant by their middle', () => {
    const m = matrix('m')
    const all = [
      m,
      noteAt('a', 100, 100),
      noteAt('b', 300, 300),
      noteAt('c', 900, 700),
      noteAt('out', 1500, 100),
      // A note half in two quadrants counts where its middle is.
      noteAt('edge', AXIS_BAND + 499, 200),
    ]
    expect(quadrantCounts(m, all, scene(all))).toEqual([3, 0, 0, 1])
  })

  it('carries what lies in it, but no room and no other matrix', () => {
    const m = matrix('m')
    const all = [m, matrix('inner', { x: 100, y: 100, w: 400, h: 300 })]
    expect(liesIn(noteAt('n', 100, 100), m, scene(all))).toBe(true)
    expect(liesIn(all[1], m, scene(all))).toBe(false)
    expect(liesIn(room('r', { x: 100, y: 100 }), m, scene(all))).toBe(false)
    // A matrix lies in a room.
    const r = room('r', { x: -100, y: -100, w: 3000, h: 3000 })
    expect(liesIn(m, r, scene([...all, r]))).toBe(true)
  })

  it('moves what lies in it along, and leaves the rest', () => {
    const store = storeWith(
      matrix('m'),
      noteAt('in', 100, 100),
      noteAt('out', 2000, 100),
    )
    store.run(() => setCarrying(store, moved(store.get('m')!, 200, 50)))
    expect(store.get('in')!.data).toMatchObject({ x: 250, y: 100 })
    expect(store.get('out')!.data).toMatchObject({ x: 1950, y: 50 })
  })

  it('keeps a note in its place among the quadrants when the matrix is resized', () => {
    const before = matrix('m')
    const after: MatrixElement = {
      ...before,
      data: { ...before.data, w: AXIS_BAND + 2000, h: AXIS_BAND + 1600 },
    }
    const n = noteAt('n', AXIS_BAND + 750, 200)
    const next = keptInPlace(n, before, after, scene([before, n]))
    // Half way across the top right quadrant, now twice as wide and high.
    expect(next.data).toMatchObject({ x: AXIS_BAND + 1500 - 50, y: 400 - 50 })
    expect(next.data).toMatchObject({ w: 100, h: 100 })
  })

  it('lies below every element but rooms, whenever it was placed', () => {
    const m = { ...matrix('m'), z: 99 }
    const r = { ...room('r'), z: 100 }
    const n = { ...note('n'), z: 1 }
    expect(inOrder([n, m, r]).map((element) => element.id)).toEqual([
      'r',
      'm',
      'n',
    ])
  })

  it('is grabbed at its axes, its edge and its titles, not inside a quadrant', () => {
    const m = matrix('m')
    expect(grabsMatrix(m, { x: 20, y: 300 }, 4)).toBe(true)
    expect(grabsMatrix(m, { x: 500, y: 830 }, 4)).toBe(true)
    expect(grabsMatrix(m, { x: 1042, y: 300 }, 4)).toBe(true)
    expect(grabsMatrix(m, { x: 200, y: 20 }, 4)).toBe(true)
    expect(grabsMatrix(m, { x: 200, y: 200 }, 4)).toBe(false)
    expect(grabsMatrix(m, { x: 800, y: 600 }, 4)).toBe(false)
    expect(matrixPartAt(m, { x: 800, y: 420 })).toBe('q3')
    expect(matrixPartAt(m, { x: 20, y: 300 })).toBe('y')
    expect(matrixPartAt(m, { x: 500, y: 830 })).toBe('x')
  })

  it('places a new matrix as "Effort / value", its middle at the click', () => {
    const store = storeWith()
    placeMatrix(store, { x: 0, y: 0 })
    const placed = store.selected()[0] as MatrixElement
    const size = newMatrixSize(store.newNoteSize())
    expect(placed.data).toMatchObject({
      x: -size.w / 2,
      y: -size.h / 2,
      xAxis: 'Effort',
      yAxis: 'Value',
    })
    expect(placed.data.quadrants.map((quadrant) => quadrant.title)).toEqual([
      'Quick wins',
      'Big bets',
      'Fill-ins',
      'Time sinks',
    ])
    expect(templateOf(placed)).toBe('effort')
    expect(store.tool).toBe('select')
  })

  it('takes a template in one step and leaves the notes where they are', () => {
    const store = storeWith(matrix('m'), noteAt('n', 100, 100))
    applyTemplate(store, 'm', 'urgent')
    const m = store.get('m') as MatrixElement
    expect(m.data).toMatchObject({ xAxis: 'Urgency', yAxis: 'Importance' })
    expect(m.data.quadrants[1]).toEqual({ title: 'Do now', color: 'red' })
    expect(templateOf(m)).toBe('urgent')
    expect(store.get('n')!.data).toMatchObject({ x: 50, y: 50 })
    store.undo()
    expect((store.get('m') as MatrixElement).data.xAxis).toBe('X')
    expect(templateParts('blank').quadrants).toEqual([
      { title: '' },
      { title: '' },
      { title: '' },
      { title: '' },
    ])
  })

  it('gives the whole matrix one colour from the palette', () => {
    const m = withColor(
      {
        ...matrix('m'),
        data: { ...matrix('m').data, ...templateParts('risk') },
      },
      'teal',
    ) as MatrixElement
    expect(m.data.color).toBe('teal')
    expect(
      m.data.quadrants.every((quadrant) => quadrant.color === undefined),
    ).toBe(true)
  })

  it('hides and shows the counts', () => {
    const store = storeWith(matrix('m'))
    setCountsShown(store, 'm', false)
    expect((store.get('m') as MatrixElement).data.hideCounts).toBe(true)
    setCountsShown(store, 'm', true)
    expect('hideCounts' in store.get('m')!.data).toBe(false)
  })

  it('types the names of its parts on one line', () => {
    const store = storeWith(matrix('m'))
    store.startEditingPart('m', { kind: 'matrix', id: 'q2' })
    typeMatrixPart(store, 'Do\nfirst')
    store.stopEditing()
    expect((store.get('m') as MatrixElement).data.quadrants[2].title).toBe(
      'Do first',
    )
    store.startEditingPart('m', { kind: 'matrix', id: 'x' })
    typeMatrixPart(store, 'Cost')
    store.stopEditing()
    expect((store.get('m') as MatrixElement).data.xAxis).toBe('Cost')
  })

  it('lights up the quadrant that dragged notes are over', () => {
    const store = storeWith(matrix('m'), noteAt('n', 2000, 0))
    expect(quadrantDrop(store, [store.get('n')!], { x: 900, y: 700 })).toEqual(
      quadrantBoxes(store.get('m') as MatrixElement)[3],
    )
    expect(quadrantDrop(store, [store.get('m')!], { x: 900, y: 700 })).toBe(
      null,
    )
  })

  it('leaves the notes on the board when it is deleted', () => {
    const store = storeWith(matrix('m'), noteAt('n', 100, 100))
    store.select(['m'])
    deleteSelection(store)
    expect(store.get('m')).toBeUndefined()
    expect(store.get('n')).toBeDefined()
  })

  it('names its axes and each quadrant with its count for screen readers', () => {
    const m = matrix('m')
    const all = [m, noteAt('a', 100, 100), noteAt('b', 900, 700)]
    expect(matrixName(m, [1, 0, 0, 1])).toBe(
      '2×2 matrix, X across, Y up; top left: A, 1 note; top right: B, 0 notes; bottom left: C, 0 notes; bottom right: D, 1 note',
    )
    expect(describeElement(m, scene(all), new Set(), undefined, all)).toBe(
      matrixName(m, [1, 0, 0, 1]),
    )
  })
})
