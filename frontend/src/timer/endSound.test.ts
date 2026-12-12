import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  EndSound,
  readTimerSound,
  storeTimerSound,
  TIMER_SOUND_KEY,
} from './endSound'

/** Just enough of an AudioContext to see what is played. */
function fakeContext(state: AudioContextState = 'suspended') {
  const started: number[] = []
  const param = () => ({
    value: 0,
    setValueAtTime: vi.fn(),
    linearRampToValueAtTime: vi.fn(),
    exponentialRampToValueAtTime: vi.fn(),
  })
  const context = {
    state,
    currentTime: 0,
    destination: {},
    resume: vi.fn(() => {
      context.state = 'running'
      return Promise.resolve()
    }),
    createOscillator: () => ({
      type: 'sine',
      frequency: param(),
      connect: vi.fn(),
      start: (at: number) => started.push(at),
      stop: vi.fn(),
    }),
    createGain: () => ({ gain: param(), connect: vi.fn() }),
  }
  return { context: context as unknown as AudioContext, started }
}

beforeEach(() => {
  localStorage.clear()
})

describe('the end sound', () => {
  it('plays two notes once the page was touched', () => {
    const { context, started } = fakeContext()
    const sound = new EndSound(() => context)

    expect(sound.play()).toBe(false)
    sound.unlock()
    expect(sound.play()).toBe(true)
    expect(started).toEqual([0, 0.22])
  })

  it('stays silent where a browser has no Web Audio', () => {
    const sound = new EndSound(() => null)
    sound.unlock()
    expect(sound.play()).toBe(false)
  })

  it('makes one context however often the page is touched', () => {
    const create = vi.fn(() => fakeContext().context)
    const sound = new EndSound(create)
    sound.unlock()
    sound.unlock()
    expect(create).toHaveBeenCalledTimes(1)
  })
})

describe('the choice of the sound', () => {
  it('is on until it is switched off, and is kept', () => {
    expect(readTimerSound()).toBe(true)
    storeTimerSound(false)
    expect(localStorage.getItem(TIMER_SOUND_KEY)).toBe('off')
    expect(readTimerSound()).toBe(false)
    storeTimerSound(true)
    expect(readTimerSound()).toBe(true)
  })
})
