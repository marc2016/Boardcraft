/** Highlights: the glow around elements somebody points everybody to, and the notice to jump there. */

import { useEffect, useLayoutEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/LanguageContext'

import { FREE_ROOM } from './actions'
import { useBoard } from './BoardContext'
import { boundsOf, union, type Box } from './geometry'
import {
  GLIDE_DURATION,
  GLOW_DURATION,
  NOTICE_DURATION,
  inView,
  shownKind,
  viewAround,
  type Glow,
  type Room,
} from './highlights'
import { PERSON_COLORS } from './model'
import { MIN_ZOOM, type BoardStore } from './store'

/** The room the islands leave free on the screen. */
function freeRoom(): Room {
  return {
    top: FREE_ROOM.top,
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

/** The box around those of the elements that are still on the board, or null when none is. */
function boxOf(store: BoardStore, ids: readonly string[]): Box | null {
  return union(
    ids.flatMap((id) => {
      const element = store.get(id)
      return element === undefined ? [] : [boundsOf(element, store.scene)]
    }),
  )
}

function colourOf(index: number): string {
  return PERSON_COLORS[index % PERSON_COLORS.length]
}

/** The rings around highlighted elements. They take no pointer events. */
export function HighlightGlows() {
  const { store } = useBoard()
  if (store.glows.length === 0) {
    return null
  }
  return (
    <div
      aria-hidden="true"
      data-slot="highlight-glows"
      className="pointer-events-none absolute inset-0 z-[5] overflow-hidden"
    >
      {store.glows.map((glow) => (
        <GlowRing key={glow.key} glow={glow} />
      ))}
    </div>
  )
}

function GlowRing({ glow }: { glow: Glow }) {
  const { store } = useBoard()
  const t = useT()
  useEffect(() => {
    const timer = setTimeout(() => store.glowDone(glow.key), GLOW_DURATION)
    return () => clearTimeout(timer)
  }, [store, glow.key])
  const box = boxOf(store, glow.ids)
  if (box === null) {
    return null
  }
  const screen = store.boxToScreen(box)
  const colour = colourOf(glow.color)
  const pad = 8
  return (
    <div
      data-highlight-glow=""
      data-highlight-ids={glow.ids.join(' ')}
      className="absolute rounded-xl border-[3px]"
      style={{
        left: screen.x - pad,
        top: screen.y - pad,
        width: screen.w + 2 * pad,
        height: screen.h + 2 * pad,
        borderColor: colour,
        ['--highlight-colour' as string]: colour,
        ['--highlight-duration' as string]: `${GLOW_DURATION}ms`,
      }}
    >
      <span
        className="absolute -top-6 -left-[3px] max-w-40 truncate rounded-md px-2 py-0.5 text-xs font-semibold text-white shadow-sm"
        style={{ backgroundColor: colour }}
      >
        {glow.mine ? t.highlight.you : glow.name}
      </span>
    </div>
  )
}

/**
 * The notice of someone else's highlight, floating above the islands at the
 * bottom of the screen: who shows what, "Jump there" and "Dismiss". It is
 * left out when the elements are in view already.
 */
export function HighlightNotice() {
  const { store } = useBoard()
  const t = useT()
  const notice = store.highlightNotice
  const ref = useRef<HTMLDivElement>(null)
  const [bottom, setBottom] = useState(16)
  const [held, setHeld] = useState(false)
  const key = notice?.key ?? null
  const box = notice === null ? null : boxOf(store, notice.ids)

  // Gone, or in view already: no notice.
  const needless =
    notice !== null && (box === null || inView(box, store.view, freeRoom()))
  useLayoutEffect(() => {
    if (key !== null && needless) {
      store.dismissHighlight(key)
    }
  }, [store, key, needless])

  // Above whatever island lies at the bottom in the middle of the screen.
  useLayoutEffect(() => {
    const own = ref.current
    const main = own?.parentElement
    if (!own || !main) {
      return
    }
    const area = main.getBoundingClientRect()
    const width = own.offsetWidth
    const left = area.left + area.width / 2 - width / 2
    const right = left + width
    const tops = [...main.querySelectorAll<HTMLElement>('[data-island]')]
      .map((island) => island.getBoundingClientRect())
      .filter(
        (rect) =>
          rect.width > 0 &&
          rect.top > area.top + area.height / 2 &&
          rect.left < right &&
          rect.right > left,
      )
      .map((rect) => rect.top)
    const next =
      tops.length === 0 ? 16 : Math.round(area.bottom - Math.min(...tops) + 12)
    setBottom(next)
  }, [key, store.view, store.selection])

  // Closes by itself, unless the pointer is over it or it holds the focus.
  useEffect(() => {
    if (key === null || held) {
      return
    }
    const timer = setTimeout(() => store.dismissHighlight(key), NOTICE_DURATION)
    return () => clearTimeout(timer)
  }, [store, key, held])

  if (notice === null || needless || box === null) {
    return null
  }
  const present = notice.ids.filter((id) => store.get(id) !== undefined)
  const kind = shownKind(present.map((id) => store.get(id)!.type))
  const what =
    kind !== null && present.length === 1
      ? t.board.tools[kind]
      : t.highlight.count(present.length)
  const colour = colourOf(notice.color)

  function jump() {
    if (box === null || key === null) {
      return
    }
    const target = viewAround(box, store.view, freeRoom(), MIN_ZOOM)
    store.jumpToHighlight(key, target, reducedMotion() ? 0 : GLIDE_DURATION)
  }

  return (
    <div
      ref={ref}
      key={notice.key}
      role="status"
      data-highlight-notice=""
      className="surface surface-raised pointer-events-auto absolute left-1/2 z-30 grid w-[min(22.5rem,calc(100vw-2rem))] -translate-x-1/2 grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 p-3 text-sm"
      style={{ bottom }}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node)) {
          setHeld(false)
        }
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          store.dismissHighlight(notice.key)
        }
      }}
    >
      <span
        aria-hidden="true"
        className="flex size-8 items-center justify-center rounded-full text-sm font-semibold text-white"
        style={{ backgroundColor: colour }}
      >
        {notice.name.trim().charAt(0).toUpperCase()}
      </span>
      <p className="min-w-0 leading-snug">
        <span className="block font-semibold">
          {t.highlight.title(notice.name)}
        </span>
        <span className="block text-muted-foreground">{what}</span>
      </p>
      <div className="col-span-2 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => store.dismissHighlight(notice.key)}
        >
          {t.highlight.dismiss}
        </Button>
        <Button type="button" size="sm" onClick={jump}>
          {t.highlight.jump}
        </Button>
      </div>
    </div>
  )
}
