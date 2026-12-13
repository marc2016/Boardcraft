/** The edge of the window the toolbar lies at, which the person chooses and the device remembers. */

export type Edge = 'bottom' | 'top' | 'left' | 'right'
const EDGES: readonly Edge[] = ['bottom', 'top', 'left', 'right']
export const TOOLBAR_EDGE_KEY = 'boardcraft.board.toolbar-edge'
/** Where there is too little room, the toolbar stays at the bottom. */
export const CRAMPED_VIEWPORT = '(max-width: 767px), (max-height: 499px)'

export function readEdge(): Edge {
  try {
    const stored = localStorage.getItem(TOOLBAR_EDGE_KEY)
    if (EDGES.includes(stored as Edge)) {
      return stored as Edge
    }
  } catch {
    // Without storage the toolbar starts at the bottom every time.
  }
  return 'bottom'
}

export function storeEdge(edge: Edge) {
  try {
    localStorage.setItem(TOOLBAR_EDGE_KEY, edge)
  } catch {
    // The choice then holds until the page is closed.
  }
}

/** The edge of the window that is nearest to a point. */
export function nearestEdge(x: number, y: number): Edge {
  const distances: Record<Edge, number> = {
    left: x,
    right: window.innerWidth - x,
    top: y,
    bottom: window.innerHeight - y,
  }
  return EDGES.reduce((nearest, edge) =>
    distances[edge] < distances[nearest] ? edge : nearest,
  )
}

export const TOOLBAR_DOUBLE_KEY = 'boardcraft.board.toolbar-double'

/** Whether the toolbar is folded into two rows or columns on this device. */
export function readDouble(): boolean {
  try {
    return localStorage.getItem(TOOLBAR_DOUBLE_KEY) === 'true'
  } catch {
    return false
  }
}

export function storeDouble(double: boolean) {
  try {
    if (double) {
      localStorage.setItem(TOOLBAR_DOUBLE_KEY, 'true')
    } else {
      localStorage.removeItem(TOOLBAR_DOUBLE_KEY)
    }
  } catch {
    // The choice then holds until the page is closed.
  }
}

/**
 * Where the toolbar lies away from the middle of its edge: its centre as
 * fractions of the board screen, and whether it is docked at its edge or
 * floats. Without a spot it lies at the middle of its edge.
 */
export interface Spot {
  x: number
  y: number
  docked: boolean
}

export const TOOLBAR_SPOT_KEY = 'boardcraft.board.toolbar-spot'

export function readSpot(): Spot | null {
  try {
    const stored = JSON.parse(localStorage.getItem(TOOLBAR_SPOT_KEY) ?? 'null')
    if (
      stored !== null &&
      typeof stored.x === 'number' &&
      typeof stored.y === 'number' &&
      Number.isFinite(stored.x) &&
      Number.isFinite(stored.y)
    ) {
      return {
        x: Math.min(1, Math.max(0, stored.x)),
        y: Math.min(1, Math.max(0, stored.y)),
        docked: stored.docked === true,
      }
    }
  } catch {
    // A spot that cannot be read puts the toolbar back at the middle of its edge.
  }
  return null
}

export function storeSpot(spot: Spot | null) {
  try {
    if (spot === null) {
      localStorage.removeItem(TOOLBAR_SPOT_KEY)
    } else {
      localStorage.setItem(TOOLBAR_SPOT_KEY, JSON.stringify(spot))
    }
  } catch {
    // The place then holds until the page is closed.
  }
}

/** A box on the board screen, in pixels from its top left corner. */
export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** The room the toolbar keeps from the edges of the board screen. */
export const TOOLBAR_MARGIN = 12
/** At the top, the docked toolbar lies below the islands in the corners (4.25rem). */
const TOP_MARGIN = 68
/** How close to an edge, or to its middle, the toolbar snaps to it. */
export const SNAP = 48
/** How much further from an edge than SNAP the pointer may be let go to turn the bar there. */
const TURN = 48
/** The room the toolbar keeps from another island it was let go on. */
const CLEARANCE = 8

const MARGINS: Record<Edge, number> = {
  bottom: TOOLBAR_MARGIN,
  top: TOP_MARGIN,
  left: TOOLBAR_MARGIN,
  right: TOOLBAR_MARGIN,
}

export function isUpright(edge: Edge) {
  return edge === 'left' || edge === 'right'
}

function clamp(value: number, low: number, high: number) {
  return Math.max(low, Math.min(value, Math.max(low, high)))
}

/**
 * The top left corner of a toolbar of the given size at a spot, kept inside
 * the board screen. Docked, it keeps the margin of its edge.
 */
export function placeAt(
  edge: Edge,
  spot: Spot,
  size: { width: number; height: number },
  view: { width: number; height: number },
): { left: number; top: number } {
  let left = clamp(
    spot.x * view.width - size.width / 2,
    TOOLBAR_MARGIN,
    view.width - TOOLBAR_MARGIN - size.width,
  )
  let top = clamp(
    spot.y * view.height - size.height / 2,
    TOOLBAR_MARGIN,
    view.height - TOOLBAR_MARGIN - size.height,
  )
  if (spot.docked) {
    if (edge === 'bottom') top = view.height - MARGINS.bottom - size.height
    if (edge === 'top') top = MARGINS.top
    if (edge === 'left') left = MARGINS.left
    if (edge === 'right') left = view.width - MARGINS.right - size.width
  }
  return { left, top }
}

function overlaps(a: Box, b: Box) {
  return (
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height
  )
}

/**
 * Moves a box just clear of the islands it lies on, the shorter way out and
 * inside the board screen. A docked box only moves along its edge.
 */
function clear(
  box: Box,
  islands: readonly Box[],
  view: { width: number; height: number },
  along: 'x' | 'y' | 'both',
): Box {
  let current = box
  // A few rounds, since getting clear of one island can lead onto another.
  for (let round = 0; round < 4; round++) {
    const island = islands.find((other) => overlaps(current, other))
    if (island === undefined) {
      return current
    }
    const moves: Box[] = []
    if (along !== 'y') {
      moves.push(
        { ...current, left: island.left - CLEARANCE - current.width },
        { ...current, left: island.left + island.width + CLEARANCE },
      )
    }
    if (along !== 'x') {
      moves.push(
        { ...current, top: island.top - CLEARANCE - current.height },
        { ...current, top: island.top + island.height + CLEARANCE },
      )
    }
    const inside = moves.filter(
      (move) =>
        move.left >= TOOLBAR_MARGIN &&
        move.top >= TOOLBAR_MARGIN &&
        move.left + move.width <= view.width - TOOLBAR_MARGIN &&
        move.top + move.height <= view.height - TOOLBAR_MARGIN,
    )
    if (inside.length === 0) {
      return current
    }
    const distance = (move: Box) =>
      Math.abs(move.left - current.left) + Math.abs(move.top - current.top)
    current = inside.reduce((best, move) =>
      distance(move) < distance(best) ? move : best,
    )
  }
  return current
}

/**
 * Where the toolbar goes when it is let go: the box it was dropped in, the
 * pointer, the edge it had, the size of the board screen and the other islands.
 *
 * Near an edge of its own orientation it docks there, at the point along the
 * edge, or at the middle when close to it. Near a side edge with the pointer
 * (or the top or bottom, for an upright bar) it turns and docks there.
 * Elsewhere it floats and keeps its orientation.
 */
export function letGo(
  box: Box,
  pointer: { x: number; y: number },
  edge: Edge,
  view: { width: number; height: number },
  islands: readonly Box[],
): { edge: Edge; spot: Spot | null } {
  const sides: Record<Edge, number> = {
    left: box.left - MARGINS.left,
    right: view.width - box.left - box.width - MARGINS.right,
    top: box.top - MARGINS.top,
    bottom: view.height - box.top - box.height - MARGINS.bottom,
  }
  const pointerTo: Record<Edge, number> = {
    left: pointer.x,
    right: view.width - pointer.x,
    top: pointer.y,
    bottom: view.height - pointer.y,
  }
  const upright = isUpright(edge)
  const own: Edge[] = upright ? ['left', 'right'] : ['top', 'bottom']
  const across: Edge[] = upright ? ['top', 'bottom'] : ['left', 'right']
  const nearest = (edges: Edge[], distances: Record<Edge, number>) =>
    edges
      .filter((candidate) => distances[candidate] <= SNAP)
      .sort((a, b) => distances[a] - distances[b])[0]
  // Turning takes the pointer near that edge, or the bar pushed against it.
  const towards: Record<Edge, number> = {
    left: sides.left <= 0 ? 0 : pointerTo.left - TURN,
    right: sides.right <= 0 ? 0 : pointerTo.right - TURN,
    top: sides.top <= 0 ? 0 : pointerTo.top - TURN,
    bottom: sides.bottom <= 0 ? 0 : pointerTo.bottom - TURN,
  }
  const docked = nearest(own, sides) ?? nearest(across, towards)

  if (docked !== undefined) {
    const turned = isUpright(docked) !== upright
    // Turned, the bar's length lies the other way, its middle near the pointer.
    const size = turned
      ? { width: box.height, height: box.width }
      : { width: box.width, height: box.height }
    const centre = turned
      ? pointer
      : { x: box.left + box.width / 2, y: box.top + box.height / 2 }
    const alongX = !isUpright(docked)
    const middle = alongX ? view.width / 2 : view.height / 2
    const at = alongX ? centre.x : centre.y
    if (Math.abs(at - middle) <= SNAP) {
      return { edge: docked, spot: null }
    }
    // Docked along an edge: the bar keeps clear of the islands by moving along it.
    const length = alongX ? size.width : size.height
    const start = clamp(
      at - length / 2,
      TOOLBAR_MARGIN,
      (alongX ? view.width : view.height) - TOOLBAR_MARGIN - length,
    )
    const { left, top } = placeAt(
      docked,
      { x: 0, y: 0, docked: true },
      size,
      view,
    )
    const placed = clear(
      alongX ? { ...size, left: start, top } : { ...size, left, top: start },
      islands,
      view,
      alongX ? 'x' : 'y',
    )
    return {
      edge: docked,
      spot: {
        x: (placed.left + placed.width / 2) / view.width,
        y: (placed.top + placed.height / 2) / view.height,
        docked: true,
      },
    }
  }

  const inside = {
    ...box,
    left: clamp(
      box.left,
      TOOLBAR_MARGIN,
      view.width - TOOLBAR_MARGIN - box.width,
    ),
    top: clamp(
      box.top,
      TOOLBAR_MARGIN,
      view.height - TOOLBAR_MARGIN - box.height,
    ),
  }
  const placed = clear(inside, islands, view, 'both')
  return {
    edge,
    spot: {
      x: (placed.left + placed.width / 2) / view.width,
      y: (placed.top + placed.height / 2) / view.height,
      docked: false,
    },
  }
}

/**
 * The side of the window the toolbar faces away from, for its flyouts: they
 * open towards the middle of the board screen.
 */
export function facing(
  edge: Edge,
  centre: { x: number; y: number },
  view: { width: number; height: number },
): Edge {
  if (isUpright(edge)) {
    return centre.x < view.width / 2 ? 'left' : 'right'
  }
  return centre.y < view.height / 2 ? 'top' : 'bottom'
}
