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
