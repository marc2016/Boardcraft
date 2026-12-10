import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

import { installMatchMedia, resetMediaQueries } from './media'

beforeEach(() => {
  installMatchMedia()
})

afterEach(() => {
  cleanup()
  resetMediaQueries()
  localStorage.clear()
  delete document.documentElement.dataset.glass
})
