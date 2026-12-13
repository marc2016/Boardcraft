import { useT } from '@/i18n/LanguageContext'
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  mdiArrowLeft,
  mdiPause,
  mdiPlay,
  mdiSkipNext,
  mdiSkipPrevious,
} from '@mdi/js'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Slider } from '@/components/ui/slider'
import { fetchHistory, fetchHistorySteps, type HistoryRange } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'

import { BoardContext, useBoard, type OpenBoard } from './BoardContext'
import { Canvas } from './Canvas'
import { IconButton, Island, IslandDivider } from './Island'
import { BoardStore } from './store'
import { HistoryPages, touchedBy, type ShownState } from './timeMachine'

/** Playing speeds: steps per second. */
const SPEEDS = [
  { name: '1×', perSecond: 3 },
  { name: '4×', perSecond: 12 },
  { name: '16×', perSecond: 48 },
] as const

type Loading =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; range: HistoryRange }

/**
 * The time machine of a board: its history played on a read-only canvas, with a
 * slider over all steps. Owners and editors can make the live board what a
 * step shows again, as one change that undo takes back.
 */
export function TimeMachine({ onClose }: { onClose: () => void }) {
  const t = useT()
  const live = useBoard()
  const [past] = useState<OpenBoard>(() => {
    const store = new BoardStore()
    store.setRole('viewer')
    store.frozen = true
    store.setBoard(live.store.name, live.store.background)
    store.setView(live.store.view)
    return { boardId: live.boardId, store, sync: null }
  })
  const [loading, setLoading] = useState<Loading>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetchHistory(live.boardId, controller.signal)
      .then((range) => setLoading({ status: 'ready', range }))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setLoading({ status: 'failed', message: describeError(failure) })
        }
      })
    return () => controller.abort()
  }, [live.boardId])

  return (
    <BoardContext value={past}>
      <main
        aria-label={t.board.history.of(live.store.name)}
        className="relative h-svh w-full overflow-hidden"
      >
        <Canvas />
        <Island className="top-3 left-3 max-w-[calc(100vw-1.5rem)]">
          <IconButton
            icon={mdiArrowLeft}
            name={t.board.history.back}
            onClick={onClose}
          />
          <h1 className="truncate px-2 text-sm font-semibold">
            History of {live.store.name}
          </h1>
        </Island>
        {loading.status === 'loading' && (
          <p
            role="status"
            className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground"
          >
            {t.board.history.loading}
          </p>
        )}
        {loading.status === 'failed' && (
          <Alert
            variant="destructive"
            className="absolute top-16 left-1/2 w-auto max-w-md -translate-x-1/2"
          >
            {loading.message}
          </Alert>
        )}
        {loading.status === 'ready' &&
          (loading.range.first === null || loading.range.last === null ? (
            <p
              role="status"
              className="surface absolute bottom-3 left-1/2 -translate-x-1/2 px-4 py-2 text-sm"
            >
              {t.board.history.empty}
            </p>
          ) : (
            <Player
              range={loading.range}
              first={loading.range.first}
              last={loading.range.last}
              canRestore={live.store.canEdit}
              onRestore={(state) => {
                live.store.restoreTo(state.elements)
                onClose()
              }}
            />
          ))}
      </main>
    </BoardContext>
  )
}

function Player({
  range,
  first,
  last,
  canRestore,
  onRestore,
}: {
  range: HistoryRange
  first: number
  last: number
  canRestore: boolean
  onRestore: (state: ShownState) => void
}) {
  const t = useT()
  const { store, boardId } = useBoard()
  const [pages] = useState(
    () => new HistoryPages((from, to) => fetchHistorySteps(boardId, from, to)),
  )
  const [seq, setSeq] = useState(last)
  const [shown, setShown] = useState<ShownState | null>(null)
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(0)
  const [failure, setFailure] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const wanted = useRef(seq)

  const show = useCallback(
    (state: ShownState) => {
      store.reset(state.elements, new Set(), new Set())
      store.mark([...touchedBy(state.step)])
      setShown(state)
    },
    [store],
  )

  // Shows the step asked for; a page not loaded yet comes from the server first.
  useEffect(() => {
    wanted.current = seq
    void Promise.resolve(pages.stateIfLoaded(seq) ?? pages.stateAt(seq))
      .then((state) => {
        if (wanted.current === state.seq) {
          show(state)
          setFailure(null)
        }
      })
      .catch((error: unknown) => {
        setPlaying(false)
        setFailure(describeError(error))
      })
  }, [pages, seq, show])

  // Playing stops by itself at the last step.
  const running = playing && seq < last

  useEffect(() => {
    if (!running) {
      return
    }
    const timer = setTimeout(
      () => setSeq((current) => Math.min(last, current + 1)),
      1000 / SPEEDS[speed].perSecond,
    )
    return () => clearTimeout(timer)
  }, [running, seq, last, speed])

  const step = useCallback(
    (by: number) => {
      setPlaying(false)
      setSeq((current) => Math.max(first, Math.min(last, current + by)))
    },
    [first, last],
  )

  function togglePlaying() {
    if (running) {
      setPlaying(false)
      return
    }
    // At the end, playing starts again from the beginning.
    if (seq >= last) {
      setSeq(first)
    }
    setPlaying(true)
  }

  // Space plays and pauses, the arrows step, unless something else takes the keys.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.closest('[role="slider"], input, textarea, [role="dialog"]') !==
          null ||
          target.isContentEditable)
      ) {
        return
      }
      if (event.key === ' ') {
        event.preventDefault()
        document.getElementById('history-play')?.click()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        step(-1)
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        step(1)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [step])

  const current = shown?.step ?? null
  const who =
    current === null
      ? null
      : current.kind === 'gap'
        ? t.board.history.gap
        : typeof current.guest === 'string'
          ? `${current.guest} (${t.guests.tag})`
          : current.by === null
            ? t.board.history.guest
            : (range.people[current.by] ?? t.board.history.somebody)
  const when =
    current?.at ?? (seq === first ? range.firstAt : null) ?? range.lastAt
  const total = last - first
  const position = seq - first

  return (
    <>
      <Island
        role="group"
        aria-label={t.board.history.title}
        className="bottom-3 left-1/2 w-[min(44rem,calc(100vw-1.5rem))] -translate-x-1/2 flex-wrap gap-x-1 gap-y-1 px-2 py-1.5"
      >
        <IconButton
          icon={mdiSkipPrevious}
          name={t.board.history.stepBack}
          shortcut="ArrowLeft"
          disabled={seq <= first}
          onClick={() => step(-1)}
        />
        <IconButton
          id="history-play"
          icon={running ? mdiPause : mdiPlay}
          name={running ? t.board.history.pause : t.board.history.play}
          shortcut="Space"
          disabled={total === 0}
          onClick={togglePlaying}
        />
        <IconButton
          icon={mdiSkipNext}
          name={t.board.history.stepForward}
          shortcut="ArrowRight"
          disabled={seq >= last}
          onClick={() => step(1)}
        />
        <Slider
          aria-label={t.board.history.step}
          aria-valuetext={t.board.history.stepOf(position, total)}
          className="mx-2 min-w-40 flex-1"
          min={first}
          max={Math.max(last, first + 1)}
          step={1}
          disabled={total === 0}
          value={[seq]}
          onValueChange={([value]) => {
            setPlaying(false)
            setSeq(value ?? seq)
          }}
        />
        <div
          role="radiogroup"
          aria-label={t.board.history.speed}
          className="flex shrink-0 items-center rounded-md bg-foreground/5 p-0.5"
        >
          {SPEEDS.map((choice, index) => (
            <button
              key={choice.name}
              type="button"
              role="radio"
              aria-checked={speed === index}
              onClick={() => setSpeed(index)}
              className={cn(
                'h-7 rounded px-2 text-xs font-medium outline-none focus-ring',
                speed === index
                  ? 'bg-background shadow-sm'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {choice.name}
            </button>
          ))}
        </div>
        <div className="flex w-full min-w-0 items-center gap-2 px-1">
          <p
            aria-live="polite"
            data-testid="history-step"
            className="min-w-0 flex-1 truncate text-xs text-muted-foreground"
          >
            {position === 0
              ? t.board.history.start
              : t.board.history.stepOf(position, total)}
            {who !== null && ` · ${who}`}
            {when !== null && ` · ${formatDateTime(when)}`}
          </p>
          {canRestore && (
            <>
              <IslandDivider />
              <Button
                size="sm"
                variant="outline"
                disabled={shown === null || seq >= last}
                onClick={() => setConfirming(true)}
              >
                {t.board.history.restore}
              </Button>
            </>
          )}
        </div>
        {failure && (
          <p role="alert" className="w-full px-1 text-xs text-destructive">
            {failure}
          </p>
        )}
      </Island>
      {confirming && shown !== null && (
        <Dialog open onOpenChange={(open) => !open && setConfirming(false)}>
          <DialogContent className="max-w-md">
            <DialogTitle>{t.board.history.restoreTitle}</DialogTitle>
            <DialogDescription>
              {t.board.history.restoreExplained}
              It is one change: Undo brings the board as it is now back.
            </DialogDescription>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setConfirming(false)}>
                {t.common.cancel}
              </Button>
              <Button
                onClick={() => {
                  setConfirming(false)
                  onRestore(shown)
                }}
              >
                {t.trash.restore}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </>
  )
}
