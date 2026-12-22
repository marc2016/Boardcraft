import { useT } from '@/i18n/LanguageContext'
import { currentMessages } from '@/i18n'
import {
  mdiClose,
  mdiPause,
  mdiPlay,
  mdiVolumeHigh,
  mdiVolumeOff,
} from '@mdi/js'
import { useEffect, useRef, useState, type ReactNode } from 'react'

import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { isCovered } from './covered'
import {
  EmbeddedPlayer,
  type PlayerState,
  type VideoPlayer,
} from './embeddedPlayer'
import {
  VIDEO_FRAME,
  videoFileUrl,
  videoSourceName,
  type VideoElement,
} from './model'
import { NativePlayer } from './nativePlayer'
import { clockTime, positionAt, type Playback } from './playback'
import { playerUrl } from './videoLinks'

/** Below this size on the screen, in pixels, a video is not played: its picture shows instead. */
const SMALLEST_PLAYER = { w: 160, h: 90 }
/** How far apart a follower's player may drift from where the video is for everybody, in seconds. */
const DRIFT = 1.5
/** How long a player may take to start before it is taken for blocked by the browser, in milliseconds. */
const START_WITHIN = 2_500
/** The height of the row of controls of a video played for everybody, in pixels. */
const CONTROLS_HEIGHT = 36

/**
 * The players of the videos on the board, above it: a play button over each
 * video's picture, and while it plays the provider's player in its place,
 * moving and zooming with it. Nothing is loaded from the provider before
 * somebody presses play.
 */
export function VideoPlayers() {
  const { store } = useBoard()
  if (!store.videosEnabled) {
    return null
  }
  const videos = store
    .all()
    .filter((element): element is VideoElement => element.type === 'video')
  if (videos.length === 0) {
    return null
  }
  return (
    <div
      data-slot="video-players"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {videos.map((video) => (
        <VideoSlot key={video.id} video={video} />
      ))}
    </div>
  )
}

function videoName(video: VideoElement): string {
  const title = video.data.title.trim()
  const provider = videoSourceName(video.data.provider)
  return currentMessages().board.video.name(title, provider)
}

function VideoSlot({ video }: { video: VideoElement }) {
  const t = useT()
  const { store, sync } = useBoard()
  const { zoom } = store.view
  const { x, y, w, h, together } = video.data
  const at = store.toScreen({ x, y })
  const width = w * zoom
  const height = h * zoom
  const frame = Math.min(VIDEO_FRAME, h / 3) * zoom
  const big = width >= SMALLEST_PLAYER.w && height >= SMALLEST_PLAYER.h
  const playback = store.playbackOf(video.id)
  const alone = store.playingAlone.has(video.id)
  const playing = big && (together ? playback !== null : alone)

  // A video zoomed out too far stops; it shows its picture until it is played again.
  useEffect(() => {
    if (!big && alone) {
      store.setPlayingAlone(video.id, false)
    }
  }, [big, alone, store, video.id])
  // A video that becomes one for everybody, or stops being one, is no longer played alone.
  useEffect(() => {
    if (together && alone) {
      store.setPlayingAlone(video.id, false)
    }
  }, [together, alone, store, video.id])

  if (!big) {
    return null
  }
  const outside =
    at.x > window.innerWidth ||
    at.y > window.innerHeight ||
    at.x + width < 0 ||
    at.y + height < 0
  if (!playing) {
    // Viewers wait for an editor to start a video played for everybody.
    if (
      outside ||
      (together && !store.canEdit) ||
      isCovered(store.all(), store.scene, video.id, video.data)
    ) {
      return null
    }
    const radius =
      Math.max(8, Math.min(32, w * 0.12, (h - frame / zoom) * 0.22)) * zoom
    const name = videoName(video)
    return (
      <button
        type="button"
        data-play-of={video.id}
        aria-label={
          together ? t.board.video.playTogether(name) : t.board.video.play(name)
        }
        title={together ? t.board.bar.playTogether : t.board.history.play}
        className="pointer-events-auto absolute rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        style={{
          left: at.x + width / 2 - radius,
          top: at.y + frame + (height - frame) / 2 - radius,
          width: radius * 2,
          height: radius * 2,
        }}
        onPointerDown={(event) => event.stopPropagation()}
        onPointerUp={(event) => event.stopPropagation()}
        onDoubleClick={(event) => event.stopPropagation()}
        onClick={() => {
          if (together) {
            sync?.video({
              element: video.id,
              action: 'play',
              at: video.data.start * 1000,
            })
          } else {
            store.setPlayingAlone(video.id, true)
          }
        }}
      />
    )
  }
  return (
    <Player
      video={video}
      box={{ x: at.x, y: at.y + frame, w: width, h: height - frame }}
      frame={{ x: at.x, y: at.y, w: width, h: frame }}
      playback={together ? playback : null}
    />
  )
}

interface ScreenBox {
  x: number
  y: number
  w: number
  h: number
}

function Player({
  video,
  box,
  frame,
  playback,
}: {
  video: VideoElement
  box: ScreenBox
  frame: ScreenBox
  /** Where it is for everybody; null for a video played alone. */
  playback: Playback | null
}) {
  const t = useT()
  const { store, sync } = useBoard()
  const iframe = useRef<HTMLIFrameElement>(null)
  const native = useRef<HTMLVideoElement>(null)
  const player = useRef<VideoPlayer | null>(null)
  const [state, setState] = useState<PlayerState | null>(null)
  const [blocked, setBlocked] = useState(false)
  const [broken, setBroken] = useState(false)
  const [time, setTime] = useState(0)
  const together = playback !== null
  const name = videoName(video)
  const { provider } = video.data
  const file = provider === 'file'
  // The address and where it starts are chosen once: a new one would load the player again.
  const [start] = useState(() =>
    together ? positionAt(playback, store.clock.now()) : video.data.start,
  )
  const [src] = useState(() =>
    provider === 'file'
      ? videoFileUrl(video.data.video)
      : playerUrl(
          { provider, video: video.data.video, hash: video.data.hash },
          {
            start,
            controls: !together,
            origin: window.location.origin,
            autoplay: !together || playback.state === 'playing',
          },
        ),
  )

  useEffect(() => {
    if (provider === 'file') {
      const element = native.current
      if (element === null) {
        return
      }
      const own = new NativePlayer(element, src, setState, () =>
        setBroken(true),
      )
      player.current = own
      return () => {
        own.dispose()
        player.current = null
      }
    }
    const frameElement = iframe.current
    if (frameElement === null) {
      return
    }
    const embedded = new EmbeddedPlayer(frameElement, provider, setState)
    player.current = embedded
    return () => {
      embedded.dispose()
      player.current = null
    }
  }, [provider, src])

  // A file played alone starts where it starts, once the browser knows it.
  const ready = state?.ready === true
  useEffect(() => {
    if (!file || together || !ready) {
      return
    }
    if (start > 0) {
      player.current?.seek(start)
    }
    player.current?.play()
    // Once, when it is ready: where it starts is chosen once and never changes.
  }, [file, together, ready, start])

  // A follower's player is kept where the video is for everybody.
  useEffect(() => {
    if (playback === null || !ready) {
      return
    }
    let startedAt: number | null = null
    const follow = () => {
      const embedded = player.current
      if (embedded === null) {
        return
      }
      const expected = positionAt(playback, store.clock.now())
      if (playback.state === 'playing') {
        if (!embedded.state.playing) {
          embedded.play()
          startedAt ??= performance.now()
          // The browser does not let it start with sound: it starts without, and the person turns it on.
          if (performance.now() - startedAt > START_WITHIN) {
            embedded.setMuted(true)
            embedded.play()
            setBlocked(true)
            startedAt = performance.now()
          }
        } else {
          startedAt = null
        }
        if (Math.abs(embedded.currentTime() - expected) > DRIFT) {
          embedded.seek(expected)
        }
      } else {
        if (embedded.state.playing) {
          embedded.pause()
        }
        if (Math.abs(embedded.currentTime() - expected) > 0.5) {
          embedded.seek(expected)
        }
      }
      setTime(embedded.currentTime())
    }
    follow()
    const every = setInterval(follow, 1_000)
    return () => clearInterval(every)
  }, [playback, ready, store])

  const close = () => store.setPlayingAlone(video.id, false)

  return (
    <>
      {file ? (
        <video
          ref={native}
          src={src}
          title={name}
          aria-label={name}
          data-player-of={video.id}
          controls={!together}
          playsInline
          preload="metadata"
          className="absolute bg-black object-contain"
          style={{
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
            pointerEvents: store.busy || together ? 'none' : 'auto',
          }}
        />
      ) : (
        <iframe
          ref={iframe}
          src={src}
          title={name}
          data-player-of={video.id}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
          className="absolute border-0 bg-black"
          style={{
            left: box.x,
            top: box.y,
            width: box.w,
            height: box.h,
            // Board gestures pass over the player; a player for everybody is steered by its controls.
            pointerEvents: store.busy || together ? 'none' : 'auto',
          }}
        />
      )}
      {broken && (
        <div
          role="status"
          data-broken-of={video.id}
          className="absolute flex items-center justify-center bg-black/80 p-3 text-center text-sm text-white"
          style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
        >
          {t.board.video.cannotPlayHere}
        </div>
      )}
      {!together && (
        <div
          className="absolute flex items-center justify-end pr-1"
          style={{
            left: frame.x,
            top: frame.y,
            width: frame.w,
            height: frame.h,
          }}
        >
          <Control
            name={t.board.video.close(name)}
            onClick={close}
            small={frame.h < 26}
          >
            <Icon path={mdiClose} className="size-4" />
          </Control>
        </div>
      )}
      {together && (
        <TogetherControls
          video={video}
          box={box}
          playback={playback}
          time={time}
          state={state}
          blocked={blocked}
          onSound={() => {
            player.current?.setMuted(false)
            setBlocked(false)
          }}
          onMute={(muted) => player.current?.setMuted(muted)}
          onCommand={(action, at) =>
            sync?.video({
              element: video.id,
              action,
              at: (at ?? player.current?.currentTime() ?? time) * 1000,
            })
          }
        />
      )}
    </>
  )
}

function TogetherControls({
  video,
  box,
  playback,
  time,
  state,
  blocked,
  onSound,
  onMute,
  onCommand,
}: {
  video: VideoElement
  box: ScreenBox
  playback: Playback
  time: number
  state: PlayerState | null
  blocked: boolean
  onSound: () => void
  onMute: (muted: boolean) => void
  /** Sends a command; without `at`, at where this player is. */
  onCommand: (action: 'play' | 'pause' | 'seek', at?: number) => void
}) {
  const t = useT()
  const { store } = useBoard()
  const [dragged, setDragged] = useState<number | null>(null)
  const name = videoName(video)
  const shown = dragged ?? time
  const duration = state?.duration ?? null
  const muted = state?.muted === true
  const commit = () => {
    if (dragged !== null) {
      onCommand('seek', dragged)
      setDragged(null)
    }
  }
  return (
    <div
      role="group"
      aria-label={t.board.video.together(name)}
      data-controls-of={video.id}
      data-state={playback.state}
      className="absolute flex items-center gap-1.5 bg-gradient-to-t from-black/70 to-transparent px-2"
      style={{
        left: box.x,
        top: box.y + box.h - CONTROLS_HEIGHT,
        width: box.w,
        height: CONTROLS_HEIGHT,
      }}
    >
      {store.canEdit && (
        <Control
          name={
            playback.state === 'playing'
              ? t.board.video.pauseTogether(name)
              : t.board.video.playTogether(name)
          }
          onClick={() =>
            onCommand(playback.state === 'playing' ? 'pause' : 'play')
          }
        >
          <Icon
            path={playback.state === 'playing' ? mdiPause : mdiPlay}
            className="size-4"
          />
        </Control>
      )}
      <span
        className="shrink-0 text-xs font-medium text-white tabular-nums"
        aria-hidden="true"
      >
        {clockTime(shown)}
        {duration !== null && ` / ${clockTime(duration)}`}
      </span>
      {store.canEdit && duration !== null ? (
        <input
          type="range"
          aria-label={t.board.video.position(name)}
          min={0}
          max={Math.floor(duration)}
          step={1}
          value={Math.min(Math.floor(shown), Math.floor(duration))}
          className="pointer-events-auto min-w-0 flex-1 accent-white"
          onPointerDown={(event) => event.stopPropagation()}
          onChange={(event) => setDragged(Number(event.currentTarget.value))}
          onPointerUp={(event) => {
            event.stopPropagation()
            commit()
          }}
          onKeyUp={commit}
          onBlur={commit}
        />
      ) : (
        <span className="flex-1" />
      )}
      {blocked && muted ? (
        <Control name={t.board.video.soundOn} onClick={onSound} wide>
          <Icon path={mdiVolumeHigh} className="size-4" />
          <span>{t.board.video.soundOn}</span>
        </Control>
      ) : (
        <Control
          name={muted ? t.board.video.unmute(name) : t.board.video.mute(name)}
          pressed={muted}
          onClick={() => onMute(!muted)}
        >
          <Icon
            path={muted ? mdiVolumeOff : mdiVolumeHigh}
            className="size-4"
          />
        </Control>
      )}
    </div>
  )
}

function Control({
  name,
  pressed,
  onClick,
  small = false,
  wide = false,
  children,
}: {
  name: string
  pressed?: boolean
  onClick: () => void
  small?: boolean
  wide?: boolean
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={name}
      aria-pressed={pressed}
      title={name}
      className={cn(
        'pointer-events-auto flex shrink-0 items-center justify-center gap-1 rounded-full border border-black/10 bg-white/90 text-xs leading-none font-semibold text-gray-900 shadow-sm outline-none select-none hover:bg-white focus-visible:ring-[3px] focus-visible:ring-ring/50',
        small ? 'size-5' : 'h-6 min-w-6',
        wide && 'px-2',
      )}
      onPointerDown={(event) => event.stopPropagation()}
      onPointerUp={(event) => event.stopPropagation()}
      onDoubleClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => event.preventDefault()}
      onClick={onClick}
    >
      {children}
    </button>
  )
}
