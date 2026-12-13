import { en, type Messages } from './en'
import {
  browserLanguage,
  readStoredLanguage,
  storeLanguage,
  type Language,
} from './languages'

export type { Messages } from './en'
export * from './languages'
export { plural } from './plural'

/** The other languages' texts are separate chunks, loaded when a language is first shown. */
const LOADERS: Record<Exclude<Language, 'en'>, () => Promise<Messages>> = {
  de: () => import('./de').then((module) => module.messages),
  fr: () => import('./fr').then((module) => module.messages),
  es: () => import('./es').then((module) => module.messages),
  it: () => import('./it').then((module) => module.messages),
  nl: () => import('./nl').then((module) => module.messages),
  pl: () => import('./pl').then((module) => module.messages),
  pt: () => import('./pt').then((module) => module.messages),
}

const loaded = new Map<Language, Messages>([['en', en]])

let language: Language = 'en'
let messages: Messages = en

/** The texts of a language, loading them if needed. */
export async function loadMessages(wanted: Language): Promise<Messages> {
  const known = loaded.get(wanted)
  if (known) {
    return known
  }
  const fetched = await LOADERS[wanted as Exclude<Language, 'en'>]()
  loaded.set(wanted, fetched)
  return fetched
}

/** The language shown now. */
export function currentLanguage(): Language {
  return language
}

/** The texts of the language shown now, for code outside of components. */
export function currentMessages(): Messages {
  return messages
}

/**
 * A record of names whose words come from the language shown at the moment they
 * are read, for tables of names kept outside of components.
 */
export function translated<K extends PropertyKey>(
  pick: (texts: Messages) => Record<K, string>,
): Record<K, string> {
  return new Proxy({} as Record<K, string>, {
    get: (_, key) => pick(messages)[key as K],
    has: (_, key) => key in pick(messages),
    ownKeys: () => Reflect.ownKeys(pick(messages)),
    getOwnPropertyDescriptor: (_, key) => ({
      enumerable: true,
      configurable: true,
      value: pick(messages)[key as K],
    }),
  })
}

/** Makes a loaded language the one shown: for code outside components, the page and the next visit. */
export function applyLanguage(next: Language, texts: Messages) {
  language = next
  messages = texts
  document.documentElement.lang = next
  storeLanguage(next)
}

/** Before the first paint: the language last shown here, else the browser's. */
export async function loadInitialLanguage(): Promise<void> {
  const wanted = readStoredLanguage() ?? browserLanguage()
  try {
    applyLanguage(wanted, await loadMessages(wanted))
  } catch {
    // Without the chunk, for example offline after an update, English stays.
    applyLanguage('en', en)
  }
}
