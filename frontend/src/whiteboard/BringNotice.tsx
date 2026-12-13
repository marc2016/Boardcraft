/** The notice that someone brought this person to their view, with the way back. */

import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/LanguageContext'

import { useBoard } from './BoardContext'
import { GLIDE_DURATION, NOTICE_DURATION } from './highlights'
import { reducedMotion, useAboveIslands } from './notices'
import { PERSON_COLORS } from './model'

/**
 * Floats above the islands at the bottom of the screen, like the notice of a
 * highlight: who brought the person, "Go back" and "OK". Following goes on
 * when it closes by itself.
 */
export function BringNotice() {
  const { store } = useBoard()
  const t = useT()
  const notice = store.bringNotice
  const ref = useRef<HTMLDivElement>(null)
  const [held, setHeld] = useState(false)
  const key = notice?.key ?? null
  const bottom = useAboveIslands(ref, key)

  // Closes by itself, unless the pointer is over it or it holds the focus.
  useEffect(() => {
    if (key === null || held) {
      return
    }
    const timer = setTimeout(() => store.dismissBring(key), NOTICE_DURATION)
    return () => clearTimeout(timer)
  }, [store, key, held])

  if (notice === null) {
    return null
  }
  const colour = PERSON_COLORS[notice.color % PERSON_COLORS.length]

  return (
    <div
      ref={ref}
      key={notice.key}
      role="status"
      data-bring-notice=""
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
          store.dismissBring(notice.key)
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
          {t.bring.title(notice.name)}
        </span>
        <span className="block text-muted-foreground">{t.bring.hint}</span>
      </p>
      <div className="col-span-2 flex justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() =>
            store.goBack(notice.key, reducedMotion() ? 0 : GLIDE_DURATION)
          }
        >
          {t.bring.back}
        </Button>
        <Button
          type="button"
          size="sm"
          onClick={() => store.dismissBring(notice.key)}
        >
          {t.bring.ok}
        </Button>
      </div>
    </div>
  )
}
