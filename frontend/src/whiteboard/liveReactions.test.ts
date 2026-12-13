import { describe, expect, it } from 'vitest'

import {
  freeLane,
  isLiveEmoji,
  laneOffset,
  type LiveReaction,
} from './liveReactions'

function shown(...lanes: number[]): LiveReaction[] {
  return lanes.map((lane, key) => ({
    key,
    emoji: '👍',
    name: '',
    color: 0,
    mine: true,
    lane,
  }))
}

describe('live reactions', () => {
  it('knows the six of the set', () => {
    expect(isLiveEmoji('🎉')).toBe(true)
    expect(isLiveEmoji('❤️')).toBe(true)
    expect(isLiveEmoji('💩')).toBe(false)
  })

  it('takes a free lane first', () => {
    expect(freeLane([])).toBe(0)
    expect(freeLane(shown(0))).toBe(1)
    expect(freeLane(shown(0, 1, 2))).toBe(3)
  })

  it('reuses the lane that was used longest ago', () => {
    expect(freeLane(shown(2, 0, 1, 3, 4))).toBe(2)
    expect(freeLane(shown(2, 0, 1, 3, 4, 2))).toBe(0)
  })

  it('fills the lanes from the middle outwards', () => {
    expect([0, 1, 2, 3, 4].map(laneOffset)).toEqual([0, -1, 1, -2, 2])
  })
})
