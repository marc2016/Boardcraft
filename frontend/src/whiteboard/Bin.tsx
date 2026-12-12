import { useLayoutEffect, useRef, useState, type Ref } from 'react'

import { cn } from '@/lib/utils'

import { BIN_MARGIN as MARGIN, BIN_SIZE, overlaps } from './binArea'

/**
 * The bin that is shown at the bottom right while an editor drags elements:
 * letting go over it deletes them. It lies above any island that reaches into
 * that corner, such as the toolbar on a phone. Screen readers are not offered
 * it, as the Delete key does the same without a pointer.
 */
export function Bin({
  open,
  ref,
}: {
  open: boolean
  ref: Ref<HTMLDivElement>
}) {
  const own = useRef<HTMLDivElement>(null)
  const [bottom, setBottom] = useState(MARGIN)
  const [shown, setShown] = useState(false)

  useLayoutEffect(() => {
    const bin = own.current
    const area = bin?.offsetParent
    if (bin == null || area == null) {
      return
    }
    // Lifted above every island that lies in the corner, one after the other.
    const islands = [
      ...document.querySelectorAll<HTMLElement>('[data-island]'),
    ].map((island) => island.getBoundingClientRect())
    const areaBox = area.getBoundingClientRect()
    let lift = MARGIN
    for (let round = 0; round < islands.length; round++) {
      const box = new DOMRect(
        areaBox.right - MARGIN - BIN_SIZE,
        areaBox.bottom - lift - BIN_SIZE,
        BIN_SIZE,
        BIN_SIZE,
      )
      const under = islands.find((island) => overlaps(island, box))
      if (under === undefined) {
        break
      }
      lift = areaBox.bottom - under.top + MARGIN
    }
    setBottom(lift)
    // Slides in on the next frame, so that the transition runs.
    const frame = requestAnimationFrame(() => setShown(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      ref={(element) => {
        own.current = element
        if (typeof ref === 'function') {
          ref(element)
        } else if (ref != null) {
          ref.current = element
        }
      }}
      data-slot="bin"
      data-open={open ? '' : undefined}
      aria-hidden="true"
      className={cn(
        'bin surface surface-raised pointer-events-none absolute z-20 grid place-items-center rounded-full',
        shown ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0',
        open && 'bin-open',
      )}
      style={{ right: MARGIN, bottom, width: BIN_SIZE, height: BIN_SIZE }}
    >
      <svg
        width={36}
        height={36}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <g className="bin-lid">
          <path d="M3 6h18" />
          <path d="M9 6V4.5A1.5 1.5 0 0 1 10.5 3h3A1.5 1.5 0 0 1 15 4.5V6" />
        </g>
        <path d="M5 6l1.2 13.2A2 2 0 0 0 8.2 21h7.6a2 2 0 0 0 2-1.8L19 6" />
        <path d="M10 10.5v6M14 10.5v6" />
      </svg>
    </div>
  )
}
