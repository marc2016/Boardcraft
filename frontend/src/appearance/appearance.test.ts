import { beforeEach, describe, expect, it, vi } from 'vitest'

import { REDUCED_TRANSPARENCY, setMediaQuery } from '@/test/media'

// A fresh copy per test, so the in-memory fallback of one test cannot leak
// into the next.
async function loadAppearance() {
  return await import('./appearance')
}

function glassAttribute() {
  return document.documentElement.dataset.glass
}

beforeEach(() => {
  vi.resetModules()
})

describe('appearance', () => {
  it('has the glass look on for a first visit', async () => {
    const appearance = await loadAppearance()

    appearance.applyInitialAppearance()

    expect(appearance.readGlassChoice()).toBe(true)
    expect(glassAttribute()).toBe('on')
  })

  it('keeps the choice for later visits in the same browser', async () => {
    const firstVisit = await loadAppearance()
    firstVisit.storeGlassChoice(false)

    vi.resetModules()
    const laterVisit = await loadAppearance()
    laterVisit.applyInitialAppearance()

    expect(localStorage.getItem(firstVisit.GLASS_STORAGE_KEY)).toBe('off')
    expect(laterVisit.readGlassChoice()).toBe(false)
    expect(glassAttribute()).toBe('off')
  })

  it('ignores a stored value it does not know', async () => {
    const appearance = await loadAppearance()
    localStorage.setItem(appearance.GLASS_STORAGE_KEY, 'half')

    expect(appearance.readGlassChoice()).toBe(true)
  })

  it('keeps working in memory when the browser refuses to store the choice', async () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('denied', 'SecurityError')
    })
    const appearance = await loadAppearance()

    expect(appearance.readGlassChoice()).toBe(true)
    appearance.storeGlassChoice(false)
    expect(appearance.readGlassChoice()).toBe(false)
    appearance.storeGlassChoice(true)
    expect(appearance.readGlassChoice()).toBe(true)

    // The choice lasts only as long as the page: a reload starts from the default.
    appearance.storeGlassChoice(false)
    vi.resetModules()
    const afterReload = await loadAppearance()
    expect(afterReload.readGlassChoice()).toBe(true)
  })

  it('lets the system preference force the glass look off without touching the choice', async () => {
    const appearance = await loadAppearance()
    appearance.storeGlassChoice(true)
    setMediaQuery(REDUCED_TRANSPARENCY, true)

    appearance.applyInitialAppearance()

    expect(appearance.systemReducesTransparency()).toBe(true)
    expect(glassAttribute()).toBe('off')
    expect(appearance.readGlassChoice()).toBe(true)
    expect(localStorage.getItem(appearance.GLASS_STORAGE_KEY)).toBe('on')
  })

  it('reports when the system preference is lifted, so the choice can return', async () => {
    const appearance = await loadAppearance()
    setMediaQuery(REDUCED_TRANSPARENCY, true)
    const seen: boolean[] = []
    const stop = appearance.watchSystemTransparency((reduced) => {
      seen.push(reduced)
      appearance.applyGlass(
        appearance.effectiveGlass(appearance.readGlassChoice(), reduced),
      )
    })

    setMediaQuery(REDUCED_TRANSPARENCY, false)
    expect(seen).toEqual([false])
    expect(glassAttribute()).toBe('on')

    stop()
    setMediaQuery(REDUCED_TRANSPARENCY, true)
    expect(seen).toEqual([false])
  })

  it('treats a browser without matchMedia as having no preference', async () => {
    vi.stubGlobal('matchMedia', undefined)
    const appearance = await loadAppearance()

    expect(appearance.systemReducesTransparency()).toBe(false)
    expect(appearance.watchSystemTransparency(() => {})).toBeTypeOf('function')
  })

  describe('glass strength', () => {
    function strengthProperty() {
      return document.documentElement.style.getPropertyValue('--glass-strength')
    }

    it('is 50 for a first visit and written as 0.5', async () => {
      const appearance = await loadAppearance()

      appearance.applyInitialAppearance()

      expect(appearance.readGlassStrength()).toBe(50)
      expect(strengthProperty()).toBe('0.5')
    })

    it('keeps the strength for later visits in the same browser', async () => {
      const firstVisit = await loadAppearance()
      firstVisit.storeGlassStrength(80)

      vi.resetModules()
      const laterVisit = await loadAppearance()
      laterVisit.applyInitialAppearance()

      expect(laterVisit.readGlassStrength()).toBe(80)
      expect(strengthProperty()).toBe('0.8')
    })

    it.each([
      ['nonsense', 50],
      ['', 50],
      ['-20', 0],
      ['250', 100],
      ['47', 50],
    ])('reads a stored %j as %d', async (stored, expected) => {
      const appearance = await loadAppearance()
      localStorage.setItem(appearance.GLASS_STRENGTH_STORAGE_KEY, stored)

      expect(appearance.readGlassStrength()).toBe(expected)
    })

    it('keeps the strength for the visit when the browser refuses to store it', async () => {
      const appearance = await loadAppearance()
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('quota')
      })

      appearance.storeGlassStrength(30)

      expect(appearance.readGlassStrength()).toBe(30)
      vi.restoreAllMocks()
    })
  })
})
