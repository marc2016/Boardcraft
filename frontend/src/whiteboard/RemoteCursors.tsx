import { useEffect, useState } from 'react'

import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { PERSON_COLORS } from './model'

/** A pointer that has not moved for this long fades. */
const RESTS_AFTER = 10_000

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
        const color = PERSON_COLORS[person.color % PERSON_COLORS.length]
        const at = store.toScreen(cursor)
        return (
          <div
            key={id}
            data-slot="remote-cursor"
            data-person={person.name}
            data-resting={now - cursor.at > RESTS_AFTER}
            className={cn(
              'absolute top-0 left-0 transition-opacity duration-500 motion-reduce:transition-none',
              now - cursor.at > RESTS_AFTER && 'opacity-0',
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
              {person.name}
            </span>
          </div>
        )
      })}
    </div>
  )
}
