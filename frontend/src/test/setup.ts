import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'
import { applyLanguage } from '@/i18n'
import { en } from '@/i18n/en'

import { installFakeBoardServer } from './boardServer'
import { installMatchMedia, resetMediaQueries } from './media'
import { forgetCookies, installFakeServer } from './server'
import { forgetToolbarLayout } from '@/whiteboard/useToolbarLayout'

// Parts of the browser that Radix's menus rely on and jsdom does not have.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver ??= ResizeObserverStub
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.setPointerCapture ??= () => {}
Element.prototype.releasePointerCapture ??= () => {}
Element.prototype.scrollIntoView ??= () => {}
document.elementFromPoint ??= () => null
// jsdom has no canvas to draw on, and says so loudly on every attempt.
HTMLCanvasElement.prototype.getContext = () => null

beforeEach(() => {
  installMatchMedia()
  installFakeServer()
  installFakeBoardServer()
})

afterEach(() => {
  cleanup()
  resetMediaQueries()
  localStorage.clear()
  // Tests read the English texts; a test that switched the language leaves none behind.
  applyLanguage('en', en)
  forgetToolbarLayout()
  forgetCookies()
  delete document.documentElement.dataset.glass
  document.documentElement.style.removeProperty('--glass-strength')
})
