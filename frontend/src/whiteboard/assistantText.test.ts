import { describe, expect, it } from 'vitest'

import {
  answerAsText,
  answerBlocks,
  cutForBoard,
  inline,
  TEXT_ELEMENT_LENGTH,
} from './assistantText'

const A = '11111111-1111-4111-8111-111111111111'

describe('formatting in an answer', () => {
  it('reads headings, paragraphs and lists', () => {
    expect(
      answerBlocks(
        '# Results\n\nTwo lines\nof text.\n- one\n- two\n\n1. first\n2) second',
      ),
    ).toEqual([
      { kind: 'heading', level: 1, parts: [{ kind: 'text', text: 'Results' }] },
      {
        kind: 'paragraph',
        parts: [{ kind: 'text', text: 'Two lines\nof text.' }],
      },
      {
        kind: 'list',
        ordered: false,
        items: [
          { parts: [{ kind: 'text', text: 'one' }], items: [], ordered: false },
          { parts: [{ kind: 'text', text: 'two' }], items: [], ordered: false },
        ],
      },
      {
        kind: 'list',
        ordered: true,
        items: [
          {
            parts: [{ kind: 'text', text: 'first' }],
            items: [],
            ordered: true,
          },
          {
            parts: [{ kind: 'text', text: 'second' }],
            items: [],
            ordered: true,
          },
        ],
      },
    ])
  })

  it('nests a list one level and no deeper', () => {
    const [list] = answerBlocks('- a\n  - b\n      - c\n- d')
    expect(list).toMatchObject({
      kind: 'list',
      items: [
        {
          parts: [{ text: 'a' }],
          items: [{ parts: [{ text: 'b' }] }, { parts: [{ text: 'c' }] }],
        },
        { parts: [{ text: 'd' }], items: [] },
      ],
    })
  })

  it('reads bold, italic, code and pointers within a line', () => {
    expect(inline(`**Most liked:** [[${A}|pair more]], *not* \`x*y\``)).toEqual(
      [
        { kind: 'bold', parts: [{ kind: 'text', text: 'Most liked:' }] },
        { kind: 'text', text: ' ' },
        { kind: 'pointer', ids: [A], text: 'pair more' },
        { kind: 'text', text: ', ' },
        { kind: 'italic', parts: [{ kind: 'text', text: 'not' }] },
        { kind: 'text', text: ' ' },
        { kind: 'code', text: 'x*y' },
      ],
    )
    expect(inline(`**[[${A}|bold pointer]]**`)).toEqual([
      {
        kind: 'bold',
        parts: [{ kind: 'pointer', ids: [A], text: 'bold pointer' }],
      },
    ])
  })

  it('leaves what is no formatting as typed', () => {
    for (const typed of [
      '2 * 3 * 4',
      'a ** b',
      '<img src=x onerror=alert(1)>',
      '[a link](https://example.com)',
      '#hashtag',
      '| a | b |',
    ]) {
      expect(answerBlocks(typed)).toEqual([
        { kind: 'paragraph', parts: [{ kind: 'text', text: typed }] },
      ])
    }
  })

  it('shows half of a streaming answer without flicker of ids', () => {
    expect(answerBlocks(`- one\n- [[${A}|tw`, true)).toMatchObject([
      { kind: 'list', items: [{ parts: [{ text: 'one' }] }, { parts: [] }] },
    ])
    // Formatting that has not closed yet shows as typed until it does.
    expect(answerBlocks('**bo', true)).toEqual([
      { kind: 'paragraph', parts: [{ kind: 'text', text: '**bo' }] },
    ])
  })

  it('gives an answer as plain text', () => {
    expect(
      answerAsText(
        `## Results\n- **Pair more** ([[${A}|4 votes]])\n  - on Tuesdays\n- Fewer meetings\n\n1. *First*\n2. Second\n\nDone.`,
      ),
    ).toBe(
      'Results\n\n• Pair more (4 votes)\n   – on Tuesdays\n• Fewer meetings\n\n1. First\n2. Second\n\nDone.',
    )
  })

  it('cuts a long text at the end of a paragraph', () => {
    expect(cutForBoard('short')).toEqual({ text: 'short', cut: false })
    const long = `${'a'.repeat(6000)}\n\n${'b'.repeat(6000)}`
    expect(cutForBoard(long)).toEqual({ text: 'a'.repeat(6000), cut: true })
    expect(cutForBoard('c'.repeat(12000)).text).toHaveLength(
      TEXT_ELEMENT_LENGTH,
    )
  })
})
