/**
 * Where a video played for everybody is, as the server sends it: the position
 * it had at a moment of the server's clock, and whether it plays on from there.
 */
export interface Playback {
  state: 'playing' | 'paused'
  positionMs: number
  /** The server's time at which it was at `positionMs`. */
  since: number
}

/** Where it is at this moment of the server's clock, in seconds. */
export function positionAt(playback: Playback, serverNow: number): number {
  const played =
    playback.state === 'playing' ? Math.max(0, serverNow - playback.since) : 0
  return (playback.positionMs + played) / 1000
}

/** `m:ss`, from an hour `h:mm:ss`. */
export function clockTime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`
}
