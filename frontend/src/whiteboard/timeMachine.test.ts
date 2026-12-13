import { describe, expect, it, vi } from 'vitest'

import type { HistoryElement, HistoryPage, HistoryStep } from '@/lib/api'

import { HistoryPages, replay, touchedBy } from './timeMachine'

function element(id: string, text: string): HistoryElement {
  return { id, type: 'note', z: 1, data: { text } }
}

function step(
  seq: number,
  elements: HistoryElement[],
  kind: HistoryStep['kind'] = 'change',
): HistoryStep {
  return { seq, kind, by: 'ada', at: '2026-12-12T10:00:00Z', elements }
}

const page: HistoryPage = {
  frame: { seq: 0, at: '2026-12-12T09:00:00Z', elements: [element('a', 'A')] },
  steps: [
    step(1, [element('b', 'B')]),
    step(2, [{ ...element('a', 'A'), deleted: true }]),
    step(3, [element('c', 'C')], 'gap'),
  ],
}

function texts(seq: number) {
  return replay(page, seq).elements.map(
    (shown) => (shown.data as { text: string }).text,
  )
}

describe('replaying a board', () => {
  it('starts from the frame and applies steps up to the one asked for', () => {
    expect(texts(0)).toEqual(['A'])
    expect(texts(1)).toEqual(['A', 'B'])
    expect(texts(2)).toEqual(['B'])
    expect(replay(page, 2).step?.seq).toBe(2)
  })

  it('takes a gap step as the whole board', () => {
    expect(texts(3)).toEqual(['C'])
    expect(touchedBy(replay(page, 3).step)).toEqual(new Set())
    expect(touchedBy(replay(page, 1).step)).toEqual(new Set(['b']))
  })
})

describe('pages of history', () => {
  it('asks the server only for steps it has not loaded', async () => {
    const later: HistoryPage = {
      frame: { seq: 1000, at: '2026-12-12T11:00:00Z', elements: [] },
      steps: [step(1001, [element('d', 'D')])],
    }
    const load = vi
      .fn<(from: number, to: number) => Promise<HistoryPage>>()
      .mockResolvedValueOnce(page)
      .mockResolvedValueOnce(later)
    const pages = new HistoryPages(load)

    expect((await pages.stateAt(2)).seq).toBe(2)
    expect(pages.stateIfLoaded(1)?.elements).toHaveLength(2)
    expect(pages.stateIfLoaded(1001)).toBeNull()
    expect((await pages.stateAt(1001)).elements).toHaveLength(1)
    // Back again: nothing new is asked for.
    await pages.stateAt(0)
    expect(load).toHaveBeenCalledTimes(2)
    expect(load).toHaveBeenLastCalledWith(1001, 2000)
  })
})
