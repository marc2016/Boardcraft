import { beforeEach, describe, expect, it } from 'vitest'

import { note, pen, shape } from '@/test/elements'

import {
  drawGroups,
  drawOrder,
  inkOf,
  noteOf,
  owningNote,
  setCarrying,
  settled,
  visibleAt,
  withInk,
  withoutCarried,
} from './ink'
import { inOrder, type BoardElement, type PenElement } from './model'
import { BoardStore } from './store'

/** A note of 100 at 100, 100. */
const yellow = note('yellow', { x: 100, y: 100 })
/** Handwriting inside the yellow note. */
const word = pen('word', { points: [120, 120, 140, 150, 160, 130] })

function sceneOf(elements: readonly BoardElement[]) {
  const byId = new Map(elements.map((element) => [element.id, element]))
  return (id: string) => byId.get(id)
}

function stack(...elements: BoardElement[]): BoardElement[] {
  return inOrder(elements.map((element, index) => ({ ...element, z: index })))
}

const at = (x: number, y: number) => ({ point: { x, y }, tolerance: 4 })

describe('the note a stroke is drawn on', () => {
  it('is the note it is written inside', () => {
    const elements = stack(yellow, word)
    expect(
      owningNote(word, elements, sceneOf(elements), at(120, 120))?.id,
    ).toBe('yellow')
  })

  it('is none when most of the stroke runs off the note', () => {
    const off = pen('off', { points: [150, 150, 250, 150, 300, 150, 350, 150] })
    const elements = stack(yellow, off)
    expect(owningNote(off, elements, sceneOf(elements), at(150, 150))).toBe(
      undefined,
    )
  })

  it('is none when the stroke starts beside the note', () => {
    const into = pen('into', {
      points: [90, 150, 120, 150, 150, 150, 180, 150],
    })
    const elements = stack(yellow, into)
    expect(owningNote(into, elements, sceneOf(elements), at(90, 150))).toBe(
      undefined,
    )
  })

  it('is none when another element lies over the note where it starts', () => {
    const cover = shape('cover', { x: 100, y: 100, w: 50, h: 50 })
    const elements = stack(yellow, cover, word)
    expect(owningNote(word, elements, sceneOf(elements), at(120, 120))).toBe(
      undefined,
    )
  })

  it('is the note when the stroke starts on ink of the note', () => {
    const first = { ...word, data: { ...word.data, note: 'yellow' } }
    const second = pen('second', { points: [140, 150, 170, 170] })
    const elements = stack(yellow, first, second)
    expect(
      owningNote(second, elements, sceneOf(elements), at(140, 150))?.id,
    ).toBe('yellow')
  })

  it('is the topmost of two overlapping notes', () => {
    const pink = note('pink', { x: 110, y: 110, color: 'pink' })
    const elements = stack(yellow, pink, word)
    expect(
      owningNote(word, elements, sceneOf(elements), at(120, 120))?.id,
    ).toBe('pink')
    expect(owningNote(word, elements, sceneOf(elements))?.id).toBe('pink')
  })

  it('is decided again when a stroke is moved on its own', () => {
    const ink = { ...word, data: { ...word.data, note: 'yellow' } }
    const away = { ...ink, data: { ...ink.data, points: [500, 500, 520, 530] } }
    const elements = stack(yellow, away)
    expect(settled(away, elements, sceneOf(elements)).data.note).toBe(undefined)
    const free = pen('free', { points: [120, 120, 130, 130] })
    expect(
      settled(free, stack(yellow, free), sceneOf([yellow])).data.note,
    ).toBe('yellow')
  })
})

describe('the ink of a note', () => {
  const ink = { ...word, data: { ...word.data, note: 'yellow' } } as PenElement

  it('names its note while the note is there', () => {
    expect(noteOf(ink, sceneOf([yellow]))?.id).toBe('yellow')
    expect(noteOf(ink, sceneOf([]))).toBe(undefined)
    // Strokes from before have no note.
    expect(noteOf(word, sceneOf([yellow]))).toBe(undefined)
  })

  it('is listed for its note', () => {
    const elements = stack(yellow, ink, pen('loose'))
    expect(
      inkOf('yellow', elements, sceneOf(elements)).map((e) => e.id),
    ).toEqual(['word'])
  })

  it('comes along with its note and goes only once', () => {
    const elements = stack(yellow, ink, pen('loose'))
    const scene = sceneOf(elements)
    expect(withInk([yellow], elements, scene).map((e) => e.id)).toEqual([
      'yellow',
      'word',
    ])
    expect(withoutCarried([yellow, ink], scene).map((e) => e.id)).toEqual([
      'yellow',
    ])
    expect(withoutCarried([ink], scene).map((e) => e.id)).toEqual(['word'])
  })
})

describe('carrying the ink', () => {
  let store: BoardStore
  const ink = { ...word, data: { ...word.data, note: 'yellow' } } as PenElement

  beforeEach(() => {
    store = new BoardStore()
    store.setRole('editor')
    store.run(() => {
      store.set(yellow)
      store.set(ink)
    })
  })

  it('moves the ink as far as the note moved, in one step', () => {
    store.run(() =>
      setCarrying(store, {
        ...yellow,
        data: { ...yellow.data, x: 150, y: 90 },
      }),
    )
    const points = (store.get('word') as PenElement).data.points
    expect(points).toEqual([170, 110, 190, 140, 210, 120])
    store.undo()
    expect((store.get('word') as PenElement).data.points).toEqual(
      word.data.points,
    )
    expect(store.get('yellow')).toEqual(yellow)
  })

  it('moves the ink by the middle of a note resized among several, at its size', () => {
    store.run(() =>
      setCarrying(store, {
        ...yellow,
        data: { ...yellow.data, x: 100, y: 100, w: 200, h: 100 },
      }),
    )
    const points = (store.get('word') as PenElement).data.points
    expect(points).toEqual([170, 120, 190, 150, 210, 130])
  })

  it('leaves the ink of a note set without it, as when it is resized on its own', () => {
    store.run(() =>
      store.set({ ...yellow, data: { ...yellow.data, x: 50, w: 150 } }),
    )
    expect(store.get('word')).toBe(ink)
  })
})

describe('the order of drawing', () => {
  const ink = { ...word, data: { ...word.data, note: 'yellow' } } as PenElement

  it('puts the ink right above its note, also when the note was brought to the front', () => {
    const cover = shape('cover')
    const elements = stack(ink, cover, yellow)
    expect(drawOrder(elements, sceneOf(elements)).map((e) => e.id)).toEqual([
      'cover',
      'yellow',
      'word',
    ])
  })

  it('keeps an element in front of the note above the ink', () => {
    const cover = shape('cover', { x: 100, y: 100 })
    const elements = stack(yellow, cover, ink)
    expect(drawOrder(elements, sceneOf(elements)).map((e) => e.id)).toEqual([
      'yellow',
      'word',
      'cover',
    ])
    expect(
      visibleAt(elements, { x: 120, y: 120 }, 4, sceneOf(elements))?.id,
    ).toBe('cover')
  })

  it('draws a stroke whose note is gone as a free stroke', () => {
    const elements = stack(ink, shape('cover'))
    const groups = drawGroups(elements, sceneOf(elements))
    expect(groups.map((group) => group.element.id)).toEqual(['word', 'cover'])
    expect(groups.every((group) => group.ink.length === 0)).toBe(true)
  })
})

describe('hitting ink', () => {
  it('hits it only where it is not hidden by the edge of its note', () => {
    const over = pen('over', {
      points: [150, 150, 190, 150, 260, 150],
      note: 'yellow',
    })
    const elements = stack(yellow, over)
    const scene = sceneOf(elements)
    expect(visibleAt(elements, { x: 170, y: 150 }, 2, scene)?.id).toBe('over')
    expect(visibleAt(elements, { x: 240, y: 150 }, 2, scene)).toBe(undefined)
  })
})
