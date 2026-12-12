import { useCallback, useSyncExternalStore } from 'react'

/** Whether a CSS media query matches right now; re-renders when that changes. */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia?.(query)
      if (!list) return () => {}
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia?.(query).matches ?? false,
  )
}

/** Whether the main pointer is a finger rather than a mouse or a touchpad: then controls get larger. */
export function useCoarsePointer(): boolean {
  return useMediaQuery('(pointer: coarse)')
}
