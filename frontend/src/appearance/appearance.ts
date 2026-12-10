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

/** Applies the state for this visit. Called before the first render so no frame shows the wrong look. */
export function applyInitialAppearance(): void {
  applyGlass(effectiveGlass(readGlassChoice(), systemReducesTransparency()))
}
