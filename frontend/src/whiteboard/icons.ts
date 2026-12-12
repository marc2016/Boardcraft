/**
 * The drawings of the icons on a board. The app ships every Material Design
 * Icon as a file of its own (see `scripts/icons.mjs`); a board fetches only the
 * ones it shows, once, and keeps their paths here. Components that draw an icon
 * subscribe, so that they draw it as soon as it has come.
 */

import { useEffect, useSyncExternalStore } from 'react'

/** The version of `@mdi/svg` and `@mdi/js`; a unit test keeps the three in step. */
export const ICON_SET_VERSION = '7.4.47'

/** Where the files of the icon set lie. */
export const ICON_BASE = `${import.meta.env.BASE_URL}assets/icons/mdi-${ICON_SET_VERSION}/`

export function iconUrl(name: string): string {
  return `${ICON_BASE}${name}.svg`
}

/** A path, or `missing` when the app has no icon of that name. */
export type IconPath = string | 'missing'

const paths = new Map<string, IconPath>()
const pending = new Map<string, Promise<void>>()
const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) {
    listener()
  }
}

/** The path of an icon if it has been loaded. */
export function iconPath(name: string): IconPath | undefined {
  return paths.get(name)
}

/** The `d` of the single path in an icon's SVG file. */
export function pathOfSvg(svg: string): string | null {
  const match = /<path[^>]*\sd="([^"]+)"/.exec(svg)
  return match === null ? null : match[1]
}

/** A name as the files have it; anything else is not looked up at all. */
function wellFormed(name: string): boolean {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name) && name.length <= 64
}

function loadOne(name: string): Promise<void> {
  const known = pending.get(name)
  if (known !== undefined) {
    return known
  }
  const done = (async () => {
    let path: IconPath = 'missing'
    if (wellFormed(name)) {
      try {
        const response = await fetch(iconUrl(name))
        if (response.ok) {
          path = pathOfSvg(await response.text()) ?? 'missing'
        } else if (response.status !== 404) {
          // Try again later: the connection, not the name, may be at fault.
          pending.delete(name)
          return
        }
      } catch {
        pending.delete(name)
        return
      }
    }
    paths.set(name, path)
    notify()
  })()
  pending.set(name, done)
  return done
}

/** Fetches the icons not loaded yet. Resolves when all of them have come or failed. */
export async function loadIcons(names: Iterable<string>): Promise<void> {
  await Promise.all([...new Set(names)].map(loadOne))
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** The path of an icon, starting to load it if needed; undefined while it loads. */
export function useIconPath(name: string): IconPath | undefined {
  const path = useSyncExternalStore(subscribe, () => paths.get(name))
  useEffect(() => {
    if (!paths.has(name)) {
      void loadOne(name)
    }
  }, [name])
  return path
}

/** Forgets every loaded icon. For tests. */
export function forgetIcons(): void {
  paths.clear()
  pending.clear()
}
