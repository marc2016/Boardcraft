import { afterEach, describe, expect, it, vi } from 'vitest'

import { EmbeddedPlayer, type PlayerState } from './embeddedPlayer'

function frame(): HTMLIFrameElement {
  const element = document.createElement('iframe')
  document.body.append(element)
  return element
}

function from(element: HTMLIFrameElement, origin: string, data: unknown) {
  window.dispatchEvent(
    new MessageEvent('message', {
      data: JSON.stringify(data),
      origin,
      source: element.contentWindow,
    }),
  )
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('the embedded player', () => {
  it('talks to YouTube through its messages', () => {
    const element = frame()
    const posted = vi.spyOn(element.contentWindow!, 'postMessage')
    const states: PlayerState[] = []
    let now = 1_000
    const player = new EmbeddedPlayer(
      element,
      'youtube',
      (state) => states.push(state),
      () => now,
    )

    expect(JSON.parse(posted.mock.calls[0][0] as string)).toMatchObject({
      event: 'listening',
    })
    expect(posted.mock.calls[0][1]).toBe('https://www.youtube-nocookie.com')

    from(element, 'https://www.youtube-nocookie.com', {
      event: 'infoDelivery',
      info: { currentTime: 12, duration: 200, playerState: 1, muted: false },
    })
    expect(player.state).toMatchObject({
      ready: true,
      time: 12,
      duration: 200,
      playing: true,
    })
    now += 1_500
    expect(player.currentTime()).toBeCloseTo(13.5)

    player.seek(30)
    expect(JSON.parse(posted.mock.calls.at(-1)![0] as string)).toMatchObject({
      event: 'command',
      func: 'seekTo',
      args: [30, true],
    })
    player.setMuted(true)
    expect(player.state.muted).toBe(true)
    player.dispose()
  })

  it('ignores messages from anywhere else', () => {
    const element = frame()
    const player = new EmbeddedPlayer(element, 'youtube', () => undefined)

    from(element, 'https://evil.example', {
      event: 'infoDelivery',
      info: { currentTime: 99, playerState: 1 },
    })
    window.dispatchEvent(
      new MessageEvent('message', {
        data: JSON.stringify({
          event: 'infoDelivery',
          info: { currentTime: 99 },
        }),
        origin: 'https://www.youtube-nocookie.com',
        source: window,
      }),
    )

    expect(player.state.ready).toBe(false)
    expect(player.state.time).toBe(0)
    player.dispose()
  })

  it('talks to Vimeo through its messages', () => {
    const element = frame()
    const posted = vi.spyOn(element.contentWindow!, 'postMessage')
    const player = new EmbeddedPlayer(element, 'vimeo', () => undefined)

    from(element, 'https://player.vimeo.com', { event: 'ready' })
    expect(player.state.ready).toBe(true)
    const sent = posted.mock.calls.map((call) => JSON.parse(call[0] as string))
    expect(sent).toContainEqual({
      method: 'addEventListener',
      value: 'timeupdate',
    })

    from(element, 'https://player.vimeo.com', { event: 'play' })
    from(element, 'https://player.vimeo.com', {
      event: 'timeupdate',
      data: { seconds: 5, duration: 60 },
    })
    expect(player.state).toMatchObject({ playing: true, time: 5, duration: 60 })

    player.pause()
    expect(JSON.parse(posted.mock.calls.at(-1)![0] as string)).toEqual({
      method: 'pause',
    })
    from(element, 'https://player.vimeo.com', { event: 'pause' })
    expect(player.state.playing).toBe(false)
    player.dispose()
  })
})
