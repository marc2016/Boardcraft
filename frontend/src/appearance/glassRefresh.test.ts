import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  GLASS_TICK_CLASS,
  REFRESH_MS,
  isAppleWebKit,
  refreshGlassBackdrops,
} from './glassRefresh'

const MAC_SAFARI = {
  platform: 'MacIntel',
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
}
const IPHONE_CHROME = {
  platform: 'iPhone',
  userAgent:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.0.0 Mobile/15E148 Safari/604.1',
}
const MAC_CHROME = {
  platform: 'MacIntel',
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
}
const MAC_FIREFOX = {
  platform: 'MacIntel',
  userAgent:
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0',
}
// Playwright's WebKit on Linux, dressed up as Safari by the test's device.
const LINUX_WEBKIT = { ...MAC_SAFARI, platform: 'Linux x86_64' }

describe('isAppleWebKit', () => {
  it('knows Safari and every browser on an iPhone', () => {
    expect(isAppleWebKit(MAC_SAFARI)).toBe(true)
    expect(isAppleWebKit(IPHONE_CHROME)).toBe(true)
  })

  it('leaves out Chromium, Firefox, WebKit on Linux and jsdom', () => {
    expect(isAppleWebKit(MAC_CHROME)).toBe(false)
    expect(isAppleWebKit(MAC_FIREFOX)).toBe(false)
    expect(isAppleWebKit(LINUX_WEBKIT)).toBe(false)
    expect(isAppleWebKit(navigator)).toBe(false)
  })
})

describe('refreshGlassBackdrops', () => {
  let root: HTMLElement
  let surface: HTMLElement
  let board: HTMLElement

  beforeEach(() => {
    vi.useFakeTimers()
    root = document.createElement('div')
    board = document.createElement('div')
    surface = document.createElement('div')
    surface.className = 'surface'
    root.append(board, surface)
    document.body.append(root)
  })

  afterEach(() => {
    root.remove()
    vi.useRealTimers()
  })

  const ticked = () => surface.classList.contains(GLASS_TICK_CLASS)
  // Mutation observers report in a microtask.
  const change = async (value: string) => {
    board.setAttribute('data-x', value)
    await Promise.resolve()
  }

  it('flips the filter of the glass when the page changes beneath', async () => {
    const stop = refreshGlassBackdrops(root, MAC_SAFARI)

    await change('1')

    expect(ticked()).toBe(true)
    stop()
  })

  it('flips at most every so often, and once more after the last change', async () => {
    const stop = refreshGlassBackdrops(root, MAC_SAFARI)
    await change('1')

    await change('2')
    await change('3')
    expect(ticked()).toBe(true)

    vi.advanceTimersByTime(REFRESH_MS)
    expect(ticked()).toBe(false)

    vi.advanceTimersByTime(10 * REFRESH_MS)
    expect(ticked()).toBe(false)
    stop()
  })

  it('does not set itself off with its own flips', async () => {
    const stop = refreshGlassBackdrops(root, MAC_SAFARI)
    await change('1')
    await change('2')

    vi.advanceTimersByTime(REFRESH_MS)
    await Promise.resolve()

    expect(vi.getTimerCount()).toBe(0)
    stop()
  })

  it('flips on scrolling too', () => {
    const stop = refreshGlassBackdrops(root, MAC_SAFARI)

    window.dispatchEvent(new Event('scroll'))

    expect(ticked()).toBe(true)
    stop()
  })

  it('leaves the surfaces alone once stopped', async () => {
    const stop = refreshGlassBackdrops(root, MAC_SAFARI)
    await change('1')
    await change('2')

    stop()
    expect(ticked()).toBe(false)

    vi.advanceTimersByTime(10 * REFRESH_MS)
    await change('3')
    expect(ticked()).toBe(false)
  })

  it('does nothing in browsers that follow on their own', async () => {
    const stop = refreshGlassBackdrops(root, MAC_CHROME)

    await change('1')
    window.dispatchEvent(new Event('scroll'))

    expect(ticked()).toBe(false)
    stop()
  })
})
