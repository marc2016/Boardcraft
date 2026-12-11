import { describe, expect, it } from 'vitest'

import { linesHeight, textWidth, wrapText } from './text'

// Without a canvas every character is 0.55 of the font size wide: 5.5 at size 10.

describe('wrapText', () => {
  it('keeps text that fits on one line', () => {
    expect(wrapText('hello world', 100, 10)).toEqual(['hello world'])
  })

  it('breaks between words', () => {
    expect(wrapText('hello world', 55, 10)).toEqual(['hello', 'world'])
  })

  it('drops the space at which it breaks', () => {
    expect(wrapText('aaaaa bbbbb', 30, 10)).toEqual(['aaaaa', 'bbbbb'])
  })

  it('keeps the line breaks of the text, empty lines included', () => {
    expect(wrapText('a\n\nb', 100, 10)).toEqual(['a', '', 'b'])
  })

  it('cuts a word that is wider than a line', () => {
    expect(wrapText('abcdefghijklmnopqrstuvwxy', 56, 10)).toEqual([
      'abcdefghij',
      'klmnopqrst',
      'uvwxy',
    ])
  })

  it('goes on after a cut word on the same line', () => {
    expect(wrapText('abcdefghijkl mn', 56, 10)).toEqual(['abcdefghij', 'kl mn'])
  })

  it('gives one empty line for no text', () => {
    expect(wrapText('', 100, 10)).toEqual([''])
  })
})

describe('measuring', () => {
  it('grows with the text and the font size', () => {
    expect(textWidth('abcd', 10)).toBeCloseTo(22)
    expect(textWidth('abcd', 20)).toBeCloseTo(44)
  })

  it('counts no lines as one line', () => {
    expect(linesHeight(0, 10)).toBeCloseTo(13)
    expect(linesHeight(3, 10)).toBeCloseTo(39)
  })
})
