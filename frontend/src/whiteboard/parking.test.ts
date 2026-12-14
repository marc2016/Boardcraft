import { describe, expect, it } from 'vitest'

import { applyLanguage, loadMessages } from '@/i18n'

import { countText } from './parking'
import type { BoardStore } from './store'

/** A store whose lot has `done` of `total` people parked. */
function storeWith(done: number, total: number): BoardStore {
  return { lotCount: () => ({ done, total }) } as unknown as BoardStore
}

describe('countText', () => {
  it('counts in English', () => {
    expect(countText(storeWith(4, 7), 'p')).toBe('4 of 7 done')
  })

  it('counts in the chosen language', async () => {
    applyLanguage('de', await loadMessages('de'))
    expect(countText(storeWith(1, 3), 'p')).toBe('1 von 3 fertig')
  })

  it('takes the plural form the number of people done calls for', async () => {
    applyLanguage('fr', await loadMessages('fr'))
    expect(countText(storeWith(1, 3), 'p')).toBe('1 sur 3 a terminé')
    expect(countText(storeWith(2, 3), 'p')).toBe('2 sur 3 ont terminé')
  })
})
