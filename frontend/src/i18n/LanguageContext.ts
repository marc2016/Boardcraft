import { createContext, useContext } from 'react'

import { en, type Messages } from './en'
import type { Language } from './languages'

export type LanguageState = {
  /** The language shown. */
  language: Language
  /** Its texts. */
  t: Messages
  /** Shows another language; its texts are loaded first if needed. */
  setLanguage: (language: Language) => Promise<void>
}

/** Without a provider, as in some tests: English. */
export const LanguageContext = createContext<LanguageState>({
  language: 'en',
  t: en,
  setLanguage: async () => {},
})

/** The texts in the language shown. */
export function useT(): Messages {
  return useContext(LanguageContext).t
}

export function useLanguage(): LanguageState {
  return useContext(LanguageContext)
}
