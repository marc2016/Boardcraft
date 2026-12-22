import { useT } from '@/i18n/LanguageContext'
import { mdiCarArrowLeft, mdiCarArrowRight } from '@mdi/js'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/Icon'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { isCovered } from './covered'
import { PERSON_COLORS, type ParkingElement } from './model'
import {
  BAY_PADDING,
  countText,
  PARKED_HEIGHT,
  PARKING_BUTTON,
  PARKING_HEADER,
  PARKING_PADDING,
  parkedCapacity,
  parkedView,
  toggleParking,
  type ParkedView,
} from './parking'

/** How long a finger presses "+K" to show the names. */
const LONG_PRESS = 500
const AWAY_COLOR = '#9ca3af'

/**
 * What a parking lot shows above the board: the count, the parked cursors and
 * the button that parks the person or takes them out. It moves and zooms with
 * the lot; the card, the sign, the label and the dashed bay are drawn on the board.
 */
export function ParkingLots() {
  const { store } = useBoard()
  const { zoom } = store.view
  const lots = store
    .all()
    .filter((element): element is ParkingElement => element.type === 'parking')
    .filter((lot) => !isCovered(store.all(), store.scene, lot.id, lot.data))

  return (
    <div
      data-slot="parking-lots"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {lots.map((lot) => {
        const { x, y, w, h } = lot.data
        const at = store.toScreen({ x, y })
        return (
          <div
            key={lot.id}
            data-parking-of={lot.id}
            className="absolute top-0 left-0 origin-top-left"
            style={{
              width: w,
              height: h,
              padding: PARKING_PADDING,
              transform: `translate(${at.x}px, ${at.y}px) scale(${zoom})`,
            }}
          >
            <Lot lot={lot} />
          </div>
        )
      })}
    </div>
  )
}

function Lot({ lot }: { lot: ParkingElement }) {
  const t = useT()
  const { store } = useBoard()
  const people = parkedView(store, lot.id)
  const capacity = parkedCapacity(lot)
  const shown =
    people.length > capacity ? people.slice(0, capacity - 1) : people
  const rest = people.slice(shown.length)
  const parked = store.myLot === lot.id
  const count = countText(store, lot.id)

  return (
    <div className="flex h-full flex-col gap-1.5">
      <div
        className="flex shrink-0 items-center justify-end"
        style={{ height: PARKING_HEADER }}
      >
        <span
          data-slot="parking-count"
          aria-live="polite"
          className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-gray-700 tabular-nums shadow-xs"
        >
          {count}
        </span>
      </div>
      <ul
        aria-label={t.board.parking.parkedIn(
          lot.data.label || t.board.parking.lot,
        )}
        className="flex min-h-0 flex-1 flex-wrap content-start gap-1.5 overflow-hidden"
        style={{ padding: BAY_PADDING }}
      >
        {people.length === 0 && (
          <li
            data-slot="parking-empty"
            className="flex h-full w-full items-center justify-center text-xs text-gray-500 select-none"
          >
            {t.board.parking.nobody}
          </li>
        )}
        {shown.map((person) => (
          <li key={person.accountId}>
            <ParkedCursor lot={lot.id} person={person} />
          </li>
        ))}
        {rest.length > 0 && (
          <li>
            <More people={rest} />
          </li>
        )}
      </ul>
      {store.me !== null && !store.isGuest && (
        <Button
          type="button"
          data-slot="parking-button"
          aria-pressed={parked}
          variant={parked ? 'outline' : 'default'}
          className="pointer-events-auto gap-1.5 self-start rounded-full px-3 text-xs shadow-sm select-none has-[>svg]:px-3"
          style={{ height: PARKING_BUTTON }}
          {...shield}
          onClick={() => toggleParking(store, lot.id)}
        >
          <Icon path={parked ? mdiCarArrowLeft : mdiCarArrowRight} />
          {parked ? t.board.parking.unparkMe : t.board.parking.parkMe}
        </Button>
      )}
    </div>
  )
}

/** The board does not start a gesture under the controls of a lot. */
const shield = {
  onPointerDown: (event: React.PointerEvent) => event.stopPropagation(),
  onPointerUp: (event: React.PointerEvent) => event.stopPropagation(),
  onDoubleClick: (event: React.MouseEvent) => event.stopPropagation(),
}

function ParkedCursor({ lot, person }: { lot: string; person: ParkedView }) {
  const t = useT()
  const { store } = useBoard()
  const color =
    person.present !== undefined
      ? PERSON_COLORS[person.present.color % PERSON_COLORS.length]
      : AWAY_COLOR
  const name = person.mine ? t.board.you : person.name
  const body = (
    <>
      <svg
        width="12"
        height="14"
        viewBox="0 0 18 20"
        className="block shrink-0"
        aria-hidden="true"
      >
        <path
          d="M1.5 1.5v14.2l4-3.6 2.6 6 2.4-1-2.6-5.9h5.4z"
          fill={color}
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span className="truncate">{name}</span>
    </>
  )
  const className = cn(
    'flex max-w-24 items-center gap-1 rounded-full bg-white pr-2 pl-1.5 text-xs font-medium text-gray-900 shadow-sm',
    person.present === undefined && 'opacity-50',
  )
  const style = { height: PARKED_HEIGHT }
  if (person.mine) {
    return (
      <button
        type="button"
        data-slot="parked"
        data-person={person.name}
        aria-label={t.board.parking.youUnpark}
        title={t.board.parking.unparkMe}
        className={cn(
          className,
          'pointer-events-auto ring-[1.5px] outline-none ring-inset hover:bg-gray-50 focus-visible:ring-[3px] focus-visible:ring-ring/50',
        )}
        style={{ ...style, '--tw-ring-color': color } as React.CSSProperties}
        {...shield}
        onClick={() => store.park(lot, false)}
      >
        {body}
      </button>
    )
  }
  return (
    <span
      data-slot="parked"
      data-person={person.name}
      data-away={person.present === undefined || undefined}
      title={person.present === undefined ? `${person.name} (away)` : name}
      className={className}
      style={style}
    >
      {body}
      {person.present === undefined && (
        <span className="sr-only">{t.board.parking.away}</span>
      )}
    </span>
  )
}

/** "+K" for the people who do not fit; their names show on hover, focus, a click or a long press. */
function More({ people }: { people: readonly ParkedView[] }) {
  const t = useT()
  const [open, setOpen] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const names = people
    .map((person) => (person.mine ? t.board.you : person.name))
    .join(', ')
  return (
    <span className="relative">
      <button
        type="button"
        data-slot="parked-more"
        aria-label={`${people.length} more: ${names}`}
        aria-expanded={open}
        className="pointer-events-auto flex items-center rounded-full bg-white px-2 text-xs font-medium text-gray-700 tabular-nums shadow-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        style={{ height: PARKED_HEIGHT }}
        onPointerDown={(event) => {
          event.stopPropagation()
          if (event.pointerType === 'touch') {
            clearTimeout(timer.current)
            timer.current = setTimeout(() => setOpen(true), LONG_PRESS)
          }
        }}
        onPointerUp={(event) => {
          event.stopPropagation()
          clearTimeout(timer.current)
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') {
            setOpen(true)
          }
        }}
        onPointerLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onDoubleClick={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.preventDefault()}
        onClick={() => setOpen((was) => !was)}
      >
        +{people.length}
      </button>
      {open && (
        <span
          role="tooltip"
          data-slot="parked-names"
          className="absolute bottom-full left-0 z-10 mb-1 max-w-60 rounded-md bg-gray-900 px-2 py-1 text-xs whitespace-normal text-white shadow-md"
        >
          {names}
        </span>
      )}
    </span>
  )
}
