import { describe, expect, it } from 'vitest'

import { hostOf, webAddress } from './linkAddress'

describe('webAddress', () => {
  it('keeps http and https addresses', () => {
    expect(webAddress('  https://example.com/a?b=1#c ')).toBe(
      'https://example.com/a?b=1#c',
    )
    expect(webAddress('http://example.com')).toBe('http://example.com')
    expect(webAddress('HTTPS://Example.com/x')).toBe('HTTPS://Example.com/x')
  })

  it('refuses everything else', () => {
    for (const text of [
      '',
      'example.com',
      'javascript:alert(1)',
      'data:text/html,hi',
      'ftp://example.com',
      'https://user:pw@example.com/',
      'https:///path',
      'https://exa mple.com',
      'see https://example.com',
      `https://example.com/${'x'.repeat(2000)}`,
    ]) {
      expect(webAddress(text), text).toBeNull()
    }
  })
})

describe('hostOf', () => {
  it('names the host without www', () => {
    expect(hostOf('https://www.example.com/a')).toBe('example.com')
    expect(hostOf('http://docs.example.org')).toBe('docs.example.org')
  })
})
