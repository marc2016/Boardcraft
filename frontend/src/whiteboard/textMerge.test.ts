import { describe, expect, it } from 'vitest'

import { caretAfter, changeBetween, mergeTexts } from './textMerge'

describe('merging typed text', () => {
  it('finds the one changed range', () => {
    expect(changeBetween('hello world', 'hello brave world')).toEqual({
      start: 6,
      end: 6,
      text: 'brave ',
    })
    expect(changeBetween('abc', 'abc')).toEqual({ start: 3, end: 3, text: '' })
    expect(changeBetween('abcd', 'ad')).toEqual({ start: 1, end: 3, text: '' })
  })

  it('takes the one side when the other did nothing', () => {
    expect(mergeTexts('a', 'ab', 'a')).toBe('ab')
    expect(mergeTexts('a', 'a', 'ac')).toBe('ac')
    expect(mergeTexts('a', 'ab', 'ab')).toBe('ab')
  })

  it('keeps changes in different places', () => {
    expect(
      mergeTexts('Plan the trip', 'Plan the long trip', 'Plan the trip!'),
    ).toBe('Plan the long trip!')
    expect(
      mergeTexts('Plan the trip', 'Plan the trip!', 'We plan the trip'),
    ).toBe('We plan the trip!')
    expect(
      mergeTexts('first\nsecond', 'first line\nsecond', 'first\nsecond line'),
    ).toBe('first line\nsecond line')
  })

  it('keeps what both typed at the same place, the own first', () => {
    expect(mergeTexts('ab', 'aXb', 'aYb')).toBe('aXYb')
  })

  it('keeps what both typed when the changes overlap', () => {
    expect(mergeTexts('one two three', 'one 2 three', 'one tw0 thr3e')).toBe(
      'one 20 thr3e',
    )
  })

  it('keeps the caret at its place in the text', () => {
    expect(caretAfter('hello', 'oh hello', 5)).toBe(8)
    expect(caretAfter('hello', 'hello there', 2)).toBe(2)
    expect(caretAfter('hello world', 'hello world', 4)).toBe(4)
    expect(caretAfter('abcdef', 'af', 3)).toBe(1)
  })
})
