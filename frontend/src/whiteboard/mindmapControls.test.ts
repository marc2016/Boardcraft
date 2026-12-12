import { describe, expect, it } from 'vitest'

import { topic } from '@/test/elements'

import { forestOf } from './mindmap'
import { topicControls } from './mindmapControls'
import type { TopicElement } from './model'

/** Trip with Food (Pasta) on the right. */
function trip(): TopicElement[] {
  return [
    topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
    topic('food', { parent: 'trip', side: 'right', order: 0, color: 'blue' }),
    topic('pasta', { parent: 'food', order: 0 }),
  ]
}

function controls(selected: string | undefined, canEdit = true, touch = false) {
  const topics = trip()
  return topicControls(
    forestOf(topics),
    (id) => topics.find((one) => one.id === id),
    () => true,
    (point) => point,
    { canEdit, selected, touch },
  )
}

describe('the controls on topics', () => {
  it('offer a child and a sibling on a selected topic below the centre, whatever the pointer', () => {
    const added = controls('pasta').filter((one) => one.kind !== 'fold')
    expect(added.map((one) => [one.kind, one.topic])).toEqual([
      ['child', 'pasta'],
      ['sibling', 'pasta'],
    ])
  })

  it('are small for a mouse and large for a finger', () => {
    const child = (touch: boolean) =>
      controls('pasta', true, touch).find((one) => one.kind === 'child')!
    expect(child(false).radius).toBe(8)
    expect(child(true).radius).toBe(14)
  })

  it('offer only a child on the centre', () => {
    expect(
      controls('trip')
        .filter((one) => one.kind !== 'fold')
        .map((one) => one.kind),
    ).toEqual(['child'])
  })

  it('offer nothing to add to readers or without a selection', () => {
    expect(controls('pasta', false).some((one) => one.kind !== 'fold')).toBe(
      false,
    )
    expect(controls(undefined).some((one) => one.kind !== 'fold')).toBe(false)
  })
})
