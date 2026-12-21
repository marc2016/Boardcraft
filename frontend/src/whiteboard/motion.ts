/**
 * How elements move on the screen, apart from what they are. The store holds
 * where an element is; this module decides how it gets there on the screen:
 * a sticky note pops in and shrinks away, and what others or undo and redo
 * change glides to its new place instead of jumping. Plain TypeScript; the
 * canvas reads it through `subscribe` and `revision`.
 *
 * Only drawing reads from here. Hit testing, sending and the exported picture
 * keep reading the store, so motion never changes what the board holds.
 */

import {
  boundsOf,
  intersects,
  type Box,
  type Point,
  type Scene,
} from './geometry'
import type { BoardElement } from './model'
import type { ChangeCause, ElementChange } from './store'

/** How long a glide to a new place and size takes, in milliseconds. */
export const GLIDE_MS = 220
/**
 * The most a glide moves on between two frames, in milliseconds. A page that is
 * held up, as while a slow device draws a change, would otherwise show a glide
 * already over, or nearly, once it draws again: a jump instead of a glide (#239).
 */
export const MAX_FRAME_STEP_MS = 40
/** How long a new sticky note pops in. Matches `note-enter` in index.css. */
export const ENTER_MS = 320
/** How long a deleted sticky note takes to leave. Matches `note-exit` in index.css. */
export const EXIT_MS = 220
/** How long elements take to fall into the bin. Matches `exit-crumple` and `exit-bin` in index.css. */
export const BIN_EXIT_MS = 450
/** How long elements take to fade out when reduced motion is asked for. Matches `exit-fade` in index.css. */
export const FADE_MS = 150
/** A change to more elements than this is shown at once, so that big boards stay smooth. */
export const MAX_ANIMATED = 150

/**
 * How an element leaves the board. Each variant is a keyframe in index.css,
 * chosen with `[data-exit="<variant>"]`. A deleted sticky note shrinks away;
 * other ways to leave, such as being crumpled into the bin, are chosen with
 * `exitAs` before the elements are deleted, and apply to every kind of element.
 * Under reduced motion a chosen way to leave becomes a short `fade`.
 */
export type ExitVariant = 'shrink' | 'crumple' | 'bin' | 'fade'

/** How long each way to leave takes, in milliseconds. */
export const EXIT_DURATION: Record<ExitVariant, number> = {
  shrink: EXIT_MS,
  crumple: BIN_EXIT_MS,
  bin: BIN_EXIT_MS,
  fade: FADE_MS,
}

/** A deleted element that is still drawn while it leaves. */
export interface Leaving {
  element: BoardElement
  variant: ExitVariant
  /** The point on the board it heads for, such as the middle of the bin; null where it stays. */
  toward: Point | null
}

interface Exit {
  variant: ExitVariant
  toward: Point | null
}

interface Glide {
  /** The geometry that was shown when the glide began. */
  from: BoardElement
  start: number
}

export interface MotionOptions {
  /** For lines, whose bounds depend on what they are attached to. */
  scene: Scene
  /** The part of the board that is on screen, in board coordinates; null when unknown. */
  visible?: () => Box | null
  reducedMotion?: () => boolean
  now?: () => number
  frame?: (callback: () => void) => unknown
  timer?: (callback: () => void, ms: number) => unknown
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

/** Starts fast and comes to rest gently. */
function easeOut(t: number): number {
  return 1 - (1 - t) ** 3
}

/** The numbers that say where an element is and how big it is. */
export function geometryOf(element: BoardElement): number[] {
  switch (element.type) {
    case 'note':
    case 'shape':
    case 'icon':
    case 'emoji':
    case 'dot':
    case 'image':
    case 'video':
    case 'link':
    case 'timer':
    case 'topic':
    case 'parking':
    case 'inbox':
    case 'pad':
    case 'dotpool':
    case 'mood':
    case 'wheel':
    case 'poll':
    case 'table':
    case 'timeline':
    case 'room':
    case 'matrix':
      return [element.data.x, element.data.y, element.data.w, element.data.h]
    case 'text':
    case 'todo':
    case 'ranking':
      return [element.data.x, element.data.y, element.data.w]
    case 'pen':
      return element.data.points
    case 'line':
      return [
        element.data.from.x,
        element.data.from.y,
        element.data.to.x,
        element.data.to.y,
      ]
  }
}

function withGeometry(element: BoardElement, g: number[]): BoardElement {
  switch (element.type) {
    case 'note':
    case 'shape':
    case 'icon':
    case 'emoji':
    case 'dot':
    case 'image':
    case 'video':
    case 'link':
    case 'timer':
    case 'topic':
    case 'parking':
    case 'inbox':
    case 'pad':
    case 'dotpool':
    case 'mood':
    case 'wheel':
    case 'poll':
    case 'table':
    case 'timeline':
    case 'room':
    case 'matrix':
      return {
        ...element,
        data: { ...element.data, x: g[0], y: g[1], w: g[2], h: g[3] },
      } as BoardElement
    case 'text':
    case 'todo':
    case 'ranking':
      return {
        ...element,
        data: { ...element.data, x: g[0], y: g[1], w: g[2] },
      } as BoardElement
    case 'pen':
      return { ...element, data: { ...element.data, points: g } }
    case 'line':
      return {
        ...element,
        data: {
          ...element.data,
          from: { ...element.data.from, x: g[0], y: g[1] },
          to: { ...element.data.to, x: g[2], y: g[3] },
        },
      }
  }
}

function sameGeometry(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

/**
 * `to` drawn `t` of the way from where `from` is. Everything but the place and
 * the size is taken from `to`. Elements that cannot be blended, such as a
 * stroke that got more points, are `to`.
 */
export function between(
  from: BoardElement,
  to: BoardElement,
  t: number,
): BoardElement {
  const a = geometryOf(from)
  const b = geometryOf(to)
  if (from.type !== to.type || a.length !== b.length || t >= 1) {
    return to
  }
  return withGeometry(
    to,
    b.map((end, index) => a[index] + (end - a[index]) * t),
  )
}

export class Motion {
  private glides = new Map<string, Glide>()
  private entering = new Set<string>()
  private leaving = new Map<string, Leaving>()
  private exits = new Map<string, Exit>()
  private listeners = new Set<() => void>()
  private running = false
  /** When the last frame of a glide was drawn. */
  private lastFrame = 0
  private disposed = false

  private readonly scene: Scene
  private visible: () => Box | null
  private readonly reducedMotion: () => boolean
  private readonly now: () => number
  private readonly frame: (callback: () => void) => unknown
  private readonly timer: (callback: () => void, ms: number) => unknown

  /** Counts every change of what is shown. */
  revision = 0
  /**
   * The moment that is drawn: read once per change, so that every element of a
   * frame is drawn at the same moment. An arrow attached to a gliding note would
   * otherwise be drawn a little behind or ahead of the note.
   */
  private shownAt: number

  constructor(options: MotionOptions) {
    this.scene = options.scene
    this.visible = options.visible ?? (() => null)
    this.reducedMotion = options.reducedMotion ?? prefersReducedMotion
    this.now = options.now ?? (() => performance.now())
    this.frame =
      options.frame ?? ((callback) => requestAnimationFrame(() => callback()))
    this.timer = options.timer ?? ((callback, ms) => setTimeout(callback, ms))
    this.shownAt = this.now()
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  getRevision = () => this.revision

  /** Stops everything; nothing is animated any more. */
  dispose() {
    this.disposed = true
    this.glides.clear()
    this.entering.clear()
    this.leaving.clear()
    this.listeners.clear()
  }

  /** Tells where the part of the board that is on screen is, once it is known. */
  setVisible(visible: () => Box | null) {
    this.visible = visible
  }

  // ---- Reading, for drawing -------------------------------------------------------

  /** The element as it is to be drawn now: on its way if it glides, otherwise as it is. */
  displayed(element: BoardElement): BoardElement {
    const glide = this.glides.get(element.id)
    if (glide === undefined) {
      return element
    }
    const t = (this.shownAt - glide.start) / GLIDE_MS
    return between(glide.from, element, easeOut(Math.min(1, Math.max(0, t))))
  }

  isEntering(id: string): boolean {
    return this.entering.has(id)
  }

  isGliding(id: string): boolean {
    return this.glides.has(id)
  }

  /** Deleted sticky notes that are still leaving. */
  leavingElements(): readonly Leaving[] {
    return [...this.leaving.values()]
  }

  /**
   * The next time these elements are deleted, they leave this way, heading
   * for `toward` if it is given.
   */
  exitAs(
    ids: readonly string[],
    variant: ExitVariant,
    toward: Point | null = null,
  ) {
    ids.forEach((id) => this.exits.set(id, { variant, toward }))
  }

  /** Forgets ways to leave that were chosen but not used, as when a drop did not delete. */
  forgetExits(ids: readonly string[]) {
    ids.forEach((id) => this.exits.delete(id))
  }

  // ---- What the store says --------------------------------------------------------

  handle = (changes: readonly ElementChange[], cause: ChangeCause) => {
    if (this.disposed) {
      return
    }
    if (cause === 'load') {
      this.glides.clear()
      this.entering.clear()
      this.leaving.clear()
      this.exits.clear()
      this.changed()
      return
    }
    const reduced = this.reducedMotion()
    const many = changes.length > MAX_ANIMATED
    const still = reduced || many
    const view = many ? null : this.visible()
    const inView = (element: BoardElement) =>
      view === null || intersects(boundsOf(element, this.scene), view)

    for (const { id, before, after } of changes) {
      if (before === null && after !== null) {
        this.leaving.delete(id)
        if (!still && after.type === 'note' && inView(after)) {
          this.enter(id)
        }
      } else if (before !== null && after === null) {
        const shown = this.displayed(before)
        this.glides.delete(id)
        this.entering.delete(id)
        const exit = this.exits.get(id)
        this.exits.delete(id)
        if (many || !inView(shown)) {
          // Gone at once.
        } else if (exit !== undefined) {
          this.leave(
            shown,
            reduced ? 'fade' : exit.variant,
            reduced ? null : exit.toward,
          )
        } else if (!reduced && before.type === 'note') {
          this.leave(shown, 'shrink', null)
        }
      } else if (before !== null && after !== null) {
        const shown = this.displayed(before)
        if (
          still ||
          cause === 'gesture' ||
          sameGeometry(geometryOf(shown), geometryOf(after)) ||
          geometryOf(shown).length !== geometryOf(after).length ||
          !(inView(shown) || inView(after))
        ) {
          this.glides.delete(id)
        } else {
          this.glides.set(id, { from: shown, start: this.now() })
        }
      }
    }
    this.changed()
    this.run()
  }

  private enter(id: string) {
    this.entering.add(id)
    this.timer(() => {
      if (this.entering.delete(id)) {
        this.changed()
      }
    }, ENTER_MS)
  }

  private leave(
    element: BoardElement,
    variant: ExitVariant,
    toward: Point | null,
  ) {
    const entry = { element, variant, toward }
    this.leaving.set(element.id, entry)
    this.timer(() => {
      if (this.leaving.get(element.id) === entry) {
        this.leaving.delete(element.id)
        this.changed()
      }
    }, EXIT_DURATION[variant])
  }

  /** Draws again on every frame while something glides. */
  private run() {
    if (this.running || this.glides.size === 0) {
      return
    }
    this.running = true
    this.lastFrame = this.now()
    const tick = () => {
      if (this.disposed) {
        this.running = false
        return
      }
      const now = this.now()
      for (const glide of this.glides.values()) {
        // A frame came late: hold the glide back, so that it moves on no more
        // than a short step and the rest of the way still shows.
        const late = now - Math.max(this.lastFrame, glide.start)
        if (late > MAX_FRAME_STEP_MS) {
          glide.start += late - MAX_FRAME_STEP_MS
        }
      }
      this.lastFrame = now
      for (const [id, glide] of this.glides) {
        if (now - glide.start >= GLIDE_MS) {
          this.glides.delete(id)
        }
      }
      this.changed()
      if (this.glides.size > 0) {
        this.frame(tick)
      } else {
        this.running = false
      }
    }
    this.frame(tick)
  }

  private changed() {
    this.shownAt = this.now()
    this.revision++
    this.listeners.forEach((listener) => listener())
  }
}
