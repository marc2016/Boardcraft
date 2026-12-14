import { describe, expect, it } from 'vitest'

import { note, shape } from '@/test/elements'

import { textLayout, textPlacement } from './geometry'
import type { BoardElement, ShapeElement } from './model'
import { BoardStore } from './store'
import { PLAIN_FACE } from './text'
import {
  DEFAULT_TEXT_FORMAT,
  faceOf,
  formatOf,
  isPlain,
  withFormat,
} from './textFormat'
import {
  formatKey,
  formatShapes,
  shared,
  toggleFlag,
} from './textFormatActions'

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  return store
}

function key(name: string, extra: { shiftKey?: boolean } = {}) {
  let prevented = false
  return {
    key: name,
    ctrlKey: true,
    metaKey: false,
    shiftKey: extra.shiftKey ?? false,
    altKey: false,
    preventDefault: () => {
      prevented = true
    },
    get prevented() {
      return prevented
    },
  }
}

describe('the format of shape text', () => {
  it('is the default for a shape that stores none', () => {
    expect(formatOf(shape('s').data)).toEqual(DEFAULT_TEXT_FORMAT)
    expect(isPlain(formatOf(shape('s').data))).toBe(true)
    expect(faceOf(DEFAULT_TEXT_FORMAT)).toBe(PLAIN_FACE)
  })

  it('stores only the parts that differ from the default', () => {
    const formatted = withFormat(shape('s'), {
      align: 'left',
      valign: 'bottom',
      font: 'serif',
      size: 'xl',
      bold: true,
      underline: true,
    })

    expect(formatted.data).toMatchObject({
      align: 'left',
      valign: 'bottom',
      font: 'serif',
      textSize: 'xl',
      bold: true,
      underline: true,
    })
    expect('italic' in formatted.data).toBe(false)
    expect('strike' in formatted.data).toBe(false)

    const back = withFormat(formatted, {
      align: 'center',
      valign: 'middle',
      font: 'sans',
      size: 'm',
      bold: false,
      underline: false,
    })
    for (const part of [
      'align',
      'valign',
      'font',
      'textSize',
      'bold',
      'underline',
    ]) {
      expect(part in back.data).toBe(false)
    }
  })

  it('returns the shape itself when nothing changes', () => {
    const plain = shape('s')

    expect(withFormat(plain, { align: 'center', bold: false })).toBe(plain)
  })

  it('takes the face of its font, weight and style', () => {
    expect(
      faceOf({
        ...DEFAULT_TEXT_FORMAT,
        font: 'mono',
        bold: true,
        italic: true,
      }),
    ).toEqual({
      family: expect.stringContaining('JetBrains Mono'),
      weight: 700,
      italic: true,
    })
  })
})

describe('placing shape text', () => {
  const box = { x: 0, y: 0, w: 200, h: 100, text: 'Hello' }

  it('centres it both ways by default', () => {
    const layout = textLayout(shape('s', box))
    const placement = textPlacement(layout, true)

    expect(layout.fontSize).toBe(16)
    expect(placement.anchor).toBe('middle')
    expect(placement.x).toBe(100)
    expect(placement.top).toBeCloseTo(50 - (16 * 1.3) / 2)
  })

  it('puts it at the top left', () => {
    const layout = textLayout(
      shape('s', { ...box, align: 'left', valign: 'top' }),
    )
    const placement = textPlacement(layout, true)

    expect(placement.anchor).toBe('start')
    expect(placement.x).toBe(layout.box.x)
    expect(placement.top).toBe(layout.box.y)
  })

  it('puts it at the bottom right in its size', () => {
    const layout = textLayout(
      shape('s', { ...box, align: 'right', valign: 'bottom', textSize: 'l' }),
    )
    const placement = textPlacement(layout, true)

    expect(layout.fontSize).toBe(24)
    expect(placement.anchor).toBe('end')
    expect(placement.x).toBe(layout.box.x + layout.box.w)
    expect(placement.top).toBeCloseTo(layout.box.y + layout.box.h - 24 * 1.3)
  })

  it('leaves notes centred', () => {
    const layout = textLayout(note('n', { text: 'Hi' }))

    expect(layout.format).toBeUndefined()
    expect(textPlacement(layout, true).anchor).toBe('middle')
  })
})

describe('setting the format', () => {
  it('changes the selected shapes in one step and leaves notes alone', () => {
    const store = storeWith(shape('a'), shape('b'), note('n'))
    store.select(['a', 'b', 'n'])

    formatShapes(store, { bold: true, align: 'right' })

    expect(store.get('a')!.data).toMatchObject({ bold: true, align: 'right' })
    expect(store.get('b')!.data).toMatchObject({ bold: true, align: 'right' })
    expect(store.get('n')!.data).not.toHaveProperty('bold')

    store.undo()

    expect(store.get('a')!.data).not.toHaveProperty('bold')
    expect(store.get('b')!.data).not.toHaveProperty('align')
  })

  it('leaves locked shapes as they are', () => {
    const store = storeWith(shape('a', { locked: true }), shape('b'))
    store.select(['a', 'b'])

    formatShapes(store, { font: 'hand' })

    expect(store.get('a')!.data).not.toHaveProperty('font')
    expect(store.get('b')!.data).toMatchObject({ font: 'hand' })
  })

  it('grows a shape until its larger text fits', () => {
    const words = 'one two three four five six seven eight nine ten'
    const store = storeWith(shape('a', { w: 120, h: 60, text: words }))
    store.select(['a'])

    formatShapes(store, { size: 'xl' })

    expect((store.get('a') as ShapeElement).data.h).toBeGreaterThan(60)
  })

  it('turns a flag on for all, or off when all have it', () => {
    const store = storeWith(shape('a', { italic: true }), shape('b'))
    store.select(['a', 'b'])

    toggleFlag(store, 'italic')
    expect(shared(store.selected().filter(isShape), 'italic')).toBe(true)

    toggleFlag(store, 'italic')
    expect(shared(store.selected().filter(isShape), 'italic')).toBe(false)
  })

  it('changes nothing for a viewer', () => {
    const store = storeWith(shape('a'))
    store.select(['a'])
    store.setRole('viewer')

    formatShapes(store, { bold: true })

    expect(store.get('a')!.data).not.toHaveProperty('bold')
  })
})

describe('format keys', () => {
  it('toggles bold, italic and underline of the selected shapes', () => {
    const store = storeWith(shape('a'))
    store.select(['a'])

    const bold = key('b')
    expect(formatKey(store, bold)).toBe(true)
    expect(bold.prevented).toBe(true)
    formatKey(store, key('I'))
    formatKey(store, key('u'))

    expect(store.get('a')!.data).toMatchObject({
      bold: true,
      italic: true,
      underline: true,
    })
  })

  it('formats the shape whose text is typed', () => {
    const store = storeWith(shape('a', { text: 'Hi' }), shape('b'))
    store.select(['b'])
    store.startEditing('a')

    formatKey(store, key('b'))

    expect(store.get('a')!.data).toMatchObject({ bold: true })
    expect(store.get('b')!.data).not.toHaveProperty('bold')
  })

  it('leaves the keys to others without shapes or with Shift', () => {
    const store = storeWith(note('n'), shape('a'))
    store.select(['n'])

    expect(formatKey(store, key('b'))).toBe(false)

    store.select(['a'])
    expect(formatKey(store, key('b', { shiftKey: true }))).toBe(false)
    expect(formatKey(store, key('z'))).toBe(false)
  })
})

function isShape(element: BoardElement) {
  return element.type === 'shape'
}
