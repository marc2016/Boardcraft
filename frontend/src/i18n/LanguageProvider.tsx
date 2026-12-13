import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'

import {
  applyLanguage,
  currentLanguage,
  currentMessages,
  loadMessages,
} from '.'
import { LanguageContext } from './LanguageContext'
import type { Language } from './languages'

/** Holds the language shown; changing it re-renders the app in the new language. */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [shown, setShown] = useState(() => ({
    language: currentLanguage(),
    t: currentMessages(),
  }))
  const latest = useRef<Language>(shown.language)

  const setLanguage = useCallback(async (next: Language) => {
    latest.current = next
    const texts = await loadMessages(next)
    // A later choice made while this one was loading wins.
    if (latest.current !== next) {
      return
    }
    applyLanguage(next, texts)
    setShown((current) =>
      current.language === next ? current : { language: next, t: texts },
    )
  }, [])

  const value = useMemo(() => ({ ...shown, setLanguage }), [shown, setLanguage])
  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}
