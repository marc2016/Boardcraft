import { currentMessages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { mdiClose } from '@mdi/js'
import { useNavigate } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { BoardSettingsDialog } from '@/boards/BoardSettingsDialog'
import { NameDialog } from '@/boards/NameDialog'
import {
  boardFileAddress,
  ApiError,
  changeBoardBackground,
  fetchAssistant,
  fetchBoard,
  fetchGuestBoard,
  renameBoard,
  type BoardDetails,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { updates } from '@/lib/updates'
import { useCoarsePointer, useMediaQuery } from '@/lib/useMediaQuery'
import { useVisualViewport } from '@/lib/useVisualViewport'
import { cn } from '@/lib/utils'
import { endSound } from '@/timer/endSound'

import { FREE_ROOM, panIntoView, showEverything } from './actions'
import { BoardContext, useBoard, type OpenBoard } from './BoardContext'
import { BoardIsland, type BoardCommand } from './BoardIsland'
import { BreakoutBar } from './BreakoutBar'
import { BreakoutDialog } from './BreakoutDialog'
import { BoardAnnouncer, BoardContent } from './BoardWords'
import { Canvas } from './Canvas'
import { FollowFrame } from './FollowFrame'
import { LiveReactions } from './LiveReactions'
import { HighlightGlows, HighlightNotice } from './Highlights'
import { BringNotice } from './BringNotice'
import { HistoryIsland } from './HistoryIsland'
import {
  copiedSelection,
  cutSelection,
  pasteElements,
  readCopiedFrom,
  writeCopied,
} from './clipboard'
import { imageFiles, placeImages, viewCenter } from './images'
import { IconButton, Island } from './Island'
import { useBoardKeys } from './keys'
import { AssistantPanel } from './AssistantPanel'
import { ChatPanel } from './ChatPanel'
import { CommentsPanel } from './CommentsPanel'
import { PdfDialog } from './PdfDialog'
import { printBoard } from './pdf'
import { TimeMachine } from './TimeMachine'
import { TimerDialog } from './TimerDialog'
import { TimerIsland } from './TimerIsland'
import { setGuestImages, type Background } from './model'
import { PeopleIsland } from './PeopleIsland'
import { exportBoard } from './picture'
import { SelectionBar } from './SelectionBar'
import { SelectionMenu } from './SelectionMenu'
import { BoardStore } from './store'
import { BoardSync, boardSocketUrl, guestSocketUrl } from './sync'
import { Toolbar } from './Toolbar'
import {
  CRAMPED_VIEWPORT,
  readEdge,
  readSpot,
  storeEdge,
  storeSpot,
  type Edge,
} from './toolbarEdge'
import { LinkDialog } from './LinkDialog'
import { changeLink, pastedWebAddress, placeLink } from './links'
import { useBoardPreview } from './usePreview'
import { VideoDialog } from './VideoDialog'
import {
  pastedVideoLink,
  placeVideo,
  placeVideoFile,
  VideoFileError,
  videoFiles,
} from './videos'

/** Whether something takes typed text, where pasting belongs to it. */
/** Where pasted elements go: where the pointer was last, if that is in view, else the middle of the window. */
function pasteTarget(store: BoardStore) {
  const pointer = store.lastPointer
  if (pointer !== null) {
    const corner = store.toBoard({ x: 0, y: 0 })
    const far = store.toBoard({ x: window.innerWidth, y: window.innerHeight })
    if (
      pointer.x >= corner.x &&
      pointer.x <= far.x &&
      pointer.y >= corner.y &&
      pointer.y <= far.y
    ) {
      return pointer
    }
  }
  return viewCenter(store)
}

function typing(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement)
  )
}

/** Below this width the toolbar at the bottom, with its flyout, and the island in the bottom corner would meet. */
const ROOM_AT_THE_BOTTOM = '(min-width: 1652px)'

/** Asks the server why a connection could not be opened: a browser does not say. */
async function probe(boardId: string): Promise<'ok' | 'gone' | 'signed-out'> {
  try {
    await fetchBoard(boardId)
    return 'ok'
  } catch (failure) {
    if (failure instanceof ApiError && failure.status === 404) {
      return 'gone'
    }
    return failure instanceof ApiError && failure.status === 401
      ? 'signed-out'
      : 'ok'
  }
}

/** Asks the server why a guest's connection could not be opened. */
async function probeGuest(token: string): Promise<'ok' | 'gone'> {
  try {
    await fetchGuestBoard(token)
    return 'ok'
  } catch (failure) {
    // A link that ended or a guest who was removed: either way, the board is gone for them.
    return failure instanceof ApiError &&
      (failure.status === 404 || failure.status === 401)
      ? 'gone'
      : 'ok'
  }
}

/** What the board screen needs of a board: what members get, or what a guest gets. */
export type ScreenBoard = Pick<
  BoardDetails,
  | 'id'
  | 'name'
  | 'role'
  | 'background'
  | 'noteSize'
  | 'history'
  | 'historyAvailable'
> &
  Partial<Pick<BoardDetails, 'previewVersion'>>

/**
 * The screen of one board: the canvas across the whole window and the islands
 * above it. It opens the live connection and closes it when the screen is left.
 */
export function BoardScreen({
  board,
  onGone,
  guest,
}: {
  board: ScreenBoard
  /** The board is not there for this person any more, or has no room for another guest. */
  onGone: (reason?: 'full') => void
  /** For a guest (#13): the guest link, and whether videos can be played. */
  guest?: { token: string; videos: boolean }
}) {
  const [open] = useState<OpenBoard>(() => {
    const store = new BoardStore()
    store.setRole(board.role)
    store.setBoard(board.name, board.background)
    if (board.noteSize !== undefined) {
      store.setInstanceNoteSize(board.noteSize)
    }
    return {
      boardId: board.id,
      store,
      guestToken: guest?.token,
      sync: new BoardSync(store, {
        url: guest ? guestSocketUrl(guest.token) : boardSocketUrl(board.id),
        probe: guest ? () => probeGuest(guest.token) : () => probe(board.id),
        chatBoard: board.id,
      }),
    }
  })

  // A guest's browser loads the board's images through the guest link.
  const guestToken = guest?.token ?? null
  useEffect(() => {
    if (guestToken === null) {
      return
    }
    setGuestImages(guestToken)
    return () => setGuestImages(null)
  }, [guestToken])

  useEffect(() => {
    open.sync?.start()
    return () => open.sync?.stop()
  }, [open])

  // A new build is loaded only once the person's changes have reached the server.
  useEffect(() => {
    const { store, sync } = open
    if (!sync) {
      return
    }
    return updates.registerGuard({
      settled: () => sync.settled,
      offline: () => store.status === 'reconnecting',
      subscribe: (onChange) => {
        const fromSync = sync.onSettledChange(onChange)
        const fromStore = store.subscribe(onChange)
        return () => {
          fromSync()
          fromStore()
        }
      },
    })
  }, [open])

  const [timeMachine, setTimeMachine] = useState(false)
  const [history, setHistory] = useState(
    board.history !== false && board.historyAvailable !== false,
  )

  return (
    <BoardContext value={open}>
      {timeMachine ? (
        <TimeMachine onClose={() => setTimeMachine(false)} />
      ) : (
        <Screen
          onGone={onGone}
          guestVideos={guest?.videos}
          history={history && guest === undefined}
          onHistory={() => setTimeMachine(true)}
          onHistoryChanged={setHistory}
          previewMissing={board.previewVersion === null}
        />
      )}
    </BoardContext>
  )
}

type OpenDialog = {
  kind:
    | 'rename'
    | 'settings'
    | 'timer'
    | 'breakout'
    | 'video'
    | 'link'
    | 'export-pdf'
  opener: HTMLElement | null
}

/** Rows of islands from the top of the window, below the corner islands. */
const ROWS = ['top-[4.25rem]', 'top-[7.75rem]', 'top-[11.25rem]']

function Screen({
  onGone,
  guestVideos,
  history,
  onHistory,
  onHistoryChanged,
  previewMissing = false,
}: {
  onGone: (reason?: 'full') => void
  /** For a guest: whether videos can be played. Guests place no images or videos. */
  guestVideos?: boolean
  /** Whether the time machine can be opened. */
  history: boolean
  onHistory: () => void
  onHistoryChanged: (on: boolean) => void
  /** The board has no preview picture yet. */
  previewMissing?: boolean
}) {
  const t = useT()
  const { store, boardId, sync, guestToken } = useBoard()
  const guest = guestToken !== undefined
  const navigate = useNavigate()
  const cramped = useMediaQuery(CRAMPED_VIEWPORT)
  const roomAtTheBottom = useMediaQuery(ROOM_AT_THE_BOTTOM)
  const [chosenEdge, setChosenEdge] = useState(readEdge)
  const [chosenSpot, setChosenSpot] = useState(readSpot)
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [failure, setFailure] = useState<string | null>(null)
  const shownOnce = useRef(false)
  const { images, videos, videoUploadLimit } = useAuth()
  const [uploading, setUploading] = useState(0)
  const canPlaceImages = images && store.canEdit && !guest
  // Servers before videos do not say; they have none.
  const videosEnabled = guest ? guestVideos === true : videos === true
  const canPlaceVideos = videosEnabled && store.canEdit && !guest
  // Guests open link cards but cannot add them: the server reads the page for members only.
  const canPlaceLinks = store.canEdit && !guest
  const editedLink =
    store.linkEditingFor !== null ? store.get(store.linkEditingFor) : undefined
  // The largest video file that may be uploaded here, or 0.
  const uploadLimit = canPlaceVideos ? (videoUploadLimit ?? 0) : 0

  useEffect(() => {
    store.setVideosEnabled(videosEnabled)
  }, [store, videosEnabled])

  // Whether the board has an AI assistant; asked again when the settings close, where a key is stored.
  const settingsOpen = dialog?.kind === 'settings'
  useEffect(() => {
    if (guest || settingsOpen) {
      return
    }
    const controller = new AbortController()
    fetchAssistant(boardId, controller.signal)
      .then((assistant) => store.setAssistant(assistant))
      // A server before the assistant, or one that cannot be reached now: no button.
      .catch(() => undefined)
    return () => controller.abort()
  }, [store, boardId, guest, settingsOpen])
  const edge: Edge = cramped ? 'bottom' : chosenEdge
  // Where there is little room, the toolbar lies at the middle of the bottom.
  const spot = cramped ? null : chosenSpot
  const historyAtTheTop = edge === 'bottom' && !roomAtTheBottom

  useBoardKeys(store)
  useBoardPreview(store, boardId, !guest, previewMissing)

  // A window that changes its size, as a turned phone does, keeps the middle of the view in the middle.
  useEffect(() => {
    let last = { w: window.innerWidth, h: window.innerHeight }
    const onResize = () => {
      const next = { w: window.innerWidth, h: window.innerHeight }
      store.panBy((next.w - last.w) / 2, (next.h - last.h) / 2)
      last = next
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [store])

  // On the board, dragging past an edge neither bounces the page nor reloads it or goes back.
  useEffect(() => {
    const root = document.documentElement
    const before = [
      root.style.overscrollBehavior,
      document.body.style.overscrollBehavior,
    ]
    root.style.overscrollBehavior = 'none'
    document.body.style.overscrollBehavior = 'none'
    return () => {
      root.style.overscrollBehavior = before[0]
      document.body.style.overscrollBehavior = before[1]
    }
  }, [])

  // An on-screen keyboard covers the lower part of the window: the screen shrinks to what is left,
  // so that the islands stay in sight, and the text being typed is kept above it.
  const visible = useVisualViewport()
  const coarse = useCoarsePointer()
  const keyboardOpen = visible.height < window.innerHeight - 1
  const { editing, revision } = store
  useEffect(() => {
    if (coarse && editing !== null) {
      panIntoView(
        store,
        editing,
        FREE_ROOM.top,
        visible.height - FREE_ROOM.bottom,
      )
    }
  }, [store, coarse, editing, revision, visible.height])

  // A page may make sounds only after a gesture on it: the end of a timer is heard from then on.
  useEffect(() => {
    const unlock = () => endSound.unlock()
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('keydown', unlock, true)
    return () => {
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('keydown', unlock, true)
    }
  }, [])

  const { status, loaded } = store
  // A lost connection is the usual sign of an update; ask once it is back.
  const previousStatus = useRef(status)
  useEffect(() => {
    if (previousStatus.current === 'reconnecting' && status === 'connected') {
      void updates.check()
    }
    previousStatus.current = status
  }, [status])
  useEffect(() => {
    if (status === 'full') {
      onGone('full')
    } else if (status === 'gone' || (guest && status === 'signed-out')) {
      onGone()
    } else if (status === 'signed-out') {
      // Any request now tells the app that the session is over, which leads to the sign-in page.
      fetchBoard(boardId).catch(() => undefined)
    }
  }, [status, boardId, onGone, guest])

  // The first look at a board shows everything that is on it; during a
  // breakout, the person's own room (#293), as on a reload or a late join.
  useEffect(() => {
    if (loaded && !shownOnce.current) {
      shownOnce.current = true
      showEverything(store)
      store.backToRoom()
    }
  }, [loaded, store])

  /** Uploads image files and puts them on the board around `center`, or says why not. */
  function putImages(files: readonly File[], center = viewCenter(store)) {
    if (!canPlaceImages || files.length === 0) {
      return
    }
    setUploading((count) => count + 1)
    placeImages(store, boardId, files, center)
      .then((refusal) =>
        setFailure(refusal === null ? null : describeError(refusal)),
      )
      .catch((error: unknown) => setFailure(describeError(error)))
      .finally(() => setUploading((count) => count - 1))
  }

  /** Uploads video files and puts them on the board at `center`, or says why not. */
  function putVideoFiles(files: readonly File[], center = viewCenter(store)) {
    for (const file of files) {
      setUploading((count) => count + 1)
      placeVideoFile(store, boardId, file, uploadLimit, {
        center,
        images: canPlaceImages,
      })
        .then(() => setFailure(null))
        .catch((error: unknown) =>
          setFailure(
            error instanceof VideoFileError
              ? error.message
              : describeError(error),
          ),
        )
        .finally(() => setUploading((count) => count - 1))
    }
  }

  // An image in the clipboard goes onto the board, unless a text is being typed; so does a link to a video.
  useEffect(() => {
    function onPaste(event: ClipboardEvent) {
      if (store.editing !== null || typing(event.target)) {
        return
      }
      const data = event.clipboardData
      if (data === null) {
        return
      }
      // Elements copied on a board, this one or another.
      const copied = readCopiedFrom(data)
      if (copied !== null) {
        event.preventDefault()
        // Images of another board would have to be copied through the server, which guests cannot reach.
        if (guest && copied.board !== boardId) {
          return
        }
        void pasteElements(store, boardId, copied, pasteTarget(store))
        return
      }
      if (!(canPlaceImages || canPlaceVideos || canPlaceLinks)) {
        return
      }
      const link = canPlaceVideos ? pastedVideoLink(data) : null
      if (link !== null) {
        event.preventDefault()
        placeVideo(store, boardId, link)
          .then(() => setFailure(null))
          .catch((error: unknown) => setFailure(describeError(error)))
        return
      }
      // Any other web address becomes a link card.
      const address = canPlaceLinks ? pastedWebAddress(data) : null
      if (address !== null) {
        event.preventDefault()
        placeLink(store, boardId, address)
          .then(() => setFailure(null))
          .catch((error: unknown) => setFailure(describeError(error)))
        return
      }
      if (!canPlaceImages) {
        return
      }
      let files = imageFiles(data.files)
      if (files.length === 0) {
        files = imageFiles(
          [...data.items]
            .filter((item) => item.kind === 'file')
            .map((item) => item.getAsFile())
            .filter((file): file is File => file !== null),
        )
      }
      if (files.length > 0) {
        event.preventDefault()
        putImages(files)
      }
    }
    document.addEventListener('paste', onPaste)
    return () => document.removeEventListener('paste', onPaste)
  })

  // Copy and cut put the selected elements on the clipboard, for this board or another.
  useEffect(() => {
    function onCopy(event: ClipboardEvent, cut: boolean) {
      if (
        store.editing !== null ||
        typing(event.target) ||
        event.clipboardData === null ||
        // Text marked on the page is copied as text.
        (window.getSelection()?.toString() ?? '') !== ''
      ) {
        return
      }
      const copied = copiedSelection(store, boardId)
      if (copied === null) {
        return
      }
      event.preventDefault()
      writeCopied(event.clipboardData, copied)
      if (cut && store.canEdit) {
        cutSelection(store)
      } else {
        store.announce(
          currentMessages().board.announce.copied(copied.elements.length),
        )
      }
    }
    const onCopyEvent = (event: ClipboardEvent) => onCopy(event, false)
    const onCutEvent = (event: ClipboardEvent) => onCopy(event, true)
    document.addEventListener('copy', onCopyEvent)
    document.addEventListener('cut', onCutEvent)
    return () => {
      document.removeEventListener('copy', onCopyEvent)
      document.removeEventListener('cut', onCutEvent)
    }
  }, [store, boardId])

  function onDragOver(event: DragEvent) {
    if (
      (canPlaceImages || uploadLimit > 0) &&
      event.dataTransfer.types.includes('Files')
    ) {
      event.preventDefault()
      event.dataTransfer.dropEffect = 'copy'
    }
  }

  function onDrop(event: DragEvent) {
    const videos = uploadLimit > 0 ? videoFiles(event.dataTransfer.files) : []
    if (videos.length > 0) {
      event.preventDefault()
      const surface = event.currentTarget.getBoundingClientRect()
      putVideoFiles(
        videos,
        store.toBoard({
          x: event.clientX - surface.left,
          y: event.clientY - surface.top,
        }),
      )
    }
    if (!canPlaceImages) {
      return
    }
    const files = imageFiles(event.dataTransfer.files)
    if (files.length > 0) {
      event.preventDefault()
      // The board starts below the update notice, when there is one.
      const surface = event.currentTarget.getBoundingClientRect()
      putImages(
        files,
        store.toBoard({
          x: event.clientX - surface.left,
          y: event.clientY - surface.top,
        }),
      )
    }
  }

  function command(kind: BoardCommand, opener: HTMLElement | null) {
    if (kind === 'export-file') {
      // The server sends the file as a download; the board stays open.
      const link = document.createElement('a')
      link.href = boardFileAddress(boardId)
      link.download = ''
      link.click()
    } else if (kind === 'history') {
      onHistory()
    } else if (kind === 'export') {
      exportBoard(store).catch((error: unknown) =>
        setFailure(
          error instanceof ApiError
            ? describeError(error)
            : t.board.screen.imageFailed,
        ),
      )
    } else {
      setDialog({ kind, opener })
    }
  }

  // The timer lies below the island at the top right, one row lower where the
  // history island or the toolbar takes the first row; an error message lies below both.
  const timerShown = store.timer !== null
  const timerRow = historyAtTheTop && cramped ? 1 : edge === 'top' ? 1 : 0
  // The breakout bar lies below the timer; panels and an error message below both.
  const breakoutShown = store.breakout?.state === 'running'
  const panelRow = Math.min(
    timerRow + (timerShown ? 1 : 0) + (breakoutShown ? 1 : 0),
    ROWS.length - 1,
  )
  const errorRow = Math.min(
    timerShown || breakoutShown
      ? panelRow
      : historyAtTheTop || edge === 'top'
        ? 1
        : 0,
    ROWS.length - 1,
  )
  const message = failure ?? store.timerNotice

  async function setBackground(background: Background) {
    const before = store.background
    store.setBoard(store.name, background)
    try {
      await changeBoardBackground(boardId, background)
      setFailure(null)
    } catch (error) {
      store.setBoard(store.name, before)
      setFailure(describeError(error))
    }
  }

  return (
    <main
      data-slot="board-screen"
      // Below the update notice, when there is one, and above an on-screen keyboard.
      className="fixed inset-x-0 top-(--update-notice-height) bottom-0 overflow-hidden"
      style={
        keyboardOpen
          ? {
              top: `calc(var(--update-notice-height) + ${visible.top}px)`,
              height: `calc(${visible.height}px - var(--update-notice-height))`,
              bottom: 'auto',
            }
          : undefined
      }
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <h1 className="sr-only">{store.name}</h1>
      <Canvas />
      <HighlightGlows />
      <BoardContent />
      <BoardAnnouncer />
      {!loaded && (
        <p
          role="status"
          className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground"
        >
          {t.board.screen.loading}
        </p>
      )}
      <BoardIsland
        history={history}
        onCommand={command}
        onBackground={(background) => void setBackground(background)}
      />
      <PeopleIsland
        onShare={
          guest
            ? undefined
            : (opener) => setDialog({ kind: 'settings', opener })
        }
      />
      <HistoryIsland atTheTop={historyAtTheTop} />
      <FollowFrame />
      <LiveReactions />
      <TimerIsland className={cn('right-3', ROWS[timerRow])} />
      <BreakoutBar
        className={cn('right-3', ROWS[timerShown ? timerRow + 1 : timerRow])}
        onManage={(opener) => setDialog({ kind: 'breakout', opener })}
      />
      <CommentsPanel className={cn('right-3', ROWS[panelRow])} />
      <ChatPanel className={cn('right-3', ROWS[panelRow])} />
      {!guest && (
        <AssistantPanel
          className={cn('right-3', ROWS[panelRow])}
          onSettings={(opener) => setDialog({ kind: 'settings', opener })}
        />
      )}
      <Toolbar
        edge={edge}
        spot={spot}
        fixed={cramped}
        onImages={canPlaceImages ? (files) => putImages(files) : undefined}
        onVideo={
          canPlaceVideos
            ? (opener) => setDialog({ kind: 'video', opener })
            : undefined
        }
        onLink={
          canPlaceLinks
            ? (opener) => setDialog({ kind: 'link', opener })
            : undefined
        }
        uploading={uploading > 0}
        onMove={(next, nextSpot) => {
          setChosenEdge(next)
          storeEdge(next)
          setChosenSpot(nextSpot)
          storeSpot(nextSpot)
        }}
      />
      <SelectionBar />
      <SelectionMenu />
      <HighlightNotice />
      <BringNotice />
      {message !== null && (
        <Island
          role="alert"
          className={cn(
            'left-1/2 w-max max-w-[calc(100vw-1.5rem)] -translate-x-1/2 gap-2 pl-3 text-sm text-destructive',
            // Below whatever lies under the corner islands: the history island, the toolbar or the timer.
            ROWS[errorRow],
          )}
        >
          {message}
          <IconButton
            icon={mdiClose}
            name={t.board.screen.dismiss}
            className="text-foreground"
            onClick={() => {
              setFailure(null)
              store.setTimerNotice(null)
            }}
          />
        </Island>
      )}
      {dialog?.kind === 'rename' && (
        <NameDialog
          title={t.overview.renameBoard}
          initialName={store.name}
          submitLabel={t.boards.menu.rename}
          opener={dialog.opener}
          onClose={() => setDialog(null)}
          onSubmit={async (name) => {
            await renameBoard(boardId, name)
            store.setBoard(name, store.background)
          }}
        />
      )}
      {dialog?.kind === 'timer' && (
        <TimerDialog
          opener={dialog.opener}
          onClose={() => setDialog(null)}
          onStart={(seconds) => sync?.timer({ action: 'start', seconds })}
        />
      )}
      {dialog?.kind === 'breakout' && (
        <BreakoutDialog
          opener={dialog.opener}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'export-pdf' && (
        <PdfDialog
          opener={dialog.opener}
          onClose={() => setDialog(null)}
          onPrint={(paper, orientation) =>
            printBoard(store, paper, orientation)
          }
        />
      )}
      {dialog?.kind === 'video' && (
        <VideoDialog
          opener={dialog.opener}
          onClose={() => setDialog(null)}
          onPlace={(url) => placeVideo(store, boardId, url)}
          uploadLimit={uploadLimit}
          onPlaceFile={(file, onProgress) =>
            placeVideoFile(store, boardId, file, uploadLimit, {
              images: canPlaceImages,
              onProgress,
            })
          }
        />
      )}
      {dialog?.kind === 'link' && (
        <LinkDialog
          opener={dialog.opener}
          onClose={() => setDialog(null)}
          onSubmit={(url) => placeLink(store, boardId, url)}
        />
      )}
      {editedLink?.type === 'link' && (
        <LinkDialog
          key={editedLink.id}
          editing
          initial={editedLink.data.url}
          onClose={() => store.setLinkEditing(null)}
          onSubmit={(url) => changeLink(store, boardId, editedLink.id, url)}
        />
      )}
      {dialog?.kind === 'settings' && (
        <BoardSettingsDialog
          boardId={boardId}
          opener={dialog.opener}
          onClose={() => setDialog(null)}
          // The name and the roles reach the board through its live connection; the history switch does not.
          onChanged={() =>
            void fetchBoard(boardId)
              .then((details) =>
                onHistoryChanged(
                  details.history !== false &&
                    details.historyAvailable !== false,
                ),
              )
              .catch(() => undefined)
          }
          onGone={() => void navigate('/', { replace: true })}
        />
      )}
    </main>
  )
}
