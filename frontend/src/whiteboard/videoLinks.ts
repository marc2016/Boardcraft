import type { VideoData, VideoProvider } from './model'

/**
 * Recognises links to videos of YouTube and Vimeo, as the server does. The
 * browser uses it only to decide whether pasted text is a video link; the
 * server's answer is what goes on the board.
 */

export interface VideoLink {
  provider: VideoProvider
  video: string
  hash: string | null
  start: number
}

const YOUTUBE_ID = /^[A-Za-z0-9_-]{11}$/
const VIMEO_ID = /^[0-9]{1,12}$/
const VIMEO_HASH = /^[0-9a-f]{6,20}$/
const TIME = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/
const YOUTUBE_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
])
const VIMEO_HOSTS = new Set(['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'])
/** The latest start time in a video, in seconds, as the server allows. */
export const MAX_START = 86_400

/** The video a link points to, or null if it points to no single video of YouTube or Vimeo. */
export function parseVideoLink(text: string): VideoLink | null {
  const trimmed = text.trim()
  if (trimmed.length > 2_000 || /\s/.test(trimmed)) {
    return null
  }
  let url: URL
  try {
    url = new URL(trimmed)
  } catch {
    return null
  }
  if (
    (url.protocol !== 'https:' && url.protocol !== 'http:') ||
    url.port !== '' ||
    url.username !== '' ||
    url.password !== ''
  ) {
    return null
  }
  const host = url.hostname.toLowerCase()
  const parts = url.pathname.split('/').filter((part) => part !== '')
  if (host === 'youtu.be') {
    return youtube(parts[0], url)
  }
  if (YOUTUBE_HOSTS.has(host)) {
    if (url.pathname === '/watch') {
      return youtube(url.searchParams.get('v') ?? undefined, url)
    }
    if (['shorts', 'embed', 'live', 'v'].includes(parts[0] ?? '')) {
      return youtube(parts[1], url)
    }
    return null
  }
  if (VIMEO_HOSTS.has(host)) {
    let id: string | undefined
    let hash: string | null
    if (host === 'player.vimeo.com') {
      if (parts[0] !== 'video' || parts.length > 2) {
        return null
      }
      id = parts[1]
      hash = url.searchParams.get('h')
    } else {
      if (parts.length > 2) {
        return null
      }
      id = parts[0]
      hash = parts[1] ?? url.searchParams.get('h')
    }
    if (
      id === undefined ||
      !VIMEO_ID.test(id) ||
      (hash !== null && !VIMEO_HASH.test(hash))
    ) {
      return null
    }
    const fragment = url.hash.startsWith('#t=') ? url.hash.slice(3) : null
    return { provider: 'vimeo', video: id, hash, start: seconds(fragment) }
  }
  return null
}

function youtube(id: string | undefined, url: URL): VideoLink | null {
  if (id === undefined || !YOUTUBE_ID.test(id)) {
    return null
  }
  const start = url.searchParams.get('t') ?? url.searchParams.get('start')
  return { provider: 'youtube', video: id, hash: null, start: seconds(start) }
}

/** Seconds from `90`, `90s`, `1m30s` or `1h2m3s`; 0 for anything else. */
export function seconds(text: string | null): number {
  if (text === null || text === '' || text.length > 12) {
    return 0
  }
  const match = TIME.exec(text)
  if (match === null) {
    return 0
  }
  const [, h, m, s] = match
  const total = Number(h ?? 0) * 3600 + Number(m ?? 0) * 60 + Number(s ?? 0)
  return Math.min(total, MAX_START)
}

/** The address of the provider's privacy-enhanced player for a video. */
export function playerUrl(
  video: Pick<VideoData, 'provider' | 'video' | 'hash'>,
  options: {
    start: number
    controls: boolean
    origin: string
    autoplay?: boolean
  },
): string {
  const start = Math.max(0, Math.floor(options.start))
  const autoplay = options.autoplay === false ? '0' : '1'
  if (video.provider === 'youtube') {
    const params = new URLSearchParams({
      autoplay,
      rel: '0',
      playsinline: '1',
      enablejsapi: '1',
      origin: options.origin,
      controls: options.controls ? '1' : '0',
    })
    if (start > 0) {
      params.set('start', String(start))
    }
    return `https://www.youtube-nocookie.com/embed/${video.video}?${params.toString()}`
  }
  const params = new URLSearchParams({ autoplay, dnt: '1' })
  if (video.hash !== null) {
    params.set('h', video.hash)
  }
  if (!options.controls) {
    params.set('controls', '0')
  }
  return `https://player.vimeo.com/video/${video.video}?${params.toString()}${start > 0 ? `#t=${start}s` : ''}`
}

/** The public page of a video, for a link to open it at the provider. */
export function videoPage(
  video: Pick<VideoData, 'provider' | 'video' | 'hash'>,
) {
  return video.provider === 'youtube'
    ? `https://www.youtube.com/watch?v=${video.video}`
    : `https://vimeo.com/${video.video}${video.hash !== null ? `/${video.hash}` : ''}`
}
