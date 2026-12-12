import { beforeEach, describe, expect, it } from 'vitest'

import {
  fingersOnlyMove,
  readStylus,
  storedPressure,
  storeStylus,
  STYLUS_KEY,
} from './stylus'

describe('stylus setting', () => {
  beforeEach(() => localStorage.clear())

  it('knows no stylus before one is used', () => {
    expect(readStylus()).toEqual({ seen: false, onlyStylus: true })
    expect(fingersOnlyMove(readStylus())).toBe(false)
  })

  it('keeps what the device saw and chose', () => {
    storeStylus({ seen: true, onlyStylus: true })
    expect(fingersOnlyMove(readStylus())).toBe(true)
    storeStylus({ seen: true, onlyStylus: false })
    expect(readStylus()).toEqual({ seen: true, onlyStylus: false })
    expect(fingersOnlyMove(readStylus())).toBe(false)
  })

  it('falls back on no stylus with something broken stored', () => {
    localStorage.setItem(STYLUS_KEY, '{oops')
    expect(readStylus()).toEqual({ seen: false, onlyStylus: true })
    localStorage.setItem(STYLUS_KEY, '{"seen":"yes","onlyStylus":3}')
    expect(readStylus()).toEqual({ seen: false, onlyStylus: true })
  })
})

describe('storedPressure', () => {
  it('keeps a pressure from 0 to 1 in two decimals', () => {
    expect(storedPressure(0.123)).toBe(0.12)
    expect(storedPressure(1.4)).toBe(1)
    expect(storedPressure(-0.2)).toBe(0)
    expect(storedPressure(Number.NaN)).toBe(0.5)
  })
})
