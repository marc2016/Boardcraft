/**
 * Note inboxes: guests scan the QR code of an inbox and send sticky notes from
 * their phone, which the server puts into the grid below its header. The
 * layout here, in units of the board, matches InboxGrid on the server.
 */

import { currentMessages } from '../i18n'

import type { Box } from './geometry'
import { INBOX_COLOR, inboxLabel, newId, type InboxElement } from './model'

/**
 * A cell of the landing zone holds one sticky note sent by a guest. It keeps its
 * own size, mirrored by `InboxGrid.CELL` on the server, apart from the size of
 * notes people place themselves.
 */
export const INBOX_CELL = 168
export const INBOX_GAP = 16
/** The strip at the top with the label, the state, the buttons and the QR code. */
export const INBOX_HEADER = 200
export const INBOX_PADDING = 16
export const INBOX_QR = 168
export const INBOX_LABEL_SIZE = 18
/** The smallest inbox: two cells wide, so that the label has room beside the code, and one row high. */
export const INBOX_MIN = {
  w: INBOX_GAP + 2 * (INBOX_CELL + INBOX_GAP),
  h: INBOX_HEADER + INBOX_CELL + INBOX_GAP,
}
/** A new inbox: four cells wide and two rows high. */
export const INBOX_SIZE = {
  w: INBOX_GAP + 4 * (INBOX_CELL + INBOX_GAP),
  h: INBOX_HEADER + 2 * (INBOX_CELL + INBOX_GAP),
}
/** How long an inbox can be opened for, in minutes, and what is offered first. */
export const INBOX_DURATIONS = [30, 120, 1440] as const
export type InboxDuration = (typeof INBOX_DURATIONS)[number]
export const DEFAULT_DURATION: InboxDuration = 120

/** An open inbox as the server tells it: its link, and when it closes on its own. */
export interface OpenInbox {
  url: string
  /** In milliseconds of the server's clock. */
  closesAt: number
}

export function newInbox(
  corner: { x: number; y: number },
  z: number,
): InboxElement {
  return {
    id: newId(),
    type: 'inbox',
    z,
    version: 0,
    data: { ...corner, ...INBOX_SIZE, label: inboxLabel(), color: INBOX_COLOR },
  }
}

/** Where the label of an inbox is: the start of its first line, left of the code. */
export function inboxLabelBox(inbox: InboxElement): Box {
  const { x, y, w } = inbox.data
  return {
    x: x + INBOX_PADDING,
    y: y + INBOX_PADDING,
    w: Math.max(w - 3 * INBOX_PADDING - INBOX_QR, 40),
    h: 28,
  }
}

/** Where the QR code of an inbox is drawn. */
export function qrBox(inbox: InboxElement): Box {
  const { x, y, w } = inbox.data
  return {
    x: x + w - INBOX_PADDING - INBOX_QR,
    y: y + INBOX_PADDING,
    w: INBOX_QR,
    h: INBOX_QR,
  }
}

/** The landing zone below the header. */
export function zoneBox(inbox: InboxElement): Box {
  const { x, y, w, h } = inbox.data
  return {
    x: x + INBOX_GAP / 2,
    y: y + INBOX_HEADER - INBOX_GAP / 2,
    w: w - INBOX_GAP,
    h: h - INBOX_HEADER,
  }
}

/** "1 h 52 min left", "12 min left", "less than a minute left". */
export function timeLeft(closesAt: number, now: number): string {
  // Rounded, so that a clock a second off does not show "31 min" just after opening for 30.
  const minutes = Math.round((closesAt - now) / 60_000)
  const words = currentMessages().board.inbox
  if (minutes < 1) {
    return words.underAMinute
  }
  return words.left(Math.floor(minutes / 60), minutes % 60)
}

/** "30 min", "2 h", "1 day". */
export function durationName(minutes: InboxDuration): string {
  const words = currentMessages().board.inbox
  return minutes < 60
    ? words.minutes(minutes)
    : minutes < 1440
      ? words.hours(minutes / 60)
      : words.day
}
