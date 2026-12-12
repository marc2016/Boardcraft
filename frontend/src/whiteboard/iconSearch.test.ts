import { describe, expect, it } from 'vitest'

import { iconsIn, indexFrom, searchIcons } from './iconSearch'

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
