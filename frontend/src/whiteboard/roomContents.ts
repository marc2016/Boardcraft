/**
 * What lies in a room (#270) or a 2×2 matrix (#387): every element whose
 * middle is inside its frame, apart from rooms, and for a matrix apart from
 * other matrices too. It moves with the room or the matrix; resizing a room
 * leaves it, resizing a matrix keeps it in its place among the quadrants.
 */

import { boundsOf, type Scene } from './geometry'
import type { BoardElement, MatrixElement, RoomElement } from './model'

/** An element that carries what lies in it: a room or a matrix. */
export type Container = RoomElement | MatrixElement

export function isContainer(
  element: BoardElement | undefined,
): element is Container {
  return element?.type === 'room' || element?.type === 'matrix'
}

function middleOf(element: BoardElement, scene: Scene) {
  const box = boundsOf(element, scene)
  return { x: box.x + box.w / 2, y: box.y + box.h / 2 }
}

/**
 * Whether the element lies in the room or matrix: its middle is inside its
 * frame. Rooms lie in none; a matrix lies in a room but in no matrix.
 */
export function liesIn(
  element: BoardElement,
  container: Container,
  scene: Scene,
): boolean {
  if (
    element.type === 'room' ||
    (container.type === 'matrix' && element.type === 'matrix') ||
    element.id === container.id
  ) {
    return false
  }
  const { x, y, w, h } = container.data
  const middle = middleOf(element, scene)
  return (
    middle.x >= x && middle.x <= x + w && middle.y >= y && middle.y <= y + h
  )
}

/** The elements that lie in the room or matrix, in board order. */
export function contentsOf(
  container: Container,
  all: readonly BoardElement[],
  scene: Scene,
): BoardElement[] {
  return all.filter((element) => liesIn(element, container, scene))
}

/** Whether the element lies in one of the rooms or matrices. */
export function liesInAny(
  element: BoardElement,
  containers: readonly Container[],
  scene: Scene,
): boolean {
  return containers.some((container) => liesIn(element, container, scene))
}

/** The rooms among the elements. */
export function roomsAmong(elements: readonly BoardElement[]): RoomElement[] {
  return elements.filter((element) => element.type === 'room')
}

/** The rooms and matrices among the elements. */
export function containersAmong(
  elements: readonly BoardElement[],
): Container[] {
  return elements.filter(isContainer)
}
