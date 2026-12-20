import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

import { AppearanceContext } from './AppearanceContext'
import {
  applyGlass,
  applyScheme,
  effectiveGlass,
  effectiveScheme,
  readGlassChoice,
  readSchemeChoice,
  storeGlassChoice,
  storeSchemeChoice,
  systemPrefersDark,
  systemReducesTransparency,
  watchSystemScheme,
  watchSystemTransparency,
  type SchemeChoice,
} from './appearance'
import { refreshGlassBackdrops } from './glassRefresh'

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState(readGlassChoice)
  const [systemOverride, setSystemOverride] = useState(
    systemReducesTransparency,
  )
  const glass = effectiveGlass(choice, systemOverride)
  const [scheme, setSchemeChoice] = useState(readSchemeChoice)
  const [systemDark, setSystemDark] = useState(systemPrefersDark)
  const shownScheme = effectiveScheme(scheme, systemDark)

  useEffect(() => watchSystemTransparency(setSystemOverride), [])
  useEffect(() => watchSystemScheme(setSystemDark), [])

  useLayoutEffect(() => {
    applyScheme(shownScheme)
  }, [shownScheme])

  const setScheme = useCallback((next: SchemeChoice) => {
    storeSchemeChoice(next)
    setSchemeChoice(next)
  }, [])

  // Before the browser paints, so a switch never shows a mixed frame.
  useLayoutEffect(() => {
    applyGlass(glass)
  }, [glass])

  // Safari would leave the glass showing an old picture of what lies beneath.
  useEffect(() => (glass ? refreshGlassBackdrops() : undefined), [glass])

  const setGlass = useCallback((next: boolean) => {
    storeGlassChoice(next)
    setChoice(next)
  }, [])

  const appearance = useMemo(
    () => ({ glass, systemOverride, setGlass, scheme, shownScheme, setScheme }),
    [glass, systemOverride, setGlass, scheme, shownScheme, setScheme],
  )

  return <AppearanceContext value={appearance}>{children}</AppearanceContext>
}
