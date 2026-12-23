import { expect, it } from 'vitest'

import { pointedIds } from './leadTo'
import type { BoardElement } from './model'

function pen(id: string, group?: string): BoardElement {
  return {
    id,
    type: 'pen',
    z: 0,
    version: 0,
    data: { points: [0, 0, 10, 10], color: 'ink', width: 4, group },
  }
}

it('a pointer to a drawing means the strokes of its group', () => {
  const all = [pen('a', 'lion'), pen('b', 'lion'), pen('c'), pen('d', 'tree')]
  expect(pointedIds(all, ['lion'])).toEqual(['a', 'b'])
  expect(pointedIds(all, ['c', 'tree'])).toEqual(['c', 'd'])
  expect(pointedIds(all, ['gone'])).toEqual([])
})
