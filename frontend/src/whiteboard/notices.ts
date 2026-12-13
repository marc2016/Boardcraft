/** What the notices floating above the bottom islands share. */

import { useLayoutEffect, useState, type RefObject } from 'react'

import { useBoard } from './BoardContext'

export function reducedMotion(): boolean {
  return (
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  )
}

/**
 * How far from the bottom of its parent a notice floats, so that it lies above
 * whatever island is at the bottom in the middle of the screen.
 */
export function useAboveIslands(
  ref: RefObject<HTMLElement | null>,
  key: number | null,
): number {
  const { store } = useBoard()
  const [bottom, setBottom] = useState(16)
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
  }, [ref, key, store.view, store.selection])
  return bottom
}
