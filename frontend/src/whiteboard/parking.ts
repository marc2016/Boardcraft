/**
 * Parking lots: people park their cursor in a lot to show that they are done.
 * The layout of a lot, in units of the board, and what the store's lists of
 * parked people mean for the person looking at the board.
 */

import { currentMessages } from '@/i18n'
import { type Box } from './geometry'
import {
  ICON_COLORS,
  PARKING_COLOR,
  parkingLabel,
  PARKING_SIZE,
  newId,
  type Parked,
  type ParkingElement,
} from './model'
import type { BoardStore, Person } from './store'

/** The space around the content of a lot. */
export const PARKING_PADDING = 12
/** The height of the line with the label and the count. */
export const PARKING_HEADER = 24
export const PARKING_LABEL_SIZE = 16
/** The height of a parked cursor and of the button. */
export const PARKED_HEIGHT = 22
export const PARKING_BUTTON = 28
/** The width a parked cursor takes, gap included. */
export const PARKED_WIDTH = 104
const GAP = 6
/** The space between the dashed bay and the cursors parked in it. */
export const BAY_PADDING = 6
/** The corners of a lot, as round as those of a sticky note or a timer. */
export const PARKING_RADIUS = 12
/** The parking sign before the label, as wide as the line is high. */
export const PARKING_SIGN = 20
/** The app's blue, for the sign of a white lot. */
const PRIMARY = '#2f5bea'

/** The colour of a lot's sign and bay: its colour, dark enough to stand out (3:1). */
export function parkingAccent(lot: ParkingElement): string {
  const { color } = lot.data
  return color === 'white' ? PRIMARY : ICON_COLORS[color]
}

/** The parking sign at the start of the first line. */
export function signBox(lot: ParkingElement): Box {
  const { x, y } = lot.data
  return {
    x: x + PARKING_PADDING,
    y: y + PARKING_PADDING + (PARKING_HEADER - PARKING_SIGN) / 2,
    w: PARKING_SIGN,
    h: PARKING_SIGN,
  }
}

/** The dashed bay between the first line and the button, where the cursors park. */
export function bayBox(lot: ParkingElement): Box {
  const { x, y, w, h } = lot.data
  const top = y + PARKING_PADDING + PARKING_HEADER + GAP
  const bottom = y + h - PARKING_PADDING - PARKING_BUTTON - GAP
  return {
    x: x + PARKING_PADDING,
    y: top,
    w: Math.max(w - 2 * PARKING_PADDING, 0),
    h: Math.max(bottom - top, 0),
  }
}

export function newParking(
  corner: { x: number; y: number },
  z: number,
): ParkingElement {
  return {
    id: newId(),
    type: 'parking',
    z,
    version: 0,
    data: {
      ...corner,
      ...PARKING_SIZE,
      label: parkingLabel(),
      color: PARKING_COLOR,
    },
  }
}

/** Where the label of a lot is: the first line, after the sign. */
export function labelBox(lot: ParkingElement): Box {
  const { x, y, w } = lot.data
  const sign = PARKING_SIGN + 8
  return {
    x: x + PARKING_PADDING + sign,
    y: y + PARKING_PADDING,
    w: Math.max(w - 2 * PARKING_PADDING - sign - 84, 40),
    h: PARKING_HEADER,
  }
}

/** How many parked cursors fit into a lot; the rest is shown as "+K". */
export function parkedCapacity(lot: ParkingElement): number {
  const bay = bayBox(lot)
  const perRow = Math.max(
    1,
    Math.floor((bay.w - 2 * BAY_PADDING + GAP) / PARKED_WIDTH),
  )
  const area = bay.h - 2 * BAY_PADDING
  const rows = Math.max(1, Math.floor((area + GAP) / (PARKED_HEIGHT + GAP)))
  return perRow * rows
}

/** A parked person as the board shows them. */
export interface ParkedView extends Parked {
  /** The person on the board with this account, or undefined while they are away. */
  present: Person | undefined
  mine: boolean
}

/** The people in a lot, the person themselves first, then those on the board, then those away. */
export function parkedView(store: BoardStore, lot: string): ParkedView[] {
  const me = store.me?.accountId
  const rank = (view: ParkedView) =>
    view.mine ? 0 : view.present !== undefined ? 1 : 2
  return store
    .parkedIn(lot)
    .map((person) => ({
      ...person,
      present: store.present(person.accountId),
      mine: person.accountId === me,
    }))
    .sort((a, b) => rank(a) - rank(b))
}

/** The count of a lot as words in the chosen language: "4 of 7 done". */
export function countText(store: BoardStore, lot: string): string {
  const { done, total } = store.lotCount(lot)
  return currentMessages().board.parking.count(done, total)
}

/** Parks the person in the lot, or takes them out if they are parked there. */
export function toggleParking(store: BoardStore, lot: string) {
  store.park(lot, store.myLot !== lot)
}

/** The parking lot that is selected alone, or null. */
export function selectedLot(store: BoardStore): ParkingElement | null {
  const selected = store.selected()
  return selected.length === 1 && selected[0].type === 'parking'
    ? selected[0]
    : null
}
