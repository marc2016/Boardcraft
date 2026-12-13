import { describe, expect, it } from 'vitest'

import { image, line, note, pen } from '@/test/elements'

import {
  ELEMENTS_TYPE,
  pastedElements,
  plainTextOf,
  readCopied,
  readCopiedFrom,
  writeCopied,
  type CopiedElements,
} from './clipboard'
import type { BoardElement, LineElement } from './model'

const scene = () => undefined

describe('pasting copied elements', () => {
  const a = note('a', { x: 0, y: 0, w: 100, h: 100, text: 'A', locked: true })
  const b = note('b', { x: 300, y: 0, w: 100, h: 100, text: 'B' })
  const both = line('l', {
    from: { x: 100, y: 50, element: 'a', side: 'right' },
    to: { x: 300, y: 50, element: 'b', side: 'left' },
  })
  const half = line('h', {
    from: { x: 100, y: 50, element: 'a', side: 'right' },
    to: { x: 200, y: 300, element: 'gone', side: 'top' },
  })

  it('gets new ids, is centred at the point, keeps lines between copies and frees the others', () => {
    const pasted = pastedElements(
      [a, b, both, half],
      { x: 1200, y: 1050 },
      10,
      scene,
      null,
    )
    const ids = pasted.map((element) => element.id)
    expect(ids).not.toContain('a')
    const [copyA, copyB, copyLine, copyHalf] = pasted as [
      BoardElement,
      BoardElement,
      LineElement,
      LineElement,
    ]
    // The four together span 0..400 × 0..300; their middle (200, 150) goes to (1200, 1050).
    expect(copyA.data).toMatchObject({ x: 1000, y: 900 })
    expect(copyA.data).not.toHaveProperty('locked')
    expect(copyLine.data.from).toMatchObject({ element: copyA.id, x: 1100 })
    expect(copyLine.data.to).toMatchObject({ element: copyB.id })
    expect(copyHalf.data.to).toEqual({ x: 1200, y: 1200 })
    expect(pasted.map((element) => element.z)).toEqual([11, 12, 13, 14])
  })

  it('drops the note of ink that came without it', () => {
    const [ink] = pastedElements(
      [pen('p', { note: 'elsewhere' })],
      { x: 0, y: 0 },
      0,
      scene,
      null,
    )
    expect(ink.data).not.toHaveProperty('note')
  })

  it('uses the images copied for this board and leaves out the rest', () => {
    const pasted = pastedElements(
      [image('i', { image: 'old' }), image('j', { image: 'lost' }), b],
      { x: 0, y: 0 },
      0,
      scene,
      new Map([['old', 'new']]),
    )
    expect(pasted).toHaveLength(2)
    expect(pasted[0].data).toMatchObject({ image: 'new' })
  })
})

describe('the clipboard format', () => {
  it('reads only what a board wrote', () => {
    const copied = {
      format: 'boardcraft-elements',
      version: 1,
      board: 'b1',
      elements: [note('a')],
    }
    expect(readCopied(JSON.stringify(copied))?.board).toBe('b1')
    expect(readCopied('hello')).toBeNull()
    expect(readCopied(JSON.stringify({ ...copied, version: 2 }))).toBeNull()
  })

  it('carries the elements in the HTML too, for a paste that loses the own type', () => {
    const copied: CopiedElements = {
      format: 'boardcraft-elements',
      version: 1,
      board: 'b1',
      elements: [note('a', { text: 'One <b>"&' })],
    }
    const stored = new Map<string, string>()
    const data = {
      setData: (type: string, value: string) => stored.set(type, value),
      getData: (type: string) => stored.get(type) ?? '',
    } as unknown as DataTransfer
    writeCopied(data, copied)
    expect(readCopiedFrom(data)).toEqual(copied)

    stored.delete(ELEMENTS_TYPE)
    expect(readCopiedFrom(data)).toEqual(copied)
    expect(stored.get('text/html')).toContain('<p>One &lt;b&gt;"&amp;</p>')

    stored.set('text/html', '<p>Just text</p>')
    expect(readCopiedFrom(data)).toBeNull()
  })

  it('gives other apps the texts', () => {
    expect(
      plainTextOf([
        note('a', { text: 'One' }),
        line('l'),
        note('b', { text: 'Two' }),
      ]),
    ).toBe('One\nTwo')
  })
})
