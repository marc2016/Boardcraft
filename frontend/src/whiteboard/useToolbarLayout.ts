import { useContext, useEffect, useSyncExternalStore } from 'react'

import {
  fetchToolbarLayout,
  resetToolbarLayout,
  saveToolbarLayout,
} from '@/lib/api'

import { BoardContext } from './BoardContext'
import type { ToolbarLayout } from './toolbarLayout'

/** Kept on the device as well, so that the bar looks right before the server answers. */
export const TOOLBAR_KEY = 'boardcraft.toolbar'

let current: ToolbarLayout | null | undefined
let loading: Promise<void> | null = null
const listeners = new Set<() => void>()

function readDevice(): ToolbarLayout | null {
  try {
    const saved = JSON.parse(localStorage.getItem(TOOLBAR_KEY) ?? 'null')
    return saved !== null &&
      Array.isArray(saved.order) &&
      Array.isArray(saved.hidden)
      ? (saved as ToolbarLayout)
      : null
  } catch {
    return null
  }
}

function set(layout: ToolbarLayout | null) {
  current = layout
  try {
    if (layout === null) {
      localStorage.removeItem(TOOLBAR_KEY)
    } else {
      localStorage.setItem(TOOLBAR_KEY, JSON.stringify(layout))
    }
  } catch {
    // Without storage the choice still holds for this visit.
  }
  listeners.forEach((listener) => listener())
}

function snapshot(): ToolbarLayout | null {
  if (current === undefined) {
    current = readDevice()
  }
  return current
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

/** Asks the server once per visit; its answer wins over the device. */
function load() {
  loading ??= fetchToolbarLayout().then(
    (layout) => set(layout ?? null),
    () => {
      // Offline or signed out: the device's copy stays.
      loading = null
    },
  )
}

/** Forgets what was loaded, for tests. */
export function forgetToolbarLayout() {
  current = undefined
  loading = null
}

/**
 * The person's toolbar, and ways to change it; saved with the account. A guest
 * (#13) has no account: their toolbar is kept on the device only (#294).
 */
export function useToolbarLayout() {
  const layout = useSyncExternalStore(subscribe, snapshot)
  const guest = useContext(BoardContext)?.guestToken !== undefined
  useEffect(() => {
    if (!guest) {
      load()
    }
  }, [guest])
  return {
    layout,
    save: async (next: ToolbarLayout) => {
      set(next)
      if (!guest) {
        set(await saveToolbarLayout(next))
      }
    },
    reset: async () => {
      set(null)
      if (!guest) {
        await resetToolbarLayout()
      }
    },
  }
}
