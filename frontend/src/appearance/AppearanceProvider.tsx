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
  effectiveGlass,
  readGlassChoice,
  storeGlassChoice,
  systemReducesTransparency,
  watchSystemTransparency,
} from './appearance'

export function AppearanceProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState(readGlassChoice)
  const [systemOverride, setSystemOverride] = useState(
    systemReducesTransparency,
  )
  const glass = effectiveGlass(choice, systemOverride)

  useEffect(() => watchSystemTransparency(setSystemOverride), [])

  // Before the browser paints, so a switch never shows a mixed frame.
  useLayoutEffect(() => {
    applyGlass(glass)
  }, [glass])

  const setGlass = useCallback((next: boolean) => {
    storeGlassChoice(next)
    setChoice(next)
  }, [])

  const appearance = useMemo(
    () => ({ glass, systemOverride, setGlass }),
    [glass, systemOverride, setGlass],
  )

  return <AppearanceContext value={appearance}>{children}</AppearanceContext>
}
