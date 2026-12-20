/**
 * Safari keeps the blurred backdrop of a glass surface as it was until
 * something about the surface itself changes: when only what lies beneath it
 * moves, such as the board while it pans or an element while it is dragged,
 * the surface goes on showing the old picture until the pointer passes over it
 * (#381). Chromium and Firefox follow on their own.
 *
 * So in WebKit browsers, whenever the page changes or scrolls, the glass
 * surfaces get a backdrop filter that differs from the last one by an amount
 * nobody sees (`.glass-tick` in `index.css`), once per frame at most. That
 * makes WebKit take a fresh backdrop in the same frame.
 */

/** The class that flips, and the surfaces that carry a backdrop filter. */
export const GLASS_TICK_CLASS = 'glass-tick'
const GLASS_SURFACES = '.surface, .pane'

/** Safari on the Mac, and every browser on iPhone and iPad, all of which are WebKit. */
export function isWebKit(userAgent = navigator.userAgent): boolean {
  return (
    /AppleWebKit\//.test(userAgent) &&
    // jsdom calls itself AppleWebKit as well, without either of these.
    /(Safari|Mobile)\//.test(userAgent) &&
    !/(Chrome|Chromium|Edg|Android)\//.test(userAgent)
  )
}

/**
 * Keeps the backdrops of glass surfaces up to date until the returned function
 * is called. Does nothing outside WebKit.
 */
export function refreshGlassBackdrops(
  root: HTMLElement = document.body,
  userAgent = navigator.userAgent,
): () => void {
  if (!isWebKit(userAgent) || typeof MutationObserver === 'undefined') {
    return () => {}
  }

  let tickedThisFrame = false
  let frame: number | null = null

  const tick = () => {
    // Twice in one frame would turn the filter back to where it was.
    if (tickedThisFrame) return
    tickedThisFrame = true
    frame = requestAnimationFrame(() => {
      tickedThisFrame = false
      frame = null
    })
    for (const surface of root.querySelectorAll(GLASS_SURFACES)) {
      surface.classList.toggle(GLASS_TICK_CLASS)
    }
    // The flips are changes too; they must not start the next round.
    observer.takeRecords()
  }

  const observer = new MutationObserver(tick)
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  })
  const options = { capture: true, passive: true } as const
  window.addEventListener('scroll', tick, options)

  return () => {
    observer.disconnect()
    window.removeEventListener('scroll', tick, options)
    if (frame !== null) cancelAnimationFrame(frame)
    for (const surface of root.querySelectorAll(`.${GLASS_TICK_CLASS}`)) {
      surface.classList.remove(GLASS_TICK_CLASS)
    }
  }
}
