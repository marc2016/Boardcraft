/**
 * The markers of the docking points: where they are drawn around an element,
 * how close the pointer has to come to them, and for which element they are
 * shown because of the selection.
 */

import { dockPoint, sideNormal, type Point, type Scene } from './geometry'
import { isAttachable, SIDES, type AttachableElement, type Side } from './model'
import type { BoardStore } from './store'

/** How far outside the middle of a side its marker lies, in pixels of the screen. */
export const MARKER_OFFSET = 20
export const MARKER_RADIUS = 5
/** How close the pointer has to be to a marker to press it. */
export const MARKER_REACH = 10
/** How close an end has to be let go to a marker or the middle of a side to dock there. */
export const DOCK_REACH = 16

/** The element whose markers the selection shows: the only one selected. */
export function dockableSelection(
  store: BoardStore,
): AttachableElement | undefined {
  if (!store.canEdit || store.selection.length !== 1) {
    return undefined
  }
  const element = store.get(store.selection[0])
  return element !== undefined && isAttachable(element) ? element : undefined
}

/** Where the marker of a side lies on the screen. */
export function markerPoint(
  element: AttachableElement,
  side: Side,
  scene: Scene,
  toScreen: (point: Point) => Point,
): Point {
  const dock = toScreen(dockPoint(element, side, scene))
  const out = sideNormal(element, side)
  return {
    x: dock.x + out.x * MARKER_OFFSET,
    y: dock.y + out.y * MARKER_OFFSET,
  }
}

/** The side whose marker is within `reach` of a point on the screen, the nearest if several are. */
export function markerAt(
  element: AttachableElement,
  screen: Point,
  scene: Scene,
  toScreen: (point: Point) => Point,
  reach = MARKER_REACH,
): Side | undefined {
  let nearest: Side | undefined
  let nearestDistance = Infinity
  for (const side of SIDES) {
    const marker = markerPoint(element, side, scene, toScreen)
    const distance = Math.hypot(screen.x - marker.x, screen.y - marker.y)
    if (distance <= reach && distance < nearestDistance) {
      nearest = side
      nearestDistance = distance
    }
  }
  return nearest
}
