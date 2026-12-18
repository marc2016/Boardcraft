import { describe, expect, it } from 'vitest'

import { image, line, meter, note, pen, shape, text } from '@/test/elements'

import type { BoardElement } from './model'
import { describeElement, describeSelection, readingOrder } from './reading'

function sceneOf(...elements: BoardElement[]) {
  return (id: string) => elements.find((element) => element.id === id)
}

describe('the reading order', () => {
  it('goes row by row from the top, and from left to right in each row', () => {
    const elements = [
      note('c', { x: 0, y: 200 }),
      note('b', { x: 150, y: 30 }),
      note('d', { x: -150, y: 210 }),
      note('a', { x: 0, y: 0 }),
    ]
    expect(
      readingOrder(elements, sceneOf(...elements)).map(({ id }) => id),
    ).toEqual(['a', 'b', 'd', 'c'])
  })

  it('starts a new row below the middle of the first element of a row', () => {
    const elements = [
      note('a', { x: 200, y: 0 }),
      note('b', { x: 0, y: 49 }),
      note('c', { x: -100, y: 50 }),
    ]
    expect(
      readingOrder(elements, sceneOf(...elements)).map(({ id }) => id),
    ).toEqual(['b', 'a', 'c'])
  })

  it('places a line by the box around it', () => {
    const elements = [
      note('a', { x: 0, y: 0 }),
      line('l', { from: { x: -100, y: 20 }, to: { x: -20, y: 20 } }),
    ]
    expect(
      readingOrder(elements, sceneOf(...elements)).map(({ id }) => id),
    ).toEqual(['l', 'a'])
  })
})

describe('the words for an element', () => {
  it('name an image by its file', () => {
    expect(
      describeElement(image('p', { name: 'roadmap.png' }), sceneOf()),
    ).toBe('Image “roadmap.png”')
  })

  it('name the kind, the colour and the text on one line', () => {
    const scene = sceneOf()
    expect(
      describeElement(note('a', { text: 'Plan  the\nsprint ' }), scene),
    ).toBe('Yellow sticky note “Plan the sprint”')
    expect(describeElement(note('a', { color: 'blue' }), scene)).toBe(
      'Blue sticky note',
    )
    expect(
      describeElement(
        shape('s', { color: 'teal', shape: 'ellipse', text: 'Idea' }),
        scene,
      ),
    ).toBe('Teal ellipse “Idea”')
    expect(describeElement(shape('s'), scene)).toBe('Black rectangle')
    expect(describeElement(text('t'), scene)).toBe('Text “Hello”')
    expect(describeElement(pen('p', { color: 'red' }), scene)).toBe(
      'Red drawing',
    )
  })

  it('name the elements a line joins, in the direction of its arrow', () => {
    const a = note('a', { text: 'Plan' })
    const b = shape('b', { x: 300, shape: 'diamond', color: 'blue' })
    const scene = sceneOf(a, b)
    const joined = {
      from: { x: 100, y: 50, element: 'a' },
      to: { x: 300, y: 50, element: 'b' },
    }
    expect(describeElement(line('l', joined), scene)).toBe(
      'Arrow from Yellow sticky note “Plan” to Blue diamond',
    )
    expect(
      describeElement(
        line('l', { ...joined, startHead: true, endHead: false }),
        scene,
      ),
    ).toBe('Arrow from Blue diamond to Yellow sticky note “Plan”')
    expect(
      describeElement(line('l', { ...joined, startHead: true }), scene),
    ).toBe('Arrow between Yellow sticky note “Plan” and Blue diamond')
    expect(
      describeElement(line('l', { ...joined, endHead: false }), scene),
    ).toBe('Line from Yellow sticky note “Plan” to Blue diamond')
    expect(describeElement(line('l', { to: joined.to }), scene)).toBe(
      'Arrow to Blue diamond',
    )
    expect(describeElement(line('l'), scene)).toBe('Arrow')
  })

  it('name the label of a line with the elements it joins', () => {
    const a = note('a', { text: 'Start' })
    const b = note('b', { x: 300, text: 'Done' })
    const labelled = line('l', {
      from: { x: 100, y: 50, element: 'a' },
      to: { x: 300, y: 50, element: 'b' },
      label: 'yes\nplease',
    })
    expect(describeElement(labelled, sceneOf(a, b))).toBe(
      'Arrow “yes please” from Yellow sticky note “Start” to Yellow sticky note “Done”',
    )
  })

  it('cut a long text short at the end of a line', () => {
    const long = note('a', { text: 'word '.repeat(20) })
    const words = describeElement(
      line('l', { from: { x: 0, y: 0, element: 'a' } }),
      sceneOf(long),
    )
    expect(words).toBe(
      `Arrow from Yellow sticky note “${'word '.repeat(8).trim()}…”`,
    )
    expect(describeElement(long, sceneOf(long))).toBe(
      `Yellow sticky note “${'word '.repeat(20).trim()}”`,
    )
  })
})

describe('the words for the selection', () => {
  it('name one element and count more', () => {
    const scene = sceneOf()
    expect(describeSelection([], scene)).toBe('Nothing selected')
    expect(describeSelection([note('a', { text: 'Plan' })], scene)).toBe(
      'Yellow sticky note “Plan”, selected',
    )
    expect(describeSelection([note('a'), text('b')], scene)).toBe(
      '2 elements selected',
    )
  })
})

describe('ink on sticky notes in words', () => {
  const card = note('card', { text: 'Plan' })
  const ink = pen('ink', { points: [10, 10, 50, 50], note: 'card' })

  it('reads the note once, without its ink', () => {
    expect(
      readingOrder([ink, card], sceneOf(card, ink)).map(
        (element) => element.id,
      ),
    ).toEqual(['card'])
    // A stroke whose note is gone is read on its own.
    expect(
      readingOrder([ink], sceneOf(ink)).map((element) => element.id),
    ).toEqual(['ink'])
  })

  it('says that a note has a drawing', () => {
    expect(describeElement(card, sceneOf(card, ink), new Set(['card']))).toBe(
      'Yellow sticky note with drawing “Plan”',
    )
    expect(describeSelection([card], sceneOf(card), new Set(['card']))).toBe(
      'Yellow sticky note with drawing “Plan”, selected',
    )
    expect(describeElement(card, sceneOf(card))).toBe(
      'Yellow sticky note “Plan”',
    )
  })
})

describe('the name of a mood meter', () => {
  it('says how many answered and the average', () => {
    const votes = [20, 40, 90].map((value, index) => ({
      key: String(index).repeat(32),
      value,
    }))
    expect(describeElement(meter('m', { votes }), sceneOf())).toBe(
      'Mood meter, anonymous, 3 answers, average 50 of 100',
    )
    expect(describeElement(meter('m', { named: true }), sceneOf())).toBe(
      'Mood meter, with names, 0 answers',
    )
  })
})
