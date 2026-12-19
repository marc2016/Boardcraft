import { describe, expect, it } from 'vitest'

import { encodeWav, voiceTime } from './assistantVoice'

describe('encodeWav', () => {
  it('writes 16-bit PCM with one channel and a header the server reads', async () => {
    const wav = encodeWav(new Float32Array([0, 1, -1, 0.5, 2]), 16000)
    const bytes = new DataView(await wav.arrayBuffer())
    const tag = (at: number) =>
      String.fromCharCode(...[0, 1, 2, 3].map((i) => bytes.getUint8(at + i)))

    expect(wav.type).toBe('audio/wav')
    expect(bytes.byteLength).toBe(44 + 10)
    expect([tag(0), tag(8), tag(12), tag(36)]).toEqual([
      'RIFF',
      'WAVE',
      'fmt ',
      'data',
    ])
    expect(bytes.getUint32(4, true)).toBe(36 + 10)
    // PCM, one channel, 16 kHz, 32000 bytes a second, 16 bit.
    expect(bytes.getUint16(20, true)).toBe(1)
    expect(bytes.getUint16(22, true)).toBe(1)
    expect(bytes.getUint32(24, true)).toBe(16000)
    expect(bytes.getUint32(28, true)).toBe(32000)
    expect(bytes.getUint16(34, true)).toBe(16)
    expect(bytes.getUint32(40, true)).toBe(10)
    // Silence, the loudest in both directions, half, and what is too loud is cut.
    expect(
      [0, 1, 2, 3, 4].map((i) => bytes.getInt16(44 + i * 2, true)),
    ).toEqual([0, 32767, -32768, 16384, 32767])
  })
})

describe('voiceTime', () => {
  it('shows minutes and seconds', () => {
    expect(voiceTime(0)).toBe('0:00')
    expect(voiceTime(7.9)).toBe('0:07')
    expect(voiceTime(120)).toBe('2:00')
  })
})
