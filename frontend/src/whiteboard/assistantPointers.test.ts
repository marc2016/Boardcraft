import { describe, expect, it } from 'vitest'

import { answerParts, plainAnswer } from './assistantPointers'

const A = '11111111-1111-4111-8111-111111111111'
const B = '22222222-2222-4222-8222-222222222222'

describe('pointers in an answer', () => {
  it('splits words and pointers', () => {
    expect(
      answerParts(`Open: [[${A}|pricing page]] and [[${A}, ${B}|two notes]].`),
    ).toEqual([
      { kind: 'text', text: 'Open: ' },
      { kind: 'pointer', ids: [A], text: 'pricing page' },
      { kind: 'text', text: ' and ' },
      { kind: 'pointer', ids: [A, B], text: 'two notes' },
      { kind: 'text', text: '.' },
    ])
  })

  it('shows the words of a pointer that is not written as agreed', () => {
    expect(answerParts('See [[not-an-id|the note]] here')).toEqual([
      { kind: 'text', text: 'See the note here' },
    ])
    expect(answerParts(`See [[${A}|]] here`)).toEqual([
      { kind: 'text', text: 'See  here' },
    ])
    // Brackets that are no pointer stay as they were written.
    expect(answerParts('a [[b]] c [d]')).toEqual([
      { kind: 'text', text: 'a [[b]] c [d]' },
    ])
  })

  it('holds back a pointer that has not ended while the answer streams', () => {
    expect(answerParts(`Open: [[${A}|pric`, true)).toEqual([
      { kind: 'text', text: 'Open: ' },
    ])
    expect(answerParts('Open: [', true)).toEqual([
      { kind: 'text', text: 'Open: ' },
    ])
    expect(answerParts(`[[${A}|one]] and [[${B}`, true)).toEqual([
      { kind: 'pointer', ids: [A], text: 'one' },
      { kind: 'text', text: ' and ' },
    ])
    // Once the stream ended, what never closed shows the words it got to.
    expect(answerParts(`Open: [[${A}|pric`)).toEqual([
      { kind: 'text', text: 'Open: pric' },
    ])
  })

  it('gives the plain words', () => {
    expect(plainAnswer(`Open: [[${A}|pricing page]].`)).toBe(
      'Open: pricing page.',
    )
  })
})
