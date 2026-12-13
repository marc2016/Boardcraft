/**
 * The layout of a room (#270), in units of the board: where its name is and how
 * much of it counts as its edge. Apart from `rooms.ts`, so that the geometry can
 * use it without the store.
 */

import { currentMessages } from '../i18n'
import type { Box } from './geometry'
import type { RoomElement, ShapeColor } from './model'

/** The size of a new room, and the smallest one. */
export const ROOM_SIZE = { w: 1200, h: 800 }
export const ROOM_MIN = { w: 400, h: 300 }
/** The longest name of a room. */
export const ROOM_NAME_MAX = 40
export const ROOM_NAME_SIZE = 40
/** The space around the name, and between the edge and what is placed in a room. */
export const ROOM_PADDING = 24
/** The height of the strip at the top that holds the name. */
export const ROOM_HEADER = ROOM_NAME_SIZE + 2 * ROOM_PADDING
/** The corners of a room. */
export const ROOM_RADIUS = 20
/** How far in from its outline a room is grabbed by its edge, at zoom 1. */
export const ROOM_EDGE = 12
/** The colour of a new room. */
export const ROOM_COLOR: ShapeColor = 'blue'

/** Where the name of a room is: the top strip, inside its frame. */
export function roomNameBox(room: RoomElement): Box {
  const { x, y, w } = room.data
  return {
    x: x + ROOM_PADDING,
    y: y + ROOM_PADDING,
    w: Math.max(w - 2 * ROOM_PADDING, 40),
    h: ROOM_NAME_SIZE,
  }
}

/** The part of a room below its name, where the group works. */
export function roomBody(room: RoomElement): Box {
  const { x, y, w, h } = room.data
  return { x, y: y + ROOM_HEADER, w, h: Math.max(h - ROOM_HEADER, 0) }
}

/** The name a room shows: its own, or "Room" when it is blank. */
export function roomName(room: RoomElement): string {
  const name = room.data.label.trim()
  return name === '' ? currentMessages().board.breakout.room : name
}

/** The name of the n-th new room: "Room 3". */
export function numberedRoomName(n: number): string {
  return currentMessages().board.breakout.roomNumber(n)
}
