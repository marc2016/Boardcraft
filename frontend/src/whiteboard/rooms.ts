/**
 * Rooms on a board (#270): placing one, and creating several at once for a
 * breakout, each with a copy of the selection.
 */

import { currentMessages } from '../i18n'
import { cornerAt, type PlaceSnap } from './actions'
import { pastedElements } from './clipboard'
import { boundsOf, centerOf, union, type Box, type Point } from './geometry'
import { withInk } from './ink'
import { relayoutAround } from './mindmapActions'
import { newId, type RoomElement } from './model'
import { inReadingOrder, MOST_ROOMS } from './breakout'
import {
  numberedRoomName,
  ROOM_COLOR,
  ROOM_HEADER,
  ROOM_PADDING,
  ROOM_SIZE,
  roomBody,
} from './roomLayout'
import type { BoardStore } from './store'

/** The space between rooms created together. */
export const ROOM_GAP = 80
/** The most rooms in a row when several are created together. */
const ROOM_COLUMNS = 4

export function newRoom(
  corner: Point,
  z: number,
  label: string,
  size: { w: number; h: number } = ROOM_SIZE,
): RoomElement {
  return {
    id: newId(),
    type: 'room',
    z,
    version: 0,
    data: { ...corner, ...size, label, color: ROOM_COLOR },
  }
}

/** The rooms on the board, in reading order: row by row, from the left. */
export function roomsOnBoard(store: BoardStore): RoomElement[] {
  const rooms = store
    .all()
    .filter((element): element is RoomElement => element.type === 'room')
  const byId = new Map(rooms.map((room) => [room.id, room]))
  return inReadingOrder(rooms.map((room) => [room.id, room.data] as const)).map(
    (id) => byId.get(id)!,
  )
}

/** The number the next room is named after: one more than the rooms on the board. */
function nextNumber(store: BoardStore): number {
  return roomsOnBoard(store).length + 1
}

/** Puts a room of the standard size on the board, its middle at the point. */
export function placeRoom(store: BoardStore, center: Point, snap?: PlaceSnap) {
  if (!store.canEdit) {
    return
  }
  const room = newRoom(
    cornerAt(
      { x: center.x - ROOM_SIZE.w / 2, y: center.y - ROOM_SIZE.h / 2 },
      snap,
    ),
    store.top(),
    numberedRoomName(nextNumber(store)),
  )
  store.run(() => store.set(room))
  store.select([room.id])
  store.setTool('select')
}

/**
 * Where `count` new rooms of `size` go: in rows of up to four, to the right of
 * what is on the board, its top at the top of it; at the origin on an empty board.
 */
export function roomGrid(
  content: Box | null,
  count: number,
  size: { w: number; h: number },
): Point[] {
  const left =
    content === null ? 0 : Math.round(content.x + content.w + ROOM_GAP * 2)
  const top = content === null ? 0 : Math.round(content.y)
  return Array.from({ length: count }, (_, index) => ({
    x: left + (index % ROOM_COLUMNS) * (size.w + ROOM_GAP),
    y: top + Math.floor(index / ROOM_COLUMNS) * (size.h + ROOM_GAP),
  }))
}

/**
 * Creates `count` rooms (2 to 12) next to what is on the board, as one step.
 * With `copy`, the selection (with its ink and branches) is copied into the
 * middle of each room's body, and each room is made big enough to hold it.
 * @returns the box around the new rooms, to show them, or null when nothing was made
 */
export function createRooms(
  store: BoardStore,
  count: number,
  copy: boolean,
): Box | null {
  if (!store.canEdit) {
    return null
  }
  const wanted = Math.min(Math.max(Math.round(count), 1), MOST_ROOMS)
  const selected = copy
    ? withInk(store.selected(), store.everything(), store.scene)
    : []
  const exercise = union(
    selected.map((element) => boundsOf(element, store.scene)),
  )
  const size = {
    w: Math.max(
      ROOM_SIZE.w,
      exercise === null ? 0 : Math.ceil(exercise.w + 4 * ROOM_PADDING),
    ),
    h: Math.max(
      ROOM_SIZE.h,
      exercise === null
        ? 0
        : Math.ceil(exercise.h + ROOM_HEADER + 4 * ROOM_PADDING),
    ),
  }
  const content = union(
    store.all().map((element) => boundsOf(element, store.scene)),
  )
  const first = nextNumber(store)
  const corners = roomGrid(content, wanted, size)
  const rooms = corners.map((corner, index) =>
    newRoom(corner, store.top(), numberedRoomName(first + index), size),
  )
  store.run(() => {
    for (const room of rooms) {
      store.set({ ...room, z: store.top() })
    }
    if (selected.length > 0) {
      for (const room of rooms) {
        const body = roomBody(room)
        const copies = pastedElements(
          selected,
          centerOf(body),
          store.top(),
          store.scene,
          null,
        )
        copies.forEach((element) => store.set(element))
        relayoutAround(
          store,
          store.forest(),
          copies.filter((element) => element.type === 'topic').map((e) => e.id),
        )
      }
    }
  })
  store.select(rooms.map((room) => room.id))
  store.announce(currentMessages().board.breakout.created(rooms.length))
  return union(rooms.map((room) => boundsOf(room, store.scene)))
}
