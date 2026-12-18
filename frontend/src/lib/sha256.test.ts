import { describe, expect, it } from 'vitest'

import { sha256Hex } from './sha256'

describe('sha256Hex', () => {
  it('gives the known digests', () => {
    expect(sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    )
    expect(sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
    )
  })

  it('handles long and non-ASCII texts', () => {
    expect(sha256Hex('ä'.repeat(55))).toBe(
      '204b5911ea1041f7b6f88acccd06347779c1fdd92f4b69a701bb5351b7588d49',
    )
    expect(sha256Hex('x'.repeat(56))).toBe(
      '04c26261370ee7541549d16dee320c723e3fd14671e66a099afe0a377c16888e',
    )
    expect(sha256Hex('y'.repeat(200))).toBe(
      '8ca9bfd43d61bf0ab214f1b75fb137479da5ed86dd0ab570d4fa70eb1594c268',
    )
    expect(sha256Hex('Grüße 😀')).toBe(
      '3436cf1c2f912923eb6c58432bc973f1e3bf57852f000822b53954e45e6c5be4',
    )
  })
})
