import { describe, expect, it } from 'vitest'

import metaFile from '@mdi/svg/meta.json?raw'
import {
  HIDDEN_CATEGORIES,
  iconIndex,
  // @ts-expect-error The build script is plain JavaScript.
} from '../../scripts/iconIndex.mjs'
// @ts-expect-error The build script is plain JavaScript.
import { untranslatedCategories } from '../../scripts/iconWords.mjs'

import {
  categoryName,
  iconsIn,
  indexFrom,
  searchIcons,
  type IconIndexFile,
} from './iconSearch'

const index = indexFrom({
  categories: ['Weather', 'Home Automation'],
  icons: [
    ['lightbulb', ['idea'], [1]],
    ['lightbulb-outline', [], [1]],
    ['lightbulb-on-outline', [], [1]],
    ['weather-sunny', ['sun'], [0]],
    ['umbrella', [], [0]],
    ['bulb-fake', [], []],
    ['brightness', ['idea-light'], []],
  ],
})

const names = (query: string) =>
  searchIcons(index, query).map((entry) => entry.name)

describe('searching icons', () => {
  it('finds a word inside a name, shorter names first', () => {
    expect(names('bulb')).toEqual([
      'bulb-fake',
      'lightbulb',
      'lightbulb-outline',
      'lightbulb-on-outline',
    ])
  })

  it('finds icons by alias after those found by name', () => {
    expect(names('idea')).toEqual(['lightbulb', 'brightness'])
    expect(names('sun')).toEqual(['weather-sunny'])
  })

  it('finds icons by category, after those found by name', () => {
    expect(names('weather')).toEqual(['weather-sunny', 'umbrella'])
  })

  it('needs every word of the query', () => {
    expect(names('lightbulb on')).toEqual(['lightbulb-on-outline'])
    expect(names('bulb weather')).toEqual([])
  })

  it('offers everything for an empty query', () => {
    expect(names('  ')).toHaveLength(7)
  })

  it('lists the icons of a category', () => {
    expect(iconsIn(index, 0).map((entry) => entry.name)).toEqual([
      'weather-sunny',
      'umbrella',
    ])
  })
})

describe('searching icons in other languages', () => {
  const index = indexFrom({
    categories: ['Weather', 'Home Automation'],
    icons: [
      ['home', ['house'], [1]],
      ['delete', ['trash', 'bin'], []],
      ['trash-can', [], []],
      ['pencil', [], []],
      ['penguin', [], []],
      ['open-in-new', [], []],
      ['weather-sunny', ['sun'], [0]],
      ['umbrella', [], [0]],
      ['hand-okay', ['thumb-up-ok'], []],
    ],
    translations: {
      de: {
        categories: ['Wetter', 'Smart Home'],
        words: [
          ['Haus', ['home', 'house']],
          ['Mülleimer', ['delete', 'trash']],
          ['Stift', ['pencil', 'pen']],
          ['Daumen', ['thumb-up']],
        ],
      },
      fr: {
        categories: ['Météo', 'Domotique'],
        words: [['poubelle', ['delete', 'trash']]],
      },
    },
  })
  const names = (query: string) =>
    searchIcons(index, query).map((entry) => entry.name)

  it('finds icons by a word of any language', () => {
    expect(names('Haus')).toEqual(['home'])
    expect(names('mülleimer')).toEqual(['delete', 'trash-can'])
    expect(names('poubelle')).toEqual(['delete', 'trash-can'])
  })

  it('finds a word that is begun, and without umlauts', () => {
    expect(names('müll')).toEqual(['delete', 'trash-can'])
    expect(names('muelleimer')).toEqual(['delete', 'trash-can'])
    expect(names('mulleimer')).toEqual(['delete', 'trash-can'])
  })

  it('takes the English words as whole words of the name', () => {
    expect(names('stift')).toEqual(['pencil'])
  })

  it('finds aliases written with a hyphen', () => {
    expect(names('daumen')).toEqual(['hand-okay'])
  })

  it('finds icons by a category in any language', () => {
    expect(names('wetter')).toEqual(['umbrella', 'weather-sunny'])
    expect(names('meteo')).toEqual(['umbrella', 'weather-sunny'])
  })

  it('names categories in a language, English where it has none', () => {
    expect(categoryName(index, 0, 'de')).toBe('Wetter')
    expect(categoryName(index, 0, 'pl')).toBe('Weather')
  })
})

describe('the translations of the icon set', () => {
  const meta = JSON.parse(metaFile) as { tags: string[] }[]
  const categories = [...new Set(meta.flatMap((icon) => icon.tags))].filter(
    (tag) => !(HIDDEN_CATEGORIES as string[]).includes(tag),
  )

  it('name every category offered in every language', () => {
    expect(untranslatedCategories(categories)).toEqual([])
  })

  it('find the trash icons in every language', () => {
    const index = indexFrom(iconIndex(meta) as IconIndexFile)
    for (const word of [
      'Mülleimer',
      'poubelle',
      'papelera',
      'cestino',
      'prullenbak',
      'kosz',
      'lixo',
    ]) {
      expect(
        searchIcons(index, word).map((entry) => entry.name),
        word,
      ).toContain('trash-can')
    }
  })
})
