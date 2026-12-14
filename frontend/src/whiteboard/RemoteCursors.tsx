import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import type { Point } from './geometry'
import { PERSON_COLORS } from './model'
import type { Cursor } from './store'

/** A pointer that has not moved for this long fades. */
const RESTS_AFTER = 10_000

/**
 * How long a pointer takes to glide to where it was seen last. Positions come at
 * most 20 times a second, and a finger put down elsewhere moves it far at once.
 */
export const GLIDE_MS = 150

function reducedMotion(): boolean {
  return (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  )
}

/** The pointers of the other people on the board, each with a name in that person's colour. */
export function RemoteCursors() {
  const { store } = useBoard()
  const [now, setNow] = useState(() => Date.now())
  const any = store.cursors.size > 0

  // Nothing tells the page that a pointer rests, so it looks at the clock.
  useEffect(() => {
    if (!any) {
      return
    }
    const timer = setInterval(() => setNow(Date.now()), 1_000)
    return () => clearInterval(timer)
  }, [any])

  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      {[...store.cursors].map(([id, cursor]) => {
        const person = store.people.find((other) => other.id === id)
        if (person === undefined || id === store.me?.id) {
          return null
        }
        return (
          <RemoteCursor
            key={id}
            cursor={cursor}
            name={person.name}
            color={PERSON_COLORS[person.color % PERSON_COLORS.length]}
            resting={now - cursor.at > RESTS_AFTER}
          />
        )
      })}
    </div>
  )
}

/**
 * One person's pointer. It glides on the board from where it is shown to where it
 * was seen last, so that it does not jump; the view of this page moves it at once.
 */
function RemoteCursor({
  cursor,
  name,
  color,
  resting,
}: {
  cursor: Cursor
  name: string
  color: string
  resting: boolean
}) {
  const { store } = useBoard()
  /** Where on the board the pointer is shown now. */
  const [shown, setShown] = useState<Point>({ x: cursor.x, y: cursor.y })
  const from = useRef(shown)

  useEffect(() => {
    const start = { ...from.current }
    const to = { x: cursor.x, y: cursor.y }
    const show = (point: Point) => {
      from.current = point
      setShown(point)
    }
    if ((start.x === to.x && start.y === to.y) || reducedMotion()) {
      show(to)
      return
    }
    // Timed from the first frame, on the clock of the frames: in jsdom
    // performance.now() runs on another clock than the frames' time (#276).
    let began: number | null = null
    let frame = 0
    const step = (time: number) => {
      began ??= time
      const t = Math.min((time - began) / GLIDE_MS, 1)
      const eased = 1 - (1 - t) ** 3
      show({
        x: start.x + (to.x - start.x) * eased,
        y: start.y + (to.y - start.y) * eased,
      })
      if (t < 1) {
        frame = requestAnimationFrame(step)
      }
    }
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [cursor.x, cursor.y])

  const at = store.toScreen(shown)
  return (
    <div
      data-slot="remote-cursor"
      data-person={name}
      data-resting={resting}
      className={cn(
        'absolute top-0 left-0 transition-opacity duration-500 motion-reduce:transition-none',
        resting && 'opacity-0',
      )}
      style={{ transform: `translate(${at.x}px, ${at.y}px)` }}
    >
      <svg width="18" height="20" viewBox="0 0 18 20" className="block">
        <path
          d="M1.5 1.5v14.2l4-3.6 2.6 6 2.4-1-2.6-5.9h5.4z"
          fill={color}
          stroke="#ffffff"
          strokeWidth="1.5"
          strokeLinejoin="round"
        />
      </svg>
      <span
        className="absolute top-4 left-3.5 max-w-40 truncate rounded-md px-1.5 py-0.5 text-xs font-medium whitespace-nowrap text-white shadow-sm"
        style={{ backgroundColor: color }}
      >
        {name}
      </span>
    </div>
  )
}
