/** Gliding the view to a part of the board, as the breakout (#270) does. */

import { FREE_ROOM } from './actions'
import type { Box } from './geometry'
import { GLIDE_DURATION, viewAround, type Room } from './highlights'
import { MIN_ZOOM, type BoardStore } from './store'

/** Below the islands at the top, the timer and the breakout bar among them. */
const BELOW_THE_BARS = 160

function freeRoom(): Room {
  return {
    top: BELOW_THE_BARS,
    bottom: window.innerHeight - FREE_ROOM.bottom,
    left: 0,
    right: window.innerWidth,
  }
}

function reducedMotion(): boolean {
  return (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  )
}

/**
 * Glides the view to show the box (on the board) as large as fits into the free
 * part of the screen, at most at 100 %. Ends following.
 */
export function glideToBox(store: BoardStore, box: Box) {
  store.stopFollowing()
  store.glideTo(
    viewAround(box, { ...store.view, zoom: 1 }, freeRoom(), MIN_ZOOM),
    reducedMotion() ? 0 : GLIDE_DURATION,
  )
}
