import { describe, expect, it } from 'vitest'

import { browserLanguage, LANGUAGES, loadMessages, plural } from '.'
import { en } from './en'

/** The keys of a text file, with the kind of each value, in a stable order. */
function shape(value: unknown, path = ''): string[] {
  if (typeof value === 'function') {
    return [`${path}:function/${value.length}`]
  }
  if (Array.isArray(value)) {
    return [`${path}:array/${value.length}`]
  }
  if (value && typeof value === 'object') {
    return Object.keys(value)
      .sort()
      .flatMap((key) =>
        shape((value as Record<string, unknown>)[key], `${path}.${key}`),
      )
  }
  return [`${path}:${typeof value}`]
}

describe('translations', () => {
  it.each(LANGUAGES.map(({ code }) => code))(
    'have every English text in %s, with the same values',
    async (code) => {
      const messages = await loadMessages(code)
      expect(shape(messages)).toEqual(shape(en))
    },
  )

  it('leave no text empty', async () => {
    for (const { code } of LANGUAGES) {
      const texts = shape(await loadMessages(code)).length
      expect(texts).toBeGreaterThan(0)
      const empty = JSON.stringify(await loadMessages(code)).includes('""')
      expect(empty, code).toBe(false)
    }
  })

  it('take the first browser language that Boardcraft has', () => {
    expect(browserLanguage(['ja', 'de-AT', 'fr'])).toBe('de')
    expect(browserLanguage(['pt-BR'])).toBe('pt')
    expect(browserLanguage(['ja'])).toBe('en')
    expect(browserLanguage([])).toBe('en')
  })

  it('pick the plural form the language needs', () => {
    expect(
      plural('pl', 1, {
        one: '# minuta',
        few: '# minuty',
        many: '# minut',
        other: '# minuty',
      }),
    ).toBe('1 minuta')
    expect(
      plural('pl', 3, {
        one: '# minuta',
        few: '# minuty',
        many: '# minut',
        other: '# minuty',
      }),
    ).toBe('3 minuty')
    expect(
      plural('pl', 5, {
        one: '# minuta',
        few: '# minuty',
        many: '# minut',
        other: '# minuty',
      }),
    ).toBe('5 minut')
    expect(plural('en', 2, { one: '# board', other: '# boards' })).toBe(
      '2 boards',
    )
  })
})
