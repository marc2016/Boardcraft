import type { PlayerState, VideoPlayer } from './embeddedPlayer'

/** How long after a reload the player may fail again before it gives up, in milliseconds. */
const RELOAD_EVERY = 60_000

/**
 * Steers the browser's own player for a video file uploaded for the board,
 * with the interface of the players of YouTube and Vimeo, so that playing
 * for everybody works the same. An address of the store expires after an
 * hour; when the player fails after it once played, it asks the server
 * again and goes on where it was.
 */
export class NativePlayer implements VideoPlayer {
  state: PlayerState = {
    ready: false,
    time: 0,
    duration: null,
    playing: false,
    muted: false,
  }
  private readonly video: HTMLVideoElement
  private readonly source: string
  private readonly onChange: (state: PlayerState) => void
  private readonly onBroken: () => void
  private loaded = false
  private reloadedAt = Number.NEGATIVE_INFINITY
  private resumeAt: { time: number; playing: boolean } | null = null
  private readonly listeners: [string, () => void][]

  constructor(
    video: HTMLVideoElement,
    source: string,
    onChange: (state: PlayerState) => void,
    onBroken: () => void,
  ) {
    this.video = video
    this.source = source
    this.onChange = onChange
    this.onBroken = onBroken
    this.listeners = [
      ['loadedmetadata', () => this.loadedMetadata()],
      ['play', () => this.update({ playing: true })],
      ['playing', () => this.update({ playing: true })],
      ['pause', () => this.update({ playing: false })],
      ['ended', () => this.update({ playing: false })],
      ['timeupdate', () => this.update({ time: this.video.currentTime })],
      ['seeked', () => this.update({ time: this.video.currentTime })],
      ['volumechange', () => this.update({ muted: this.video.muted })],
      ['error', () => this.failed()],
    ]
    for (const [name, listener] of this.listeners) {
      video.addEventListener(name, listener)
    }
    if (video.readyState >= 1) {
      this.loadedMetadata()
    }
  }

  dispose() {
    for (const [name, listener] of this.listeners) {
      this.video.removeEventListener(name, listener)
    }
  }

  currentTime(): number {
    return this.video.currentTime
  }

  play() {
    // A browser that does not let it start with sound refuses; the person then turns the sound on.
    void this.video.play()?.catch(() => {})
  }

  pause() {
    this.video.pause()
  }

  seek(seconds: number) {
    const to = Math.max(0, seconds)
    this.video.currentTime = to
    this.update({ time: to })
  }

  setMuted(muted: boolean) {
    this.video.muted = muted
    this.update({ muted })
  }

  private loadedMetadata() {
    this.loaded = true
    const duration = Number.isFinite(this.video.duration)
      ? this.video.duration
      : null
    if (this.resumeAt !== null) {
      const { time, playing } = this.resumeAt
      this.resumeAt = null
      this.video.currentTime = time
      if (playing) {
        this.play()
      }
    }
    this.update({ ready: true, duration })
  }

  private failed() {
    const now = performance.now()
    if (!this.loaded || now - this.reloadedAt < RELOAD_EVERY) {
      this.onBroken()
      return
    }
    // The signed address of the store has expired: the server gives a new one.
    this.reloadedAt = now
    this.resumeAt = { time: this.state.time, playing: this.state.playing }
    this.video.src = this.source
    this.video.load()
  }

  private update(next: Partial<PlayerState>) {
    this.state = { ...this.state, ...next }
    this.onChange(this.state)
  }
}
