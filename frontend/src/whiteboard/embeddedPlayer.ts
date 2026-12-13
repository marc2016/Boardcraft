import type { LinkProvider } from './model'

/**
 * Talks to the player of YouTube or Vimeo inside an iframe through the
 * messages both players understand, without loading any script of theirs
 * into the board. It reports where the video is and whether it plays, and
 * plays, pauses, jumps and mutes on request.
 */

export interface PlayerState {
  /** Whether the player answered and takes commands. */
  ready: boolean
  /** Where the video is, in seconds. */
  time: number
  /** How long it is, in seconds, once the player said. */
  duration: number | null
  playing: boolean
  muted: boolean
}

/** What the board needs of a player: an iframe of a provider, or the browser's own for a file. */
export interface VideoPlayer {
  state: PlayerState
  currentTime(): number
  play(): void
  pause(): void
  seek(seconds: number): void
  setMuted(muted: boolean): void
  dispose(): void
}

export const PLAYER_ORIGINS: Record<LinkProvider, string> = {
  youtube: 'https://www.youtube-nocookie.com',
  vimeo: 'https://player.vimeo.com',
}

const INITIAL: PlayerState = {
  ready: false,
  time: 0,
  duration: null,
  playing: false,
  muted: false,
}

/** How often YouTube is asked to start talking until it does. */
const HELLO_EVERY = 250

export class EmbeddedPlayer implements VideoPlayer {
  state: PlayerState = INITIAL
  private readonly origin: string
  private readonly onMessage: (event: MessageEvent) => void
  private hello: ReturnType<typeof setInterval> | undefined
  private readonly id = Math.random().toString(36).slice(2)
  /** The time at which `state.time` was reported, by this browser's clock, to count on while playing. */
  private heardAt = 0

  private readonly frame: HTMLIFrameElement
  private readonly provider: LinkProvider
  private readonly onChange: (state: PlayerState) => void
  private readonly now: () => number

  constructor(
    frame: HTMLIFrameElement,
    provider: LinkProvider,
    onChange: (state: PlayerState) => void,
    now: () => number = () => performance.now(),
  ) {
    this.frame = frame
    this.provider = provider
    this.onChange = onChange
    this.now = now
    this.origin = PLAYER_ORIGINS[provider]
    this.onMessage = (event) => this.received(event)
    window.addEventListener('message', this.onMessage)
    this.hello = setInterval(() => this.greet(), HELLO_EVERY)
    this.greet()
  }

  dispose() {
    clearInterval(this.hello)
    window.removeEventListener('message', this.onMessage)
  }

  /** Where the video is now, counting on from what the player said last while it plays. */
  currentTime(): number {
    if (!this.state.playing) {
      return this.state.time
    }
    return this.state.time + (this.now() - this.heardAt) / 1000
  }

  play() {
    if (this.provider === 'youtube') {
      this.youtube('playVideo')
    } else {
      this.vimeo('play')
    }
  }

  pause() {
    if (this.provider === 'youtube') {
      this.youtube('pauseVideo')
    } else {
      this.vimeo('pause')
    }
  }

  seek(seconds: number) {
    const to = Math.max(0, seconds)
    if (this.provider === 'youtube') {
      this.youtube('seekTo', [to, true])
    } else {
      this.vimeo('setCurrentTime', to)
    }
    this.update({ time: to })
  }

  setMuted(muted: boolean) {
    if (this.provider === 'youtube') {
      this.youtube(muted ? 'mute' : 'unMute')
    } else {
      this.vimeo('setVolume', muted ? 0 : 1)
    }
    this.update({ muted })
  }

  private greet() {
    if (this.provider === 'youtube') {
      this.post({ event: 'listening', id: this.id, channel: 'widget' })
    } else {
      this.post({ method: 'ping' })
    }
  }

  private youtube(func: string, args: unknown[] = []) {
    this.post({ event: 'command', func, args, id: this.id, channel: 'widget' })
  }

  private vimeo(method: string, value?: unknown) {
    this.post(value === undefined ? { method } : { method, value })
  }

  private post(message: object) {
    this.frame.contentWindow?.postMessage(JSON.stringify(message), this.origin)
  }

  private received(event: MessageEvent) {
    if (
      event.origin !== this.origin ||
      event.source !== this.frame.contentWindow
    ) {
      return
    }
    let data: unknown = event.data
    if (typeof data === 'string') {
      try {
        data = JSON.parse(data)
      } catch {
        return
      }
    }
    if (typeof data !== 'object' || data === null) {
      return
    }
    if (this.provider === 'youtube') {
      this.fromYoutube(data as Record<string, unknown>)
    } else {
      this.fromVimeo(data as Record<string, unknown>)
    }
  }

  private fromYoutube(data: Record<string, unknown>) {
    if (data.event === 'onReady' || data.event === 'initialDelivery') {
      clearInterval(this.hello)
    }
    const info = data.info
    if (typeof info !== 'object' || info === null) {
      if (data.event === 'onReady') {
        this.update({ ready: true })
      }
      return
    }
    clearInterval(this.hello)
    const fields = info as Record<string, unknown>
    const next: Partial<PlayerState> = { ready: true }
    if (typeof fields.currentTime === 'number') {
      next.time = fields.currentTime
      this.heardAt = this.now()
    }
    if (typeof fields.duration === 'number' && fields.duration > 0) {
      next.duration = fields.duration
    }
    if (typeof fields.playerState === 'number') {
      // 1 is playing, 3 is loading on the way to playing.
      next.playing = fields.playerState === 1 || fields.playerState === 3
    }
    if (typeof fields.muted === 'boolean') {
      next.muted = fields.muted
    }
    this.update(next)
  }

  private fromVimeo(data: Record<string, unknown>) {
    if (data.event === 'ready') {
      clearInterval(this.hello)
      for (const name of ['play', 'pause', 'ended', 'timeupdate']) {
        this.vimeo('addEventListener', name)
      }
      this.vimeo('getDuration')
      this.update({ ready: true })
      return
    }
    if (data.method === 'getDuration' && typeof data.value === 'number') {
      this.update({ duration: data.value })
      return
    }
    const payload = (data.data ?? {}) as Record<string, unknown>
    switch (data.event) {
      case 'play':
        this.update({ playing: true })
        break
      case 'pause':
      case 'ended':
        this.update({ playing: false })
        break
      case 'timeupdate':
        if (typeof payload.seconds === 'number') {
          this.heardAt = this.now()
          this.update({
            time: payload.seconds,
            duration:
              typeof payload.duration === 'number'
                ? payload.duration
                : this.state.duration,
          })
        }
        break
    }
  }

  private update(next: Partial<PlayerState>) {
    this.state = { ...this.state, ...next }
    this.onChange(this.state)
  }
}
