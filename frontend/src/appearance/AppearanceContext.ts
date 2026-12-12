import { createContext, useContext } from 'react'

import type { SchemeChoice } from './appearance'

export type Appearance = {
  /** Whether surfaces are currently shown as glass. */
  glass: boolean
  /** True while the system's wish for reduced transparency keeps the glass look off. */
  systemOverride: boolean
  /** Stores the user's choice. It takes effect at once unless the system overrides it. */
  setGlass: (glass: boolean) => void
  /** The chosen colour scheme, and the one shown now. */
  scheme: SchemeChoice
  shownScheme: 'light' | 'dark'
  setScheme: (scheme: SchemeChoice) => void
}

export const AppearanceContext = createContext<Appearance | null>(null)

export function useAppearance(): Appearance {
  const appearance = useContext(AppearanceContext)
  if (!appearance) {
    throw new Error('useAppearance must be used inside <AppearanceProvider>')
  }
  return appearance
}
