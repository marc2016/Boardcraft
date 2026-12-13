/**
 * What lies in a room (#270): every element other than a room whose middle is
 * inside the room's frame. It moves with the room; resizing the room leaves it.
 */

import { boundsOf, type Scene } from './geometry'
import type { BoardElement, RoomElement } from './model'

function middleOf(element: BoardElement, scene: Scene) {
  const box = boundsOf(element, scene)
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

/** Whether the element lies in the room: its middle is inside the room's frame. Rooms lie in none. */
export function liesIn(
  element: BoardElement,
  room: RoomElement,
  scene: Scene,
): boolean {
  if (element.type === 'room') {
    return false
  }
  const { x, y, w, h } = room.data
  const middle = middleOf(element, scene)
  return (
    middle.x >= x && middle.x <= x + w && middle.y >= y && middle.y <= y + h
  )
}

/** The elements that lie in the room, in board order. */
export function contentsOf(
  room: RoomElement,
  all: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  return all.filter((element) => liesIn(element, room, scene))
}

/** Whether the element lies in one of the rooms. */
export function liesInAny(
  element: BoardElement,
  rooms: readonly RoomElement[],
  scene: Scene,
): boolean {
  return rooms.some((room) => liesIn(element, room, scene))
}

/** The rooms among the elements. */
export function roomsAmong(elements: readonly BoardElement[]): RoomElement[] {
  return elements.filter((element) => element.type === 'room')
}
