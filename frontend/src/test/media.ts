/**
 * jsdom has no `matchMedia`. This stand-in answers every query with "no match"
 * until a test says otherwise with `setMediaQuery`, and notifies listeners the
 * way a browser does when the answer changes.
 */
type Listener = (event: MediaQueryListEvent) => void

const matching = new Set<string>()
const listeners = new Map<string, Set<Listener>>()

function matchMedia(query: string): MediaQueryList {
  const list = {
    media: query,
    get matches() {
      return matching.has(query)
    },
    onchange: null,
    addEventListener(_type: string, listener: Listener) {
      if (!listeners.has(query)) listeners.set(query, new Set())
      listeners.get(query)!.add(listener)
    },
    removeEventListener(_type: string, listener: Listener) {
      listeners.get(query)?.delete(listener)
    },
    addListener(listener: Listener) {
      list.addEventListener('change', listener)
    },
    removeListener(listener: Listener) {
      list.removeEventListener('change', listener)
    },
    dispatchEvent: () => true,
  }
  return list as unknown as MediaQueryList
}

export function installMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    writable: true,
    value: matchMedia,
  })
}

/** Makes `query` match or not, and tells everything that listens for it. */
export function setMediaQuery(query: string, matches: boolean) {
  if (matches) matching.add(query)
  else matching.delete(query)
  const event = { matches, media: query } as MediaQueryListEvent
  for (const listener of [...(listeners.get(query) ?? [])]) listener(event)
}

export function resetMediaQueries() {
  matching.clear()
  listeners.clear()
}

export const REDUCED_TRANSPARENCY = '(prefers-reduced-transparency: reduce)'
export const NARROW_VIEWPORT = '(max-width: 767px)'
