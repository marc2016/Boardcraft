import { boundsOf, type Box, type Scene } from './geometry'
import { drawOrder } from './ink'
import type { BoardElement } from './model'

/**
 * Elements that let what lies below show through, so that they hide no
 * buttons: free text, ink, lines, emoji and icons, voting dots, and the areas
 * that lie below everything else.
 */
const SEE_THROUGH: ReadonlySet<BoardElement['type']> = new Set([
  'text',
  'pen',
  'line',
  'icon',
  'emoji',
  'dot',
  'room',
  'matrix',
])

/** Whether the boxes share more than an edge. */
function overlaps(a: Box, b: Box): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  )
}

function hides(element: BoardElement): boolean {
  if (SEE_THROUGH.has(element.type)) {
    return false
  }
  return element.type !== 'shape' || element.data.fill
}

/**
 * Whether an element drawn above the one with the id covers part of the area,
 * in board units (#405). The buttons and texts that some elements show in
 * layers above the board hide where this is true, so that they don't show
 * through, or can be pressed through, what was put on top of them.
 */
export function isCovered(
  ordered: readonly BoardElement[],
  scene: Scene,
  id: string,
  area: Box,
): boolean {
  const order = drawOrder(ordered, scene)
  const at = order.findIndex((element) => element.id === id)
  if (at === -1) {
    return false
  }
  for (let index = at + 1; index < order.length; index++) {
    const element = order[index]
    if (hides(element) && overlaps(boundsOf(element, scene), area)) {
      return true
    }
  }
  return false
}
