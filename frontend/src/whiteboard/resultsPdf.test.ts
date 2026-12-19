import { describe, expect, it } from 'vitest'

import { resultsHtml } from './resultsPdf'

const ID = '11111111-1111-4111-8111-111111111111'

describe('resultsHtml', () => {
  const text = [
    '# Roadmap results',
    '## Summary',
    'The team wants a **clearer** pricing page.',
    '## Next steps',
    `1. Rewrite the [[${ID}|pricing page]]`,
    '2. Ask <b>sales</b>',
    '   - by Friday',
  ].join('\n')

  it('takes the first heading as the title and lays out the rest', () => {
    const html = resultsHtml(
      { text, meta: 'Roadmap · 19 December 2026', styles: '' },
      'Results',
    )
    expect(html).toContain('<title>Roadmap results</title>')
    expect(html).toContain('<h1>Roadmap results</h1>')
    expect(html).toContain('<p class="meta">Roadmap · 19 December 2026</p>')
    expect(html).toContain('<h2>Summary</h2>')
    expect(html).toContain('<strong>clearer</strong>')
    // Pointers are their words, and nothing of the answer is taken for HTML.
    expect(html).toContain('<li>Rewrite the pricing page</li>')
    expect(html).not.toContain(ID)
    expect(html).toContain(
      'Ask &lt;b&gt;sales&lt;/b&gt;<ul><li>by Friday</li></ul>',
    )
    expect(html).toContain('@page{size:210mm 297mm;margin:20mm}')
    expect(html).not.toContain('class="appendix"')
  })

  it('names an untitled document and adds the board on a page of its own', () => {
    const html = resultsHtml(
      {
        text: 'Only a paragraph.',
        meta: 'Roadmap',
        styles: '',
        appendix: { heading: 'The board', svg: '<svg></svg>' },
      },
      'Results of Roadmap',
    )
    expect(html).toContain('<h1>Results of Roadmap</h1>')
    expect(html).toContain('<p>Only a paragraph.</p>')
    expect(html).toContain(
      '<section class="appendix"><h2>The board</h2><svg></svg></section>',
    )
    expect(html).toContain('.appendix{break-before:page')
  })
})
