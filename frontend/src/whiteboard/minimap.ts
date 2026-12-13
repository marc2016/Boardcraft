/**
 * The arithmetic of the minimap: which part of the board it shows, and how
 * points go between the board and the minimap.
 */

import { union, type Box, type Point } from './geometry'

export const MINIMAP_SIZE = { w: 192, h: 128 }
/** Room around the content, as a share of its size. */
const MARGIN = 0.05

export const MINIMAP_KEY = 'boardcraft.board.minimap'

/** What the minimap shows and how: board point = (map point - offset) / scale + extent corner. */
export interface MinimapFrame {
  extent: Box
  scale: number
  /** Where the extent's corner lies in the minimap, so that it is centred. */
  offset: Point
}

/** The part of the board the minimap shows: everything on it and the view, with a margin. */
export function minimapFrame(
  bounds: readonly Box[],
  view: Box,
  size = MINIMAP_SIZE,
): MinimapFrame {
  const all = union([...bounds, view])!
  const extent = {
    x: all.x - all.w * MARGIN,
    y: all.y - all.h * MARGIN,
    w: all.w * (1 + 2 * MARGIN),
    h: all.h * (1 + 2 * MARGIN),
  }
  const scale = Math.min(
    size.w / Math.max(extent.w, 1),
    size.h / Math.max(extent.h, 1),
  )
  return {
    extent,
    scale,
    offset: {
      x: (size.w - extent.w * scale) / 2,
      y: (size.h - extent.h * scale) / 2,
    },
  }
}

export function toMinimap(frame: MinimapFrame, box: Box): Box {
  return {
    x: frame.offset.x + (box.x - frame.extent.x) * frame.scale,
    y: frame.offset.y + (box.y - frame.extent.y) * frame.scale,
    w: box.w * frame.scale,
    h: box.h * frame.scale,
  }
}

export function fromMinimap(frame: MinimapFrame, point: Point): Point {
  return {
    x: frame.extent.x + (point.x - frame.offset.x) / frame.scale,
    y: frame.extent.y + (point.y - frame.offset.y) / frame.scale,
  }
}

/** Whether the minimap is shown, as chosen on this device. Off at first. */
export function readMinimap(): boolean {
  try {
    return localStorage.getItem(MINIMAP_KEY) === 'on'
  } catch {
    return false
  }
}

export function storeMinimap(on: boolean) {
  try {
    localStorage.setItem(MINIMAP_KEY, on ? 'on' : 'off')
  } catch {
    // The choice then holds until the page is closed.
  }
}
