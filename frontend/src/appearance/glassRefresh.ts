/**
 * Safari keeps the blurred backdrop of a glass surface as it was until
 * something about the surface itself changes: when only what lies beneath it
 * moves, such as the board while it pans or an element while it is dragged,
 * the surface goes on showing the old picture until the pointer passes over it
 * (#381). Chromium and Firefox follow on their own.
 *
 * So in Apple's WebKit, whenever the page changes or scrolls, the glass
 * surfaces get a backdrop filter that differs from the last one by an amount
 * nobody sees (`.glass-tick` in `index.css`), every `REFRESH_MS` at most and
 * once more after the last change. That makes WebKit take a fresh backdrop.
 */

/** The class that flips, and the surfaces that carry a backdrop filter. */
export const GLASS_TICK_CLASS = 'glass-tick'
const GLASS_SURFACES = '.surface, .pane'
/**
 * How often at most. A new filter costs WebKit some work, so on every frame it
 * could make the board itself stutter while it moves; the last change is
 * always followed by one more refresh.
 */
export const REFRESH_MS = 50

/** What the browser says of itself. */
export interface Browser {
  userAgent: string
  platform: string
}

/**
 * Safari on the Mac, and every browser on iPhone and iPad, all of which are
 * Apple's WebKit. WebKit on Linux, as in the browser tests, draws no blur at
 * all and is left out by its platform, which a device's user agent in a test
 * does not change; jsdom names no platform.
 */
export function isAppleWebKit({ userAgent, platform }: Browser): boolean {
  return (
    /AppleWebKit\//.test(userAgent) &&
    !/(Chrome|Chromium|Edg|Android)\//.test(userAgent) &&
    /^(Mac|iPhone|iPad|iPod)/.test(platform)
  )
}

/**
 * Keeps the backdrops of glass surfaces up to date until the returned function
 * is called. Does nothing outside Apple's WebKit.
 */
export function refreshGlassBackdrops(
  root: HTMLElement = document.body,
  browser: Browser = navigator,
): () => void {
  if (!isAppleWebKit(browser) || typeof MutationObserver === 'undefined') {
    return () => {}
  }

  let lastFlip = -Infinity
  let timer: ReturnType<typeof setTimeout> | null = null

  const flip = () => {
    timer = null
    lastFlip = performance.now()
    for (const surface of root.querySelectorAll(GLASS_SURFACES)) {
      surface.classList.toggle(GLASS_TICK_CLASS)
    }
    // The flips are changes too; they must not start the next round.
    observer.takeRecords()
  }

  const tick = () => {
    if (timer !== null) return
    const wait = lastFlip + REFRESH_MS - performance.now()
    if (wait <= 0) flip()
    else timer = setTimeout(flip, wait)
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
    if (timer !== null) clearTimeout(timer)
    for (const surface of root.querySelectorAll(`.${GLASS_TICK_CLASS}`)) {
      surface.classList.remove(GLASS_TICK_CLASS)
    }
  }
}
