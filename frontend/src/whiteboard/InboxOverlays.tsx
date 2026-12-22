import { useEffect, useState } from 'react'

import { useT } from '@/i18n/LanguageContext'

import { useBoard } from './BoardContext'
import { isCovered } from './covered'
import {
  DEFAULT_DURATION,
  durationName,
  INBOX_DURATIONS,
  INBOX_PADDING,
  INBOX_QR,
  timeLeft,
  type InboxDuration,
  type OpenInbox,
  INBOX_HEADER,
} from './inbox'
import type { InboxElement } from './model'
import { qrPath } from './qr'

/** How often the time left is counted again. */
const TICK = 15_000

/**
 * What a note inbox shows above the board: the QR code while it is open, how
 * long it stays open, and for editors the buttons to open, copy and close it.
 * It moves and zooms with the inbox; the frame and the label are on the board.
 */
export function InboxOverlays() {
  const { store } = useBoard()
  const { zoom } = store.view
  const inboxes = store
    .all()
    .filter((element): element is InboxElement => element.type === 'inbox')
    .filter(
      (inbox) =>
        !isCovered(store.all(), store.scene, inbox.id, {
          ...inbox.data,
          h: Math.min(inbox.data.h, INBOX_HEADER),
        }),
    )
  const [, setTick] = useState(0)
  useEffect(() => {
    if (inboxes.length === 0) {
      return
    }
    const timer = setInterval(() => setTick((tick) => tick + 1), TICK)
    return () => clearInterval(timer)
  }, [inboxes.length])

  return (
    <div
      data-slot="inboxes"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {inboxes.map((inbox) => {
        const { x, y, w } = inbox.data
        const at = store.toScreen({ x, y })
        return (
          <div
            key={inbox.id}
            data-inbox-of={inbox.id}
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: w,
              transform: `translate(${at.x}px, ${at.y}px) scale(${zoom})`,
            }}
          >
            <Inbox inbox={inbox} open={store.inboxOf(inbox.id)} />
          </div>
        )
      })}
    </div>
  )
}

function Inbox({
  inbox,
  open,
}: {
  inbox: InboxElement
  open: OpenInbox | null
}) {
  const t = useT()
  const { store, sync } = useBoard()
  const [duration, setDuration] = useState<InboxDuration>(DEFAULT_DURATION)
  const name = inbox.data.label || t.board.inbox.fallbackName
  const left = INBOX_PADDING
  const top = INBOX_PADDING + 36
  const width = inbox.data.w - 3 * INBOX_PADDING - INBOX_QR

  return (
    <>
      <div
        className="absolute flex flex-col items-start gap-2"
        style={{ left, top, width }}
      >
        <p
          data-slot="inbox-state"
          aria-live="polite"
          className="m-0 rounded-full bg-white/80 px-2.5 py-0.5 text-sm font-medium text-gray-700"
        >
          {open === null
            ? t.board.inbox.closed
            : t.board.inbox.scan(timeLeft(open.closesAt, store.clock.now()))}
        </p>
        {store.canEdit && !store.isGuest && open === null && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            <label className="sr-only" htmlFor={`inbox-time-${inbox.id}`}>
              {t.board.inbox.howLong}
            </label>
            <select
              id={`inbox-time-${inbox.id}`}
              data-slot="inbox-duration"
              value={duration}
              className="h-8 rounded-md border border-black/10 bg-white px-2 text-sm text-gray-900 shadow-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              {...shield}
              onChange={(event) =>
                setDuration(Number(event.target.value) as InboxDuration)
              }
            >
              {INBOX_DURATIONS.map((minutes) => (
                <option key={minutes} value={minutes}>
                  {durationName(minutes)}
                </option>
              ))}
            </select>
            <button
              type="button"
              data-slot="inbox-open"
              aria-label={t.board.inbox.openFor(name, durationName(duration))}
              className={BUTTON}
              {...shield}
              onClick={() => sync?.inbox(inbox.id, duration)}
            >
              {t.board.inbox.open}
            </button>
          </div>
        )}
        {store.canEdit && !store.isGuest && open !== null && (
          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              data-slot="inbox-copy"
              className={BUTTON}
              {...shield}
              onClick={() => {
                void navigator.clipboard
                  ?.writeText(open.url)
                  .then(() => store.announce(t.board.announce.linkCopied))
              }}
            >
              {t.board.inbox.copyLink}
            </button>
            <button
              type="button"
              data-slot="inbox-close"
              aria-label={t.board.inbox.close(name)}
              className={BUTTON}
              {...shield}
              onClick={() => sync?.inbox(inbox.id, false)}
            >
              {t.common.close}
            </button>
          </div>
        )}
      </div>
      <div
        className="absolute flex items-center justify-center"
        style={{
          left: inbox.data.w - INBOX_PADDING - INBOX_QR,
          top: INBOX_PADDING,
          width: INBOX_QR,
          height: INBOX_QR,
        }}
      >
        {open !== null ? (
          <QrCode url={open.url} label={t.board.inbox.qr(name)} />
        ) : (
          <span className="text-sm font-medium text-gray-400">
            {t.board.inbox.qrClosed}
          </span>
        )}
      </div>
    </>
  )
}

function QrCode({ url, label }: { url: string; label: string }) {
  const { path, size } = qrPath(url)
  return (
    <svg
      data-slot="inbox-qr"
      data-url={url}
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      width={INBOX_QR}
      height={INBOX_QR}
      shapeRendering="crispEdges"
    >
      <path d={path} fill="#000000" />
    </svg>
  )
}

const BUTTON =
  'h-8 rounded-md border border-black/10 bg-white px-3 text-sm font-medium text-gray-900 shadow-sm outline-none select-none hover:bg-gray-50 focus-visible:ring-[3px] focus-visible:ring-ring/50'

/** The board does not start a gesture under the controls of an inbox. */
const shield = {
  onPointerDown: (event: React.PointerEvent) => event.stopPropagation(),
  onPointerUp: (event: React.PointerEvent) => event.stopPropagation(),
  onDoubleClick: (event: React.MouseEvent) => event.stopPropagation(),
}
