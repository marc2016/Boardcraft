import { describe, expect, it } from 'vitest'

import { arrange, isDefault, TOOLBAR_ENTRIES } from './toolbarLayout'

const names = (entries: readonly { item: string }[]) =>
  entries.map(({ item }) => item)

describe('arranging the toolbar', () => {
  it('keeps the default without a layout', () => {
    const arranged = arrange(null, TOOLBAR_ENTRIES)
    expect(names(arranged.shown)).toEqual(names(TOOLBAR_ENTRIES))
    expect(arranged.hidden).toEqual([])
    expect(isDefault(null)).toBe(true)
  })

  it('follows the saved order and puts buttons it does not know after their neighbour', () => {
    const arranged = arrange(
      { order: ['pen', 'select', 'hand', 'note', 'gone'], hidden: ['hand'] },
      TOOLBAR_ENTRIES.slice(0, 7),
    )
    expect(names(arranged.ordered)).toEqual([
      'pen',
      'eraser',
      'select',
      'hand',
      'note',
      'shape',
      'text',
    ])
    expect(names(arranged.hidden)).toEqual(['hand'])
  })

  it('never hides the select tool', () => {
    const arranged = arrange(
      { order: ['select'], hidden: ['select'] },
      TOOLBAR_ENTRIES.slice(0, 2),
    )
    expect(names(arranged.shown)).toEqual(['select', 'hand'])
    expect(isDefault({ order: names(TOOLBAR_ENTRIES), hidden: [] })).toBe(true)
    expect(isDefault({ order: names(TOOLBAR_ENTRIES), hidden: ['pen'] })).toBe(
      false,
    )
  })
})
