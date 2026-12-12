import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { line, note, pen, shape, todo } from '@/test/elements'

import { BoardPicture } from './BoardPicture'
import { INK_COLORS, NOTE_BACK_COLORS } from './model'
import { foldSize, notePaper } from './note'
import { BoardStore } from './store'

describe('the picture of a board', () => {
  it('shows the kinds of heads, the style and the width of a line, as the export does', () => {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() =>
      store.set(
        line('l', {
          from: { x: 0, y: 0 },
          to: { x: 200, y: 100 },
          startHead: true,
          startKind: 'diamond',
          endKind: 'open',
          dash: 'dashed',
          width: 6,
          route: 'curved',
        }),
      ),
    )

    const { container } = render(
      <BoardPicture
        store={store}
        box={{ x: -20, y: -20, w: 240, h: 140 }}
        width={240}
        height={140}
        styles=""
      />,
    )

    const drawn = container.querySelector('[data-element="l"]')!
    expect(drawn.querySelector('[data-head="diamond"]')).not.toBeNull()
    expect(drawn.querySelector('[data-head="open"]')).not.toBeNull()
    const stroke = drawn.querySelector('path')!
    expect(stroke).toHaveAttribute('stroke-dasharray', '24 18')
    expect(stroke).toHaveAttribute('stroke-width', '6')
    // A curve, not a straight stroke from end to end.
    expect(stroke.getAttribute('d')!.match(/L/g)!.length).toBeGreaterThan(10)
  })

  it('shows the label of a line at its middle, in its colour', () => {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() =>
      store.set(
        line('l', {
          from: { x: 0, y: 0 },
          to: { x: 200, y: 0 },
          color: 'red',
          label: 'yes\nno',
        }),
      ),
    )

    const { container } = render(
      <BoardPicture
        store={store}
        box={{ x: -20, y: -40, w: 240, h: 80 }}
        width={240}
        height={80}
        styles=""
      />,
    )

    const label = container.querySelector('[data-element="l"] [data-label]')!
    expect(label.textContent).toBe('yesno')
    expect(label.querySelectorAll('tspan')).toHaveLength(2)
    expect(label.querySelector('tspan')).toHaveAttribute('x', '100')
    expect(label.querySelector('text')).toHaveAttribute(
      'fill',
      INK_COLORS.red.stroke,
    )
  })

  it('draws the ink of a note right above it, clipped to it, as the board does', () => {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() => {
      store.set(pen('word', { points: [20, 50, 180, 50], note: 'card' }))
      store.set({ ...shape('cover', { x: 150, y: 0 }), z: 2 })
      store.set({ ...note('card', { w: 120 }), z: 3 })
      store.set({ ...pen('loose', { points: [0, 150, 50, 150] }), z: 4 })
    })

    const { container } = render(
      <BoardPicture
        store={store}
        box={{ x: -20, y: -20, w: 300, h: 200 }}
        width={300}
        height={200}
        styles=""
      />,
    )

    const card = container.querySelector('[data-element="card"]')!
    const ink = card.querySelector('[data-ink="card"]')!
    expect(ink.querySelector('[data-element="word"]')).not.toBeNull()
    const clip = ink.querySelector('clipPath')!
    // Clipped to the paper, whose bottom-right corner is folded away.
    const { x, y, w, h } = note('card', { w: 120 }).data
    expect(clip.querySelector('path')).toHaveAttribute(
      'd',
      notePaper(x, y, w, h, foldSize(w, h)),
    )
    expect(ink.querySelector('g[clip-path]')).toHaveAttribute(
      'clip-path',
      `url(#${clip.id})`,
    )
    // The note was brought to the front: its ink lies above the shape with it.
    const order = [...container.querySelectorAll('[data-element]')].map(
      (element) => element.getAttribute('data-element'),
    )
    expect(order).toEqual(['cover', 'card', 'word', 'loose'])
    expect(
      container.querySelector('[data-element="loose"]')!.closest('[data-ink]'),
    ).toBeNull()
  })

  it('shows the folded corner of a note flat, in the back colour of the note', () => {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() => store.set(note('card', { color: 'blue' })))

    const { container } = render(
      <BoardPicture
        store={store}
        box={{ x: -20, y: -20, w: 300, h: 300 }}
        width={300}
        height={300}
        styles=""
      />,
    )

    const card = container.querySelector('[data-element="card"]')!
    expect(card).not.toHaveAttribute('data-lifted')
    expect(
      card.querySelector('.note-fold-flat .note-fold-back'),
    ).toHaveAttribute('fill', NOTE_BACK_COLORS.blue)
    // A picture carries no styles: the lifted corner is hidden by its attribute.
    expect(card.querySelector('.note-fold-lifted')).toHaveAttribute(
      'opacity',
      '0',
    )
  })

  it('shows a to-do list with its progress and struck-through done entries', () => {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() =>
      store.set(
        todo('t', ['a', '[x] b', 'c', '[x] d', 'e'], { title: 'Plan' }),
      ),
    )

    const { container } = render(
      <BoardPicture
        store={store}
        box={{ x: -20, y: -20, w: 300, h: 300 }}
        width={300}
        height={300}
        styles=""
      />,
    )

    const drawn = container.querySelector('[data-element="t"]')!
    expect(
      drawn.querySelector('[data-slot="todo-progress"]'),
    ).toHaveTextContent('2 of 5')
    const done = drawn.querySelectorAll('[data-done] text')
    expect(done).toHaveLength(2)
    done.forEach((text) =>
      expect(text).toHaveAttribute('text-decoration', 'line-through'),
    )
  })
})
