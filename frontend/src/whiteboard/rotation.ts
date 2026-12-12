/**
 * Turning elements. Notes, shapes, free text, icons, emoji and images carry
 * their angle in `data.rotation` and are drawn turned around the centre of
 * their upright frame. A selection turns as a whole around the centre of its
 * bounds: what turns turns and moves along, strokes turn point by point, and
 * the free ends of lines turn while attached ends follow their elements.
 */

import {
  boundsOf,
  centerOf,
  frameOf,
  isRotatable,
  moved,
  rotationOf,
  turned,
  union,
  withRotation,
  type Point,
  type Scene,
} from './geometry'
import { withInk } from './ink'
import { isLocked, type BoardElement, type LineEnd } from './model'
import type { BoardStore } from './store'

/** The SVG transform that turns an element around the centre of its frame, or none for an upright one. */
export function turnOf(element: BoardElement): string | undefined {
  const degrees = rotationOf(element)
  if (degrees === 0) {
    return undefined
  }
  const center = centerOf(frameOf(element, () => undefined))
  return `rotate(${degrees} ${center.x} ${center.y})`
}

/** Within this many degrees of upright, a quarter or upside down, a turn snaps to it. */
export const SNAP_ANGLE = 4
/** The step Shift turns in. */
export const ANGLE_STEP = 15

/** The angle a turn ends at: in steps of 15° with Shift, otherwise snapped near the quarters. */
export function snappedAngle(degrees: number, steps: boolean): number {
  if (steps) {
    return Math.round(degrees / ANGLE_STEP) * ANGLE_STEP
  }
  const quarter = Math.round(degrees / 90) * 90
  return Math.abs(degrees - quarter) <= SNAP_ANGLE ? quarter : degrees
}

/** Whether these elements can be turned together: nothing locked, everything turns, is a stroke or a line, and not only lines. */
export function canTurn(elements: readonly BoardElement[]): boolean {
  return (
    elements.length > 0 &&
    elements.every(
      (element) =>
        !isLocked(element) &&
        (isRotatable(element) ||
          element.type === 'pen' ||
          element.type === 'line'),
    ) &&
    elements.some((element) => element.type !== 'line')
  )
}

/** Whether the selection offers turning: to editors, see `canTurn`. */
export function canRotate(store: BoardStore): boolean {
  return store.canEdit && canTurn(store.selected())
}

/** The centre a selection turns around: that of its bounds. */
export function pivotOf(
  elements: readonly BoardElement[],
  scene: Scene,
): Point | null {
  const box = union(elements.map((element) => boundsOf(element, scene)))
  return box === null ? null : centerOf(box)
}

/** The element turned by `degrees` around `pivot`. Elements that do not turn only move along. */
export function turnedAround<T extends BoardElement>(
  element: T,
  pivot: Point,
  degrees: number,
  scene: Scene,
): T {
  if (degrees === 0) {
    return element
  }
  switch (element.type) {
    case 'pen':
      return {
        ...element,
        data: {
          ...element.data,
          points: element.data.points.flatMap((_, index, points) => {
            if (index % 2 === 1) {
              return []
            }
            const point = turned(
              { x: points[index], y: points[index + 1] },
              pivot,
              degrees,
            )
            return [neat(point.x), neat(point.y)]
          }),
        },
      }
    case 'line': {
      // An attached end follows its element; a free end turns.
      const end = (lineEnd: LineEnd): LineEnd => {
        if (lineEnd.element !== undefined) {
          return lineEnd
        }
        const point = turned(lineEnd, pivot, degrees)
        return { ...lineEnd, x: neat(point.x), y: neat(point.y) }
      }
      return {
        ...element,
        data: {
          ...element.data,
          from: end(element.data.from),
          to: end(element.data.to),
        },
      }
    }
    default: {
      const center = centerOf(frameOf(element, scene))
      const to = turned(center, pivot, degrees)
      const shifted = moved(
        element,
        neat(to.x - center.x),
        neat(to.y - center.y),
      )
      return withRotation(shifted, rotationOf(element) + degrees)
    }
  }
}

function neat(value: number): number {
  return Math.round(value * 100) / 100
}

/** What turns with the selection: the selected elements and the ink of their notes. */
export function turning(store: BoardStore): BoardElement[] {
  const selected = store.selected()
  return withInk(selected, store.everything(), store.scene)
}

/** Turns the selection by `degrees` around the centre of its bounds, as one step. */
export function rotateSelection(store: BoardStore, degrees: number) {
  if (!canRotate(store)) {
    return
  }
  const pivot = pivotOf(store.selected(), store.scene)
  if (pivot === null) {
    return
  }
  const elements = turning(store)
  store.run(() =>
    elements.forEach((element) =>
      store.set(turnedAround(element, pivot, degrees, store.scene)),
    ),
  )
}

/** Whether a selected element is turned, so that "Straighten" applies. */
export function selectionTurned(store: BoardStore): boolean {
  return (
    store.canEdit &&
    store
      .selected()
      .some((element) => !isLocked(element) && rotationOf(element) !== 0)
  )
}

/**
 * Sets every selected element upright around its own centre, as one step. The
 * ink of a note turns back with it.
 */
export function straightenSelection(store: BoardStore) {
  if (!selectionTurned(store)) {
    return
  }
  const scene = store.scene
  store.run(() => {
    for (const element of store.selected()) {
      const degrees = rotationOf(element)
      if (isLocked(element) || degrees === 0) {
        continue
      }
      const pivot = centerOf(frameOf(element, scene))
      store.set(withRotation(element, 0))
      if (element.type === 'note') {
        for (const stroke of withInk([element], store.everything(), scene)) {
          if (stroke.type === 'pen') {
            store.set(turnedAround(stroke, pivot, -degrees, scene))
          }
        }
      }
    }
  })
}
