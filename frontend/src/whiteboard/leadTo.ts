import { FREE_ROOM } from './actions'
import { boundsOf, union } from './geometry'
import { GLIDE_DURATION, viewAround } from './highlights'
import { reducedMotion } from './notices'
import type { BoardElement } from './model'
import { MIN_ZOOM, type BoardStore } from './store'

/**
 * The elements a pointer means: those with its ids, and for the id of a group,
 * as the assistant names a drawing of pen strokes (#426), the group's elements.
 */
export function pointedIds(
  all: readonly BoardElement[],
  ids: readonly string[],
): string[] {
  const wanted = new Set(ids)
  return all
    .filter(
      (element) =>
        wanted.has(element.id) ||
        (element.data.group !== undefined && wanted.has(element.data.group)),
    )
    .map((element) => element.id)
}

/**
 * Leads the person to elements an answer of the assistant points to (#346):
 * the view glides so that they fit, and they glow for this person only. On a
 * phone, where the assistant covers the board, its panel gives way.
 */
export function leadTo(store: BoardStore, pointed: readonly string[]) {
  const ids = pointedIds(store.all(), pointed)
  const box = union(
    ids.flatMap((id) => {
      const element = store.get(id)
      return element === undefined ? [] : [boundsOf(element, store.scene)]
    }),
  )
  if (box === null) {
    return
  }
  const room = {
    top: FREE_ROOM.top,
    bottom: window.innerHeight - FREE_ROOM.bottom,
    left: 0,
    right: window.innerWidth,
  }
  store.pointTo(
    ids,
    viewAround(box, store.view, room, MIN_ZOOM),
    reducedMotion() ? 0 : GLIDE_DURATION,
    window.matchMedia('(max-width: 767px)').matches,
  )
}
