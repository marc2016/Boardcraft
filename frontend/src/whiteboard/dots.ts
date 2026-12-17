/**
 * Dot pools for dot voting (#314). A pool is a tray with a pile of dots for
 * each of its colours, one column each, below a strip on top. A drag on a
 * column pulls out a new dot of that colour, which then moves as a dragged
 * element does; the pool stays. The strip is where the pool itself is held and
 * moved, as on a note pad. A named pool writes the name of the person who
 * pulls a dot onto it; an anonymous one writes none, and the pull hides the
 * person's pointer from the others for a moment (see `BoardSync.hidePointer`).
 */

import { cornerAt, type PlaceSnap } from './actions'
import { boundsOf, intersects, type Point, type Scene } from './geometry'
import {
  newId,
  type BoardElement,
  type DotElement,
  type DotPoolElement,
  type ShapeColor,
} from './model'
import type { BoardStore } from './store'

/** The strip is a sixth of the pool's height, and never thinner than this, in board units. */
export const POOL_STRIP_MIN = 14

/** The side of a new dot, in board units. */
export const DOT_SIZE = 36

/** The most colours a pool offers. */
export const MAX_POOL_COLORS = 6

/** The longest name a dot carries, as the server allows it. */
export const DOT_NAME_MAX = 80

/** The colour of a new pool. */
export const NEW_POOL_COLORS: readonly ShapeColor[] = ['blue']

/** The gap between a pool and a dot taken beside it. */
export const DOT_GAP = 16

/** How long the pointer stays hidden from the others after an anonymous dot is let go, in milliseconds. */
export const HIDE_POINTER_AFTER = 1_500

/** How far down from its top the strip of a pool reaches, in board units. */
export function poolStripHeight(pool: DotPoolElement): number {
  return Math.min(pool.data.h / 2, Math.max(POOL_STRIP_MIN, pool.data.h / 6))
}

/** Whether a point on the board lies on the strip of a pool, rather than on its piles. */
export function onPoolStrip(pool: DotPoolElement, point: Point): boolean {
  return point.y < pool.data.y + poolStripHeight(pool)
}

/** The colour of the column a point on the piles lies in. */
export function columnColorAt(pool: DotPoolElement, point: Point): ShapeColor {
  const { x, w, colors } = pool.data
  const index = Math.floor(((point.x - x) / w) * colors.length)
  return colors[Math.max(0, Math.min(colors.length - 1, index))]
}

/** One dot of a pile: its middle and radius, in board units. */
export interface PileDot {
  x: number
  y: number
  r: number
}

/** The piles of a pool, one per colour from left to right: three dots each, two below and one on top. */
export function pilesOf(
  pool: DotPoolElement,
): { color: ShapeColor; dots: PileDot[] }[] {
  const { x, y, w, h, colors } = pool.data
  const strip = poolStripHeight(pool)
  const column = w / colors.length
  const bodyHeight = h - strip
  const r = Math.max(
    2,
    Math.min(column * 0.25, bodyHeight * 0.22, DOT_SIZE / 2),
  )
  const middleY = y + strip + bodyHeight / 2
  return colors.map((color, index) => {
    const middleX = x + column * (index + 0.5)
    return {
      color,
      dots: [
        { x: middleX - r * 0.75, y: middleY + r * 0.45, r },
        { x: middleX + r * 0.75, y: middleY + r * 0.45, r },
        { x: middleX, y: middleY - r * 0.55, r },
      ],
    }
  })
}

export function newPool(
  corner: Point,
  size: { w: number; h: number },
  z: number,
): DotPoolElement {
  return {
    id: newId(),
    type: 'dotpool',
    z,
    version: 0,
    data: {
      x: corner.x,
      y: corner.y,
      w: size.w,
      h: size.h,
      colors: [...NEW_POOL_COLORS],
    },
  }
}

/** Puts an anonymous pool of the size of a new note on the board, its middle at the point. */
export function placePool(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const size = store.newNoteSize()
  const pool = newPool(
    cornerAt({ x: center.x - size.w / 2, y: center.y - size.h / 2 }, snap),
    size,
    store.top(),
  )
  store.run(() => store.set(pool))
  store.select([pool.id])
  store.setTool('select')
}

/** Whether a dot of this pool carries no name. */
export function isAnonymousPool(pool: DotPoolElement): boolean {
  return pool.data.named !== true
}

/** Whether an element is a dot that carries no name. */
export function isAnonymousDot(element: BoardElement | undefined): boolean {
  return element?.type === 'dot' && element.data.name === undefined
}

/**
 * A new dot of a colour of the pool, its middle at the point: what a pull
 * starts with. It carries the name when the pool is named and there is one.
 */
export function pulledDot(
  pool: DotPoolElement,
  color: ShapeColor,
  center: Point,
  name: string | undefined,
  z: number,
): DotElement {
  const dot: DotElement = {
    id: newId(),
    type: 'dot',
    z,
    version: 0,
    data: {
      x: center.x - DOT_SIZE / 2,
      y: center.y - DOT_SIZE / 2,
      w: DOT_SIZE,
      h: DOT_SIZE,
      color,
    },
  }
  const named = name?.trim().slice(0, DOT_NAME_MAX)
  if (pool.data.named === true && named !== undefined && named !== '') {
    dot.data.name = named
  }
  return dot
}

/** The one selected pool, if exactly one element is selected and it is a pool. */
export function selectedPool(store: BoardStore): DotPoolElement | undefined {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'dotpool'
    ? selected[0]
    : undefined
}

/**
 * Where a dot taken beside the pool goes: to its right, in a column from the
 * top down, past whatever lies there already, so that dots taken one after
 * another line up.
 */
export function placeDotBeside(
  pool: DotPoolElement,
  elements: readonly BoardElement[],
  scene: Scene,
): Point {
  const others = elements
    .filter((element) => element.id !== pool.id)
    .map((element) => boundsOf(element, scene))
  const step = DOT_SIZE + DOT_GAP / 2
  const rows = Math.max(1, Math.floor(pool.data.h / step))
  for (let i = 0; i < rows * 10; i += 1) {
    const box = {
      x: pool.data.x + pool.data.w + DOT_GAP + Math.floor(i / rows) * step,
      y: pool.data.y + (i % rows) * step,
      w: DOT_SIZE,
      h: DOT_SIZE,
    }
    if (!others.some((other) => intersects(box, other))) {
      return { x: box.x + DOT_SIZE / 2, y: box.y + DOT_SIZE / 2 }
    }
  }
  return {
    x: pool.data.x + pool.data.w + DOT_GAP + DOT_SIZE / 2,
    y: pool.data.y + DOT_SIZE / 2,
  }
}

/** Takes a dot of the first colour of the one selected pool and lays it beside the pool, selected. */
export function takeDotBeside(store: BoardStore): boolean {
  const pool = selectedPool(store)
  if (pool === undefined || !store.canEdit) {
    return false
  }
  const at = placeDotBeside(pool, store.all(), store.scene)
  const dot = pulledDot(
    pool,
    pool.data.colors[0],
    at,
    store.me?.name,
    store.top(),
  )
  store.run(() => store.set(dot))
  store.select([dot.id])
  return true
}

/** Switches a colour of the selected pool on or off; the last colour stays on, and no more than six are on. */
export function togglePoolColor(store: BoardStore, color: ShapeColor) {
  const pool = selectedPool(store)
  if (pool === undefined || !store.canEdit || pool.data.locked === true) {
    return
  }
  const has = pool.data.colors.includes(color)
  if (has && pool.data.colors.length === 1) {
    return
  }
  if (!has && pool.data.colors.length >= MAX_POOL_COLORS) {
    return
  }
  const colors = has
    ? pool.data.colors.filter((other) => other !== color)
    : [...pool.data.colors, color]
  store.run(() => store.set({ ...pool, data: { ...pool.data, colors } }))
}

/** Makes the selected pool named or anonymous. */
export function setPoolNamed(store: BoardStore, named: boolean) {
  const pool = selectedPool(store)
  if (
    pool === undefined ||
    !store.canEdit ||
    pool.data.locked === true ||
    (pool.data.named === true) === named
  ) {
    return
  }
  const data = { ...pool.data }
  if (named) {
    data.named = true
  } else {
    delete data.named
  }
  store.run(() => store.set({ ...pool, data }))
}
