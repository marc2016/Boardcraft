import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import {
  GLASS_TICK_CLASS,
  isWebKit,
  refreshGlassBackdrops,
} from './glassRefresh'

const SAFARI =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15'
const IPHONE_CHROME =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0.0.0 Mobile/15E148 Safari/604.1'
const CHROME =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const EDGE =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0'
const FIREFOX =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0'

describe('isWebKit', () => {
  it('knows Safari and every browser on an iPhone', () => {
    expect(isWebKit(SAFARI)).toBe(true)
    expect(isWebKit(IPHONE_CHROME)).toBe(true)
  })

  it('leaves out Chromium and Firefox', () => {
    expect(isWebKit(CHROME)).toBe(false)
    expect(isWebKit(EDGE)).toBe(false)
    expect(isWebKit(FIREFOX)).toBe(false)
    expect(isWebKit(navigator.userAgent)).toBe(false)
  })
})

describe('refreshGlassBackdrops', () => {
  let root: HTMLElement
  let surface: HTMLElement
  let board: HTMLElement
  let frames: FrameRequestCallback[]

  beforeEach(() => {
    frames = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
    root = document.createElement('div')
    board = document.createElement('div')
    surface = document.createElement('div')
    surface.className = 'surface'
    root.append(board, surface)
    document.body.append(root)
  })

  afterEach(() => {
    root.remove()
    vi.restoreAllMocks()
  })

  const nextFrame = () => {
    const due = frames
    frames = []
    for (const callback of due) callback(0)
  }
  // Mutation observers report after the current task.
  const settle = () => new Promise((resolve) => setTimeout(resolve, 0))

  it('flips the filter of the glass once per frame while the page changes beneath', async () => {
    const stop = refreshGlassBackdrops(root, SAFARI)

    board.setAttribute('data-x', '1')
    await settle()
    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(true)

    // More changes in the same frame keep the flip.
    board.setAttribute('data-x', '2')
    await settle()
    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(true)

    nextFrame()
    board.setAttribute('data-x', '3')
    await settle()
    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(false)

    stop()
  })

  it('does not set itself off with its own flips', async () => {
    const stop = refreshGlassBackdrops(root, SAFARI)

    board.setAttribute('data-x', '1')
    await settle()
    nextFrame()
    await settle()

    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(true)
    expect(frames).toHaveLength(0)
    stop()
  })

  it('flips on scrolling too', () => {
    const stop = refreshGlassBackdrops(root, SAFARI)

    window.dispatchEvent(new Event('scroll'))

    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(true)
    stop()
  })

  it('leaves the surfaces alone once stopped', async () => {
    const stop = refreshGlassBackdrops(root, SAFARI)
    board.setAttribute('data-x', '1')
    await settle()

    stop()
    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(false)

    nextFrame()
    board.setAttribute('data-x', '2')
    await settle()
    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(false)
  })

  it('does nothing in browsers that follow on their own', async () => {
    const stop = refreshGlassBackdrops(root, CHROME)

    board.setAttribute('data-x', '1')
    window.dispatchEvent(new Event('scroll'))
    await settle()

    expect(surface.classList.contains(GLASS_TICK_CLASS)).toBe(false)
    stop()
  })
})
