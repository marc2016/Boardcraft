import { describe, expect, it } from 'vitest'

import { parseVideoLink, playerUrl, seconds, videoPage } from './videoLinks'

const ID = 'dQw4w9WgXcQ'

describe('video links', () => {
  it('recognises YouTube links in every common form', () => {
    const plain = { provider: 'youtube', video: ID, hash: null, start: 0 }
    for (const link of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://youtube.com/watch?feature=share&v=${ID}`,
      `http://m.youtube.com/watch?v=${ID}`,
      `https://youtu.be/${ID}`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube.com/embed/${ID}`,
      `https://www.youtube-nocookie.com/embed/${ID}`,
      `https://www.youtube.com/live/${ID}?si=abc`,
      `  https://youtu.be/${ID}\n`,
    ]) {
      expect(parseVideoLink(link)).toEqual(plain)
    }
  })

  it('keeps start times', () => {
    expect(parseVideoLink(`https://youtu.be/${ID}?t=90`)?.start).toBe(90)
    expect(
      parseVideoLink(`https://www.youtube.com/watch?v=${ID}&t=1m30s`)?.start,
    ).toBe(90)
    expect(parseVideoLink('https://vimeo.com/76979871#t=1h2m3s')?.start).toBe(
      3723,
    )
    expect(seconds('999999')).toBe(86_400)
  })

  it('recognises Vimeo links with and without their hash', () => {
    expect(parseVideoLink('https://vimeo.com/76979871')).toEqual({
      provider: 'vimeo',
      video: '76979871',
      hash: null,
      start: 0,
    })
    expect(parseVideoLink('https://vimeo.com/76979871/8272103f6e')?.hash).toBe(
      '8272103f6e',
    )
    expect(
      parseVideoLink('https://player.vimeo.com/video/76979871?h=8272103f6e')
        ?.hash,
    ).toBe('8272103f6e')
  })

  it('takes nothing else for a video', () => {
    for (const link of [
      `https://example.com/watch?v=${ID}`,
      'https://www.youtube.com/playlist?list=PL1',
      'https://www.youtube.com/watch?v=short',
      'https://vimeo.com/channels/staffpicks',
      'https://vimeo.com/76979871/not-a-hash',
      `ftp://youtu.be/${ID}`,
      `https://youtu.be:8443/${ID}`,
      `https://user@youtu.be/${ID}`,
      'javascript:alert(1)',
      `Look at https://youtu.be/${ID}`,
      '',
    ]) {
      expect(parseVideoLink(link)).toBeNull()
    }
  })

  it('builds the privacy-enhanced player addresses from the checked parts', () => {
    const youtube = new URL(
      playerUrl(
        { provider: 'youtube', video: ID, hash: null },
        { start: 43.6, controls: false, origin: 'https://board.example' },
      ),
    )
    expect(youtube.origin).toBe('https://www.youtube-nocookie.com')
    expect(youtube.pathname).toBe(`/embed/${ID}`)
    expect(youtube.searchParams.get('start')).toBe('43')
    expect(youtube.searchParams.get('controls')).toBe('0')
    expect(youtube.searchParams.get('origin')).toBe('https://board.example')

    const vimeo = new URL(
      playerUrl(
        { provider: 'vimeo', video: '76979871', hash: '8272103f6e' },
        { start: 0, controls: true, origin: 'https://board.example' },
      ),
    )
    expect(vimeo.origin).toBe('https://player.vimeo.com')
    expect(vimeo.searchParams.get('dnt')).toBe('1')
    expect(vimeo.searchParams.get('h')).toBe('8272103f6e')
    expect(vimeo.hash).toBe('')

    expect(videoPage({ provider: 'vimeo', video: '1', hash: 'abcdef' })).toBe(
      'https://vimeo.com/1/abcdef',
    )
  })
})
