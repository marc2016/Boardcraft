import { describe, expect, it } from 'vitest'

import { ranking } from '@/test/elements'

import {
  combinedResult,
  completeOrder,
  inverseOf,
  movedOrder,
  withRankingOp,
} from './ranking'

const data = ranking('r').data

describe('the combined result of own orders', () => {
  it('orders by average place, ties in the shared order, and shares places on ties', () => {
    const result = combinedResult({
      ...data,
      ranks: [
        { key: 'a'.repeat(32), order: ['a', 'b', 'c', 'd'] },
        { key: 'b'.repeat(32), order: ['b', 'a', 'c', 'd'] },
      ],
    })
    expect(result.map((row) => [row.entry.id, row.average, row.place])).toEqual(
      [
        ['a', 1.5, 1],
        ['b', 1.5, 1],
        ['c', 3, 3],
        ['d', 4, 4],
      ],
    )
  })

  it('puts the entries an order lacks after its others, and drops ids that are no entry', () => {
    expect(
      completeOrder(data.entries, ['x', 'c', 'a']).map((entry) => entry.id),
    ).toEqual(['c', 'a', 'b', 'd'])
  })

  it('is the shared list without own orders', () => {
    expect(combinedResult(data).map((row) => row.entry.id)).toEqual([
      'a',
      'b',
      'c',
      'd',
    ])
  })
})

describe('changes of a ranking', () => {
  it('moves an entry after another, and its inverse moves it back', () => {
    const op = { op: 'move', entry: 'd', after: 'a' } as const
    const after = withRankingOp(data, op, null)
    expect(after.entries.map((entry) => entry.id)).toEqual(['a', 'd', 'b', 'c'])
    const back = withRankingOp(after, inverseOf(data, op)!, null)
    expect(back.entries.map((entry) => entry.id)).toEqual(['a', 'b', 'c', 'd'])
  })

  it('keeps one own order per key, with the name only on a named ranking', () => {
    const key = 'c'.repeat(32)
    const once = withRankingOp(data, { op: 'rank', order: ['b'] }, key, 'Ada')
    const twice = withRankingOp(
      { ...once, named: true },
      { op: 'rank', order: ['c', 'b'] },
      key,
      'Ada',
    )
    expect(once.ranks).toEqual([{ key, order: ['b'] }])
    expect(twice.ranks).toEqual([{ key, order: ['c', 'b'], name: 'Ada' }])
    expect(withRankingOp(twice, { op: 'unrank' }, key).ranks).toEqual([])
  })

  it('removes an entry from own orders too', () => {
    const key = 'c'.repeat(32)
    const ranked = withRankingOp(data, { op: 'rank', order: ['b', 'a'] }, key)
    expect(
      withRankingOp(ranked, { op: 'remove', entry: 'b' }, key).ranks[0].order,
    ).toEqual(['a'])
  })

  it('takes an order with one entry put before another place', () => {
    expect(movedOrder(['a', 'b', 'c', 'd'], 'c', 0)).toEqual([
      'c',
      'a',
      'b',
      'd',
    ])
    expect(movedOrder(['a', 'b', 'c', 'd'], 'a', 4)).toEqual([
      'b',
      'c',
      'd',
      'a',
    ])
  })
})
