/**
 * The glass look: what the user chose, what the system demands, and the one
 * attribute on the document that the styles in `index.css` react to.
 */

export const GLASS_STORAGE_KEY = 'boardcraft.appearance.glass'
export const REDUCED_TRANSPARENCY_QUERY =
  '(prefers-reduced-transparency: reduce)'

const DEFAULT_GLASS = true

// Holds the choice when the browser refuses to store it, so the setting still
// works until the page is closed.
let unsavedChoice: boolean | null = null

/** The user's own choice, or the default if none was ever made. */
export function readGlassChoice(): boolean {
  if (unsavedChoice !== null) return unsavedChoice
  try {
    const stored = localStorage.getItem(GLASS_STORAGE_KEY)
    if (stored === 'on') return true
    if (stored === 'off') return false
  } catch {
    // Storage is unavailable; fall through to the default.
  }
  return DEFAULT_GLASS
}

export function storeGlassChoice(glass: boolean): void {
  try {
    localStorage.setItem(GLASS_STORAGE_KEY, glass ? 'on' : 'off')
    unsavedChoice = null
  } catch {
    unsavedChoice = glass
  }
}

function reducedTransparencyQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || !window.matchMedia) return null
  return window.matchMedia(REDUCED_TRANSPARENCY_QUERY)
}

/** Whether the operating system or browser asks for reduced transparency. */
export function systemReducesTransparency(): boolean {
  return reducedTransparencyQuery()?.matches ?? false
}

/** Calls `onChange` whenever that system preference changes. Returns a function that stops listening. */
export function watchSystemTransparency(
  onChange: (reduced: boolean) => void,
): () => void {
  const query = reducedTransparencyQuery()
  if (!query) return () => {}
  const listener = (event: MediaQueryListEvent) => onChange(event.matches)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

/** The system preference wins over the choice; the choice itself is untouched. */
export function effectiveGlass(choice: boolean, systemOverride: boolean) {
  return systemOverride ? false : choice
}

/** Writes the state the styles react to. */
export function applyGlass(glass: boolean): void {
  document.documentElement.dataset.glass = glass ? 'on' : 'off'
}

/**
 * How strong the glass look is: 0 (nearly opaque) to 100 (clearly see-through),
 * in steps of 10. 50 is the look from before the slider existed.
 */
export const GLASS_STRENGTH_STORAGE_KEY = 'boardcraft.appearance.glassStrength'
export const DEFAULT_GLASS_STRENGTH = 50
export const GLASS_STRENGTH_STEP = 10

let unsavedStrength: number | null = null

/** A whole step between 0 and 100, or null if the value is no number. */
export function normaliseGlassStrength(value: unknown): number | null {
  const number = typeof value === 'string' ? Number(value) : value
  if (typeof number !== 'number' || !Number.isFinite(number)) return null
  const stepped = Math.round(number / GLASS_STRENGTH_STEP) * GLASS_STRENGTH_STEP
  return Math.min(100, Math.max(0, stepped))
}

export function readGlassStrength(): number {
  if (unsavedStrength !== null) return unsavedStrength
  try {
    const stored = localStorage.getItem(GLASS_STRENGTH_STORAGE_KEY)
    if (stored !== null && stored.trim() !== '') {
      const strength = normaliseGlassStrength(stored)
      if (strength !== null) return strength
    }
  } catch {
    // Storage is unavailable; fall through to the default.
  }
  return DEFAULT_GLASS_STRENGTH
}

export function storeGlassStrength(strength: number): void {
  try {
    localStorage.setItem(GLASS_STRENGTH_STORAGE_KEY, String(strength))
    unsavedStrength = null
  } catch {
    unsavedStrength = strength
  }
}

/** Writes the strength the glass tokens in `index.css` compute from, as 0 to 1. */
export function applyGlassStrength(strength: number): void {
  document.documentElement.style.setProperty(
    '--glass-strength',
    String(strength / 100),
  )
}

/** The colour scheme: light, dark, or whichever the system prefers. Light by default. */
export type SchemeChoice = 'light' | 'dark' | 'system'

export const SCHEME_STORAGE_KEY = 'boardcraft.appearance.scheme'
export const DARK_QUERY = '(prefers-color-scheme: dark)'

const SCHEMES: readonly SchemeChoice[] = ['light', 'dark', 'system']

let unsavedScheme: SchemeChoice | null = null

export function readSchemeChoice(): SchemeChoice {
  if (unsavedScheme !== null) return unsavedScheme
  try {
    const stored = localStorage.getItem(SCHEME_STORAGE_KEY)
    if (SCHEMES.includes(stored as SchemeChoice)) return stored as SchemeChoice
  } catch {
    // Storage is unavailable; fall through to the default.
  }
  return 'light'
}

export function storeSchemeChoice(scheme: SchemeChoice): void {
  try {
    localStorage.setItem(SCHEME_STORAGE_KEY, scheme)
    unsavedScheme = null
  } catch {
    unsavedScheme = scheme
  }
}

function darkQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || !window.matchMedia) return null
  return window.matchMedia(DARK_QUERY)
}

/** Whether the operating system or browser prefers a dark scheme. */
export function systemPrefersDark(): boolean {
  return darkQuery()?.matches ?? false
}

/** Calls `onChange` whenever the system's preferred scheme changes. Returns a function that stops listening. */
export function watchSystemScheme(
  onChange: (dark: boolean) => void,
): () => void {
  const query = darkQuery()
  if (!query) return () => {}
  const listener = (event: MediaQueryListEvent) => onChange(event.matches)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

export function effectiveScheme(
  choice: SchemeChoice,
  systemDark: boolean,
): 'light' | 'dark' {
  return choice === 'system' ? (systemDark ? 'dark' : 'light') : choice
}

/** Writes the scheme the styles react to. */
export function applyScheme(scheme: 'light' | 'dark'): void {
  document.documentElement.dataset.scheme = scheme
}

/** Applies the state for this visit. Called before the first render so no frame shows the wrong look. */
export function applyInitialAppearance(): void {
  applyGlass(effectiveGlass(readGlassChoice(), systemReducesTransparency()))
  applyGlassStrength(readGlassStrength())
  applyScheme(effectiveScheme(readSchemeChoice(), systemPrefersDark()))
}
