/**
 * Anonymous areas (#322): rooms marked `anonymous`. Whoever works in one is not
 * shown to the others: neither their pointer nor what they select there.
 */

import type { Box, Point, Scene } from './geometry'
import { newId, type BoardElement, type RoomElement } from './model'
import { liesIn } from './roomContents'
import { ROOM_COLOR, ROOM_MIN } from './roomLayout'
import type { BoardStore } from './store'

/** The size of an area placed by a click. */
export const AREA_SIZE = { w: 800, h: 600 }

export function isAnonymousArea(
  element: BoardElement | undefined,
): element is RoomElement {
  return element?.type === 'room' && element.data.anonymous === true
}

/** The anonymous areas among the elements. */
export function anonymousAreas(
  elements: readonly BoardElement[],
): RoomElement[] {
  return elements.filter(isAnonymousArea)
}

/** Whether the point of the board lies inside one of the areas. */
export function inAnonymousArea(
  point: Point,
  areas: readonly RoomElement[],
): boolean {
  return areas.some(
    ({ data: { x, y, w, h } }) =>
      point.x >= x && point.x <= x + w && point.y >= y && point.y <= y + h,
  )
}

/** Whether the element lies in one of the areas, by its middle, as what a room carries. */
export function liesInAnonymousArea(
  element: BoardElement | undefined,
  areas: readonly RoomElement[],
  scene: Scene,
): boolean {
  return (
    element !== undefined && areas.some((area) => liesIn(element, area, scene))
  )
}

/** A new anonymous area on the box, grown to the smallest size a room may have. */
export function newAnonymousArea(box: Box, z: number): RoomElement {
  return {
    id: newId(),
    type: 'room',
    z,
    version: 0,
    data: {
      x: box.x,
      y: box.y,
      w: Math.max(box.w, ROOM_MIN.w),
      h: Math.max(box.h, ROOM_MIN.h),
      label: '',
      color: ROOM_COLOR,
      anonymous: true,
    },
  }
}

/** A new area of the default size, centred on the point. */
export function anonymousAreaAt(point: Point, z: number): RoomElement {
  return newAnonymousArea(
    {
      x: Math.round(point.x - AREA_SIZE.w / 2),
      y: Math.round(point.y - AREA_SIZE.h / 2),
      ...AREA_SIZE,
    },
    z,
  )
}

/** Puts a new anonymous area of the default size on the board, centred on the point, and selects it. */
export function placeAnonymousArea(store: BoardStore, center: Point) {
  if (!store.canEdit) {
    return
  }
  const area = anonymousAreaAt(center, store.top())
  store.run(() => store.set(area))
  store.select([area.id])
  store.setTool('select')
}
