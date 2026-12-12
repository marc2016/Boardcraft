import { describe, expect, it } from 'vitest'

import { qrPath } from './qr'

describe('qrPath', () => {
  it('draws a link as squares inside a quiet zone', () => {
    const { path, size } = qrPath('https://boardcraft.example/g/abc')
    // Version 3 has 29 modules a side, and four more on each side are left white.
    expect(size).toBe(29 + 8)
    expect(path.startsWith('M4 4h7v1h-7z')).toBe(true)
    expect(path).not.toMatch(/M[0-3] /)
  })

  it('is the same for the same link', () => {
    expect(qrPath('https://x.test/g/1')).toEqual(qrPath('https://x.test/g/1'))
    expect(qrPath('https://x.test/g/1').path).not.toEqual(
      qrPath('https://x.test/g/2').path,
    )
  })
})
