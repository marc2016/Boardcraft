import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { line } from '@/test/elements'

import { BoardPicture } from './BoardPicture'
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
})
