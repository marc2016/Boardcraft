import { beforeEach, describe, expect, it } from 'vitest'

import { line, note, pen, shape } from '@/test/elements'

import type { Box } from './geometry'
import type { BoardElement } from './model'
import {
  BIN_EXIT_MS,
  ENTER_MS,
  EXIT_MS,
  FADE_MS,
  GLIDE_MS,
  MAX_ANIMATED,
  Motion,
  between,
} from './motion'
import { BoardStore } from './store'

let clock: number
let frames: (() => void)[]
let timers: { at: number; run: () => void }[]
let reduced: boolean
let visible: Box | null
let store: BoardStore
let motion: Motion

/** Lets time pass, running frames and timers that are due. */
function advance(ms: number) {
  const end = clock + ms
  while (clock < end) {
    clock = Math.min(end, clock + 16)
    const due = frames
    frames = []
    due.forEach((run) => run())
    const ready = timers.filter((timer) => timer.at <= clock)
    timers = timers.filter((timer) => timer.at > clock)
    ready.forEach((timer) => timer.run())
  }
}

function x(element: BoardElement): number {
  return element.type === 'note' || element.type === 'shape'
    ? element.data.x
    : NaN
}

function shown(id: string): BoardElement {
  return motion.displayed(store.get(id)!)
}

function remote(element: BoardElement) {
  const current = store.get(element.id)
  store.receive(() =>
    store.applyRemote(
      { ...element, version: (current?.version ?? 0) + 1 },
      false,
    ),
  )
}

beforeEach(() => {
  clock = 0
  frames = []
  timers = []
  reduced = false
  visible = null
  store = new BoardStore()
  store.setRole('editor')
  motion = new Motion({
    scene: store.scene,
    visible: () => visible,
    reducedMotion: () => reduced,
    now: () => clock,
    frame: (run) => frames.push(run),
    timer: (run, ms) => timers.push({ at: clock + ms, run }),
  })
  store.onChange(motion.handle)
  store.run(() => store.set(note('a')))
  advance(ENTER_MS)
})

describe('gliding', () => {
  it('eases from the old place to the new one and ends exactly there', () => {
    remote(note('a', { x: 100 }))
    expect(x(shown('a'))).toBe(0)
    advance(GLIDE_MS / 2)
    const halfway = x(shown('a'))
    expect(halfway).toBeGreaterThan(50)
    expect(halfway).toBeLessThan(100)
    advance(GLIDE_MS)
    expect(shown('a')).toBe(store.get('a'))
    expect(motion.isGliding('a')).toBe(false)
  })

  it('draws every element of a frame at the same moment, however long drawing takes', () => {
    remote(note('a', { x: 100 }))
    advance(GLIDE_MS / 2)
    const drawn = x(shown('a'))

    // Time passes while the frame is drawn, as on a busy computer.
    clock += 7

    expect(x(shown('a'))).toBe(drawn)
    advance(16)
    expect(x(shown('a'))).toBeGreaterThan(drawn)
  })

  it('moves on only a short step when a frame comes late, as on a slow device', () => {
    remote(note('a', { x: 100 }))
    // Drawing the change holds up the page for longer than a glide.
    clock += GLIDE_MS * 2
    advance(16)
    const first = x(shown('a'))
    expect(first).toBeGreaterThan(0)
    expect(first).toBeLessThan(60)
    advance(16)
    expect(x(shown('a'))).toBeGreaterThan(first)
    expect(x(shown('a'))).toBeLessThan(100)
    advance(GLIDE_MS)
    expect(shown('a')).toBe(store.get('a'))
  })

  it('glides after undo and redo', () => {
    store.run(() => store.set(note('a', { x: 100 })))
    store.undo()
    advance(GLIDE_MS / 2)
    expect(x(shown('a'))).toBeGreaterThan(0)
    expect(x(shown('a'))).toBeLessThan(100)
  })

  it('does not glide what the person moves themselves', () => {
    store.run(() => store.set(note('a', { x: 100 })))
    expect(shown('a')).toBe(store.get('a'))
  })

  it('stops a glide when the person takes the element', () => {
    remote(note('a', { x: 100 }))
    advance(50)
    store.run(() => store.set(note('a', { x: 300 })))
    expect(shown('a')).toBe(store.get('a'))
  })

  it('follows a stream of moves without stepping back', () => {
    let last = 0
    for (let step = 1; step <= 10; step++) {
      remote(note('a', { x: step * 20 }))
      for (let frame = 0; frame < 3; frame++) {
        advance(16)
        const now = x(shown('a'))
        expect(now).toBeGreaterThanOrEqual(last)
        last = now
      }
    }
    advance(GLIDE_MS)
    expect(x(shown('a'))).toBe(200)
  })

  it('blends strokes point by point but not when their points changed', () => {
    store.run(() => store.set(pen('p', { points: [0, 0, 10, 0] })))
    remote(pen('p', { points: [100, 0, 110, 0] }))
    advance(GLIDE_MS / 2)
    const halfway = shown('p')
    expect(halfway.type === 'pen' && halfway.data.points[0]).toBeGreaterThan(0)
    remote(pen('p', { points: [0, 0, 5, 5, 10, 10] }))
    expect(shown('p')).toBe(store.get('p'))
  })

  it('takes everything but the place from the new state', () => {
    const blended = between(
      note('a', { color: 'yellow' }),
      note('a', { x: 100, color: 'blue' }),
      0.5,
    )
    expect(blended.data).toMatchObject({ x: 50, color: 'blue' })
    const moved = between(line('l'), line('l', { to: { x: 300, y: 0 } }), 0.5)
    expect(moved.type === 'line' && moved.data.to.x).toBeGreaterThan(100)
  })
})

describe('what is not animated', () => {
  it('nothing under reduced motion', () => {
    reduced = true
    remote(note('a', { x: 100 }))
    expect(shown('a')).toBe(store.get('a'))
    store.run(() => store.set(note('b')))
    expect(motion.isEntering('b')).toBe(false)
    store.run(() => store.remove('b'))
    expect(motion.leavingElements()).toEqual([])
  })

  it('elements outside the view', () => {
    visible = { x: 1000, y: 1000, w: 500, h: 500 }
    remote(note('a', { x: 100 }))
    expect(shown('a')).toBe(store.get('a'))
    remote(note('a', { x: 1100, y: 1100 }))
    expect(motion.isGliding('a')).toBe(true)
  })

  it('a change to very many elements at once', () => {
    const many = Array.from({ length: MAX_ANIMATED + 1 }, (_, index) =>
      shape(`s${index}`),
    )
    store.receive(() =>
      many.forEach((element) => store.applyRemote(element, false)),
    )
    store.receive(() =>
      many.forEach((element) =>
        store.applyRemote(
          { ...element, version: 2, data: { ...element.data, x: 100 } },
          false,
        ),
      ),
    )
    expect(motion.isGliding('s0')).toBe(false)
  })

  it('a board that is loaded', () => {
    remote(note('a', { x: 100 }))
    store.reset([note('a'), note('b')], new Set(), new Set())
    expect(motion.isGliding('a')).toBe(false)
    expect(motion.isEntering('b')).toBe(false)
  })
})

describe('sticky notes coming and going', () => {
  it('pop in when placed, by undo and by others, for a while', () => {
    store.run(() => store.set(note('b')))
    expect(motion.isEntering('b')).toBe(true)
    advance(ENTER_MS)
    expect(motion.isEntering('b')).toBe(false)
    remote(note('c'))
    expect(motion.isEntering('c')).toBe(true)
  })

  it('other elements just appear', () => {
    store.run(() => store.set(shape('s')))
    expect(motion.isEntering('s')).toBe(false)
  })

  it('leave where they were shown and are gone afterwards', () => {
    remote(note('a', { x: 100 }))
    advance(GLIDE_MS / 2)
    store.run(() => store.remove('a'))
    const [leaving] = motion.leavingElements()
    expect(leaving.variant).toBe('shrink')
    expect(x(leaving.element)).toBeGreaterThan(0)
    expect(x(leaving.element)).toBeLessThan(100)
    advance(EXIT_MS)
    expect(motion.leavingElements()).toEqual([])
  })

  it('come back at once when undo brings back what is still leaving', () => {
    store.run(() => store.remove('a'))
    store.undo()
    expect(motion.leavingElements()).toEqual([])
    expect(motion.isEntering('a')).toBe(true)
  })

  it('can be told how to leave', () => {
    motion.exitAs(['a'], 'crumple')
    store.run(() => store.remove('a'))
    expect(motion.leavingElements()[0].variant).toBe('crumple')
  })

  it('head for a point when told, whatever kind of element they are', () => {
    store.run(() => store.set(shape('s')))
    motion.exitAs(['s'], 'bin', { x: 500, y: 400 })
    store.run(() => store.remove('s'))
    const [leaving] = motion.leavingElements()
    expect(leaving.element.id).toBe('s')
    expect(leaving.variant).toBe('bin')
    expect(leaving.toward).toEqual({ x: 500, y: 400 })
    advance(EXIT_MS)
    expect(motion.leavingElements()).toHaveLength(1)
    advance(BIN_EXIT_MS - EXIT_MS)
    expect(motion.leavingElements()).toEqual([])
  })

  it('other elements deleted without a chosen way just go', () => {
    store.run(() => store.set(shape('s')))
    store.run(() => store.remove('s'))
    expect(motion.leavingElements()).toEqual([])
  })

  it('fade where they are under reduced motion when a way was chosen', () => {
    reduced = true
    motion.exitAs(['a'], 'crumple', { x: 500, y: 400 })
    store.run(() => store.remove('a'))
    const [leaving] = motion.leavingElements()
    expect(leaving.variant).toBe('fade')
    expect(leaving.toward).toBeNull()
    advance(FADE_MS)
    expect(motion.leavingElements()).toEqual([])
  })

  it('forget a chosen way that was not used', () => {
    motion.exitAs(['a'], 'crumple')
    motion.forgetExits(['a'])
    store.run(() => store.remove('a'))
    expect(motion.leavingElements()[0].variant).toBe('shrink')
  })

  it('tells the canvas when to draw again, and stops when nothing moves', () => {
    let draws = 0
    motion.subscribe(() => draws++)
    remote(note('a', { x: 100 }))
    advance(GLIDE_MS * 3)
    const settled = draws
    advance(GLIDE_MS)
    expect(draws).toBe(settled)
    expect(frames).toEqual([])
  })
})
