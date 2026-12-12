import { describe, expect, it, vi } from 'vitest'

import { onApple, togglesSelection } from './platform'

const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)'
const WINDOWS = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)'

function agent(value: string) {
  vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue(value)
}

describe('the toggle key', () => {
  it('is ⌘ on a Mac, where Ctrl stays the right click', () => {
    agent(MAC)
    expect(onApple()).toBe(true)
    expect(togglesSelection({ ctrlKey: false, metaKey: true })).toBe(true)
    expect(togglesSelection({ ctrlKey: true, metaKey: false })).toBe(false)
  })

  it('is Ctrl on Windows and Linux, and not the Windows key', () => {
    agent(WINDOWS)
    expect(onApple()).toBe(false)
    expect(togglesSelection({ ctrlKey: true, metaKey: false })).toBe(true)
    expect(togglesSelection({ ctrlKey: false, metaKey: true })).toBe(false)
  })
})
