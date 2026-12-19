/**
 * Side panels that can be moved and resized (#357): the assistant and the
 * chat sit at the right edge of a board until a person drags them somewhere
 * else or makes them larger. Where they are is kept per person and panel in
 * the browser, not per board, and fitted into the window when it gets
 * smaller. On a phone the panels cover the screen as before.
 */

export type PanelKind = 'assistant' | 'chat'

export interface PanelBox {
  x: number
  y: number
  w: number
  h: number
}

/** The space kept between a panel and the edges of the window. */
export const PANEL_MARGIN = 12
export const PANEL_MIN_WIDTH = 280
export const PANEL_MIN_HEIGHT = 320
/** How far an arrow key moves or resizes a panel. */
export const PANEL_STEP = 16

export function panelKey(kind: PanelKind): string {
  return `boardcraft.panel.${kind}`
}

/** A box made to fit the window: no smaller than the least size, no larger than the window, and inside it. */
export function fitted(
  box: PanelBox,
  window: { w: number; h: number },
): PanelBox {
  const most = {
    w: Math.max(PANEL_MIN_WIDTH, window.w - 2 * PANEL_MARGIN),
    h: Math.max(PANEL_MIN_HEIGHT, window.h - 2 * PANEL_MARGIN),
  }
  const w = Math.round(Math.min(Math.max(box.w, PANEL_MIN_WIDTH), most.w))
  const h = Math.round(Math.min(Math.max(box.h, PANEL_MIN_HEIGHT), most.h))
  const x = Math.round(
    Math.min(
      Math.max(box.x, PANEL_MARGIN),
      Math.max(PANEL_MARGIN, window.w - PANEL_MARGIN - w),
    ),
  )
  const y = Math.round(
    Math.min(
      Math.max(box.y, PANEL_MARGIN),
      Math.max(PANEL_MARGIN, window.h - PANEL_MARGIN - h),
    ),
  )
  return { x, y, w, h }
}

/** The sides a resize drags: any of left, right, top and bottom. */
export type Edges = {
  left?: boolean
  right?: boolean
  top?: boolean
  bottom?: boolean
}

/** A box after a drag of its edges by dx and dy; the opposite edges stay. */
export function resized(
  box: PanelBox,
  edges: Edges,
  dx: number,
  dy: number,
): PanelBox {
  let { x, y, w, h } = box
  if (edges.right) {
    w = Math.max(PANEL_MIN_WIDTH, w + dx)
  }
  if (edges.left) {
    const nextW = Math.max(PANEL_MIN_WIDTH, w - dx)
    x += w - nextW
    w = nextW
  }
  if (edges.bottom) {
    h = Math.max(PANEL_MIN_HEIGHT, h + dy)
  }
  if (edges.top) {
    const nextH = Math.max(PANEL_MIN_HEIGHT, h - dy)
    y += h - nextH
    h = nextH
  }
  return { x, y, w, h }
}
