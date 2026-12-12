import { useEffect, useRef, useState } from 'react'

import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { EmojiImage } from './EmojiParts'
import {
  PERSON_COLORS,
  reactionEmoji,
  reactionName,
  type NoteElement,
} from './model'
import { namesOf, toggleReaction } from './reactions'
import type { ReactionChip } from './store'

/** How long the pointer rests on a chip before the names show. */
const NAMES_AFTER = 300
/** How long a finger presses a chip to show the names instead of reacting. */
const LONG_PRESS = 500
/** The height of a chip, in units of the board: it scales with the note. */
const CHIP_HEIGHT = 24
/**
 * How far the chips of a note move down while it shows its handles and docking
 * points, in pixels of the screen, so that these stay free to grab.
 */
const CLEAR_OF_HANDLES = 30

/**
 * The reactions of the sticky notes: per emoji a chip with its count at the
 * note's bottom edge. A chip gives or takes back the person's own reaction; the
 * names show on hover or a long press. The chips lie above the board and move
 * and zoom with their note.
 */
export function ReactionChips() {
  const { store } = useBoard()
  const { zoom } = store.view
  const notes = store
    .all()
    .filter((element): element is NoteElement => element.type === 'note')
    .map((note) => ({ note, chips: store.reactionsOf(note.id) }))
    .filter(({ chips }) => chips.length > 0)

  return (
    <div
      data-slot="reactions"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {notes.map(({ note, chips }) => {
        const { x, y, w, h } = note.data
        const at = store.toScreen({ x, y: y + h })
        const lifted = store.canEdit && store.selection.includes(note.id)
        const shift = lifted ? CLEAR_OF_HANDLES : 0
        return (
          <div
            key={note.id}
            data-reactions-of={note.id}
            data-clear-of-handles={lifted || undefined}
            className="absolute top-0 left-0 flex origin-top-left flex-wrap gap-1 px-1.5"
            style={{
              width: w,
              transform: `translate(${at.x}px, ${at.y + shift}px) scale(${zoom}) translateY(${lifted ? 0 : -CHIP_HEIGHT / 2}px)`,
            }}
          >
            {chips.map((chip) => (
              <Chip key={chip.emoji} note={note.id} chip={chip} />
            ))}
          </div>
        )
      })}
    </div>
  )
}

function Chip({ note, chip }: { note: string; chip: ReactionChip }) {
  const { store } = useBoard()
  const [showNames, setShowNames] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const longPressed = useRef(false)
  useEffect(() => () => clearTimeout(timer.current), [])

  const color =
    store.me !== null
      ? PERSON_COLORS[store.me.color % PERSON_COLORS.length]
      : undefined
  const names = namesOf(chip, store)
  const count = chip.people.length
  const name = reactionName(chip.emoji)

  function later(after: number, then: () => void) {
    clearTimeout(timer.current)
    timer.current = setTimeout(then, after)
  }

  return (
    <span className="relative">
      <button
        type="button"
        data-slot="reaction"
        data-emoji={chip.emoji}
        aria-pressed={chip.mine}
        aria-label={`${name}: ${count}, ${names}`}
        className={cn(
          'pointer-events-auto flex h-6 items-center gap-1 rounded-full border border-black/10 bg-white px-1.5 text-xs leading-none font-medium text-gray-900 tabular-nums shadow-sm outline-none select-none hover:bg-gray-50 focus-visible:ring-[3px] focus-visible:ring-ring/50',
          chip.mine && 'border-transparent ring-2',
        )}
        style={
          chip.mine
            ? ({ '--tw-ring-color': color } as React.CSSProperties)
            : undefined
        }
        onPointerDown={(event) => {
          // The board does not start a gesture under a chip.
          event.stopPropagation()
          longPressed.current = false
          if (event.pointerType === 'touch') {
            later(LONG_PRESS, () => {
              longPressed.current = true
              setShowNames(true)
            })
          }
        }}
        onPointerUp={(event) => {
          event.stopPropagation()
          if (event.pointerType === 'touch') {
            clearTimeout(timer.current)
          }
        }}
        onPointerEnter={(event) => {
          if (event.pointerType !== 'touch') {
            later(NAMES_AFTER, () => setShowNames(true))
          }
        }}
        onPointerLeave={() => {
          clearTimeout(timer.current)
          setShowNames(false)
        }}
        onDoubleClick={(event) => event.stopPropagation()}
        onContextMenu={(event) => event.preventDefault()}
        onClick={() => {
          if (longPressed.current) {
            longPressed.current = false
            return
          }
          setShowNames(false)
          toggleReaction(store, note, chip.emoji)
        }}
      >
        <EmojiImage emoji={reactionEmoji(chip.emoji)} className="size-4" />
        <span aria-hidden="true">{count}</span>
      </button>
      {showNames && (
        <span
          role="tooltip"
          data-slot="reaction-names"
          className="absolute bottom-full left-0 z-10 mb-1 max-w-60 rounded-md bg-gray-900 px-2 py-1 text-xs whitespace-nowrap text-white shadow-md"
        >
          {names}
        </span>
      )}
    </span>
  )
}
