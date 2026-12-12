import { describe, expect, it } from 'vitest'

import { topic } from '@/test/elements'

import { forestOf } from './mindmap'
import { anchor, branchPath, topicControls } from './mindmapControls'
import type { TopicElement } from './model'

const centre = topic('trip', { x: 0, y: 0, w: 120, h: 40 })

describe('branch lines', () => {
  it('leaves the bottom of the centre and meets the top of a main topic below', () => {
    const below = topic('sea', { x: 10, y: 100, w: 100, h: 30, side: 'down' })
    expect(anchor(centre, 0, 'down', true)).toEqual({ x: 60, y: 40 })
    expect(anchor(below, 1, 'down', false)).toEqual({ x: 60, y: 100 })
    expect(branchPath(centre, 0, below, 'down')).toBe(
      'M60 40C60 70 60 70 60 100',
    )
  })

  it('meets the underline of a deeper topic above from below', () => {
    const main = topic('sky', { x: 10, y: -80, w: 100, h: 30, side: 'up' })
    const deeper = topic('sun', { x: 0, y: -140, w: 40, h: 24 })
    expect(anchor(main, 1, 'up', true)).toEqual({ x: 60, y: -80 })
    expect(anchor(deeper, 2, 'up', false)).toEqual({ x: 20, y: -116 })
    expect(branchPath(main, 1, deeper, 'up')).toBe(
      'M60 -80C60 -98 20 -98 20 -116',
    )
  })

  it('keeps the lines on the right and left as they were', () => {
    const right = topic('food', { x: 200, y: 0, w: 100, h: 40 })
    expect(branchPath(centre, 0, right, 'right')).toBe(
      'M120 20C160 20 160 20 200 20',
    )
  })
})

describe('controls on topics', () => {
  const topics: TopicElement[] = [
    centre,
    topic('sea', {
      parent: 'trip',
      side: 'down',
      order: 0,
      x: 10,
      y: 100,
      w: 100,
      h: 30,
    }),
    topic('fish', { parent: 'sea', order: 0, x: 0, y: 160, w: 60, h: 24 }),
  ]
  const forest = forestOf(topics)
  const shown = (id: string) => topics.find((one) => one.id === id)
  const controls = (selected: string) =>
    topicControls(
      forest,
      shown,
      () => true,
      (point) => point,
      {
        canEdit: true,
        selected,
        touch: true,
      },
    )

  it('puts four add buttons around a selected centre', () => {
    const add = controls('trip').filter((one) => one.kind === 'child')
    expect(add.map((one) => [one.side, one.at])).toEqual([
      ['right', { x: 154, y: 20 }],
      ['left', { x: -34, y: 20 }],
      ['up', { x: 60, y: -34 }],
      ['down', { x: 60, y: 74 }],
    ])
  })

  it('puts the buttons of a topic below the centre below and beside it', () => {
    const all = controls('sea')
    expect(all.find((one) => one.kind === 'fold')!.at).toEqual({
      x: 60,
      y: 142,
    })
    expect(all.find((one) => one.kind === 'child')!.at).toEqual({
      x: 60,
      y: 164,
    })
    expect(all.find((one) => one.kind === 'sibling')!.at).toEqual({
      x: 136,
      y: 115,
    })
  })
})

/** Trip with Food (Pasta) on the right. */
function food(): TopicElement[] {
  return [
    topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
    topic('food', { parent: 'trip', side: 'right', order: 0, color: 'blue' }),
    topic('pasta', { parent: 'food', order: 0 }),
  ]
}

function pointerControls(
  selected: string | undefined,
  canEdit = true,
  touch = false,
) {
  const topics = food()
  return topicControls(
    forestOf(topics),
    (id) => topics.find((one) => one.id === id),
    () => true,
    (point) => point,
    { canEdit, selected, touch },
  )
}

describe('buttons to add topics with any pointer', () => {
  it('offer a child and a sibling on a selected topic below the centre, whatever the pointer', () => {
    const added = pointerControls('pasta').filter((one) => one.kind !== 'fold')
    expect(added.map((one) => [one.kind, one.topic])).toEqual([
      ['child', 'pasta'],
      ['sibling', 'pasta'],
    ])
  })

  it('are small for a mouse and large for a finger', () => {
    const child = (touch: boolean) =>
      pointerControls('pasta', true, touch).find((one) => one.kind === 'child')!
    expect(child(false).radius).toBe(8)
    expect(child(true).radius).toBe(14)
  })

  it('offer a child on each side of the centre and no sibling', () => {
    expect(
      pointerControls('trip')
        .filter((one) => one.kind !== 'fold')
        .map((one) => one.kind),
    ).toEqual(['child', 'child', 'child', 'child'])
  })

  it('offer nothing to add to readers or without a selection', () => {
    expect(
      pointerControls('pasta', false).some((one) => one.kind !== 'fold'),
    ).toBe(false)
    expect(pointerControls(undefined).some((one) => one.kind !== 'fold')).toBe(
      false,
    )
  })
})
