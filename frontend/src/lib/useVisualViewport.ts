import { useCallback, useSyncExternalStore } from 'react'

export type VisibleArea = { top: number; height: number }

/** The visible part of the window as a string, so that React compares it by value. */
function read(): string {
  const viewport = window.visualViewport
  if (!viewport) {
    return `0 ${window.innerHeight}`
  }
  return `${Math.round(viewport.offsetTop)} ${Math.round(viewport.height)}`
}

/**
 * The part of the window that is visible: smaller than the window while an
 * on-screen keyboard is open, which covers the rest without moving the page.
 */
export function useVisualViewport(): VisibleArea {
  const subscribe = useCallback((onChange: () => void) => {
    const viewport = window.visualViewport
    viewport?.addEventListener('resize', onChange)
    viewport?.addEventListener('scroll', onChange)
    window.addEventListener('resize', onChange)
    return () => {
      viewport?.removeEventListener('resize', onChange)
      viewport?.removeEventListener('scroll', onChange)
      window.removeEventListener('resize', onChange)
    }
  }, [])
  const [top, height] = useSyncExternalStore(subscribe, read)
    .split(' ')
    .map(Number)
  return { top, height }
}
