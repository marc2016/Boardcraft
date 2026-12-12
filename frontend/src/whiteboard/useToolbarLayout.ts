import { useEffect, useSyncExternalStore } from 'react'

import {
  fetchToolbarLayout,
  resetToolbarLayout,
  saveToolbarLayout,
} from '@/lib/api'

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

/** The person's toolbar, and ways to change it; saved with the account. */
export function useToolbarLayout() {
  const layout = useSyncExternalStore(subscribe, snapshot)
  useEffect(load, [])
  return {
    layout,
    save: async (next: ToolbarLayout) => {
      set(next)
      set(await saveToolbarLayout(next))
    },
    reset: async () => {
      set(null)
      await resetToolbarLayout()
    },
  }
}
