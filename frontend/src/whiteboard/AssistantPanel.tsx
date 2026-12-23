import {
  mdiArrowLeft,
  mdiBroom,
  mdiChatQuestionOutline,
  mdiClose,
  mdiDraw,
  mdiFilePdfBox,
  mdiCreationOutline,
  mdiFormatListChecks,
  mdiHelpCircleOutline,
  mdiLightbulbOutline,
  mdiNoteTextOutline,
  mdiPaperclip,
  mdiPaletteOutline,
  mdiPlusBoxMultipleOutline,
  mdiSitemapOutline,
  mdiSort,
  mdiStop,
  mdiTimerOutline,
  mdiViewColumnOutline,
} from '@mdi/js'
import {
  Fragment,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from 'react'

import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { currentMessages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'
import { formatDate, formatDateTime, formatTime } from '@/lib/format'
import {
  ApiError,
  askAssistant,
  clearAssistantConversation,
  confirmAssistantDeletion,
  fetchAssistantConversation,
  type AssistantEvent,
} from '@/lib/api'
import { describeError, messageForCode } from '@/lib/errors'
import { cn } from '@/lib/utils'
import { PanelGrip, PanelResizer } from './PanelControls'
import { useFloatingPanel } from './useFloatingPanel'

import {
  ASK_LENGTH,
  historyOf,
  KEPT_TURNS,
  mergedSteps,
  privacySeen,
  dayOf,
  dayStarts,
  readConversation,
  skippedQuestions,
  storeConversation,
  storePrivacySeen,
  FOLLOW_UPS,
  followUpOf,
  type AssistantGrant,
  type AssistantKind,
  type SuggestedKind,
  ABILITIES,
  startersFor,
  type Starter,
  type StarterId,
  type AssistantQuestion,
  type AssistantStep,
  type AssistantTurn,
} from './assistant'
import {
  MOST_PICTURES,
  PICTURE_TYPES,
  pictureFiles,
  preparePicture,
  type AttachedPicture,
} from './assistantPictures'
import { placeAnswer } from './assistantPlace'
import { printResults } from './resultsPdf'
import {
  answerAsText,
  answerBlocks,
  type Inline,
  type ListItem,
} from './assistantText'
import { useBoard } from './BoardContext'
import { leadTo, pointedIds } from './leadTo'
import { Island } from './Island'
import { settleMaps } from './mindmapActions'
import { AssistantVoice } from './AssistantVoice'
import { canRecord } from './assistantVoice'

/** How long changes of a request may still arrive on the board's connection after the request ended. */
const LATE_CHANGES = 500

/** Away from the tab for this long, the kept conversation is read again on coming back. */
const READ_AGAIN_AFTER = 10 * 60_000

/** The button in the people island that opens and closes the assistant. */
export function AssistantButton() {
  const t = useT()
  const { store } = useBoard()
  const assistant = store.assistant
  if (assistant === null || !(assistant.available || assistant.setUp)) {
    return null
  }
  // An answer waits behind the board: the panel closed itself to show what it points to.
  const waiting = store.assistantWaiting && !store.assistantOpen
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label={waiting ? t.assistant.buttonBack : t.assistant.button}
      title={waiting ? t.assistant.buttonBack : t.assistant.button}
      className="relative"
      aria-pressed={store.assistantOpen}
      aria-controls="board-assistant"
      data-slot="assistant-button"
      onClick={() => store.showAssistant(!store.assistantOpen)}
    >
      <Icon path={mdiCreationOutline} className="size-5" />
      {waiting && (
        <span
          data-slot="assistant-waiting"
          className="absolute top-1 right-1 size-2 rounded-full bg-primary"
        />
      )}
    </Button>
  )
}

/**
 * The AI assistant of the board (#143), in a panel that slides in from the
 * right edge; on a phone it covers the board. The person describes what they
 * want and the assistant reads and changes the board. It stays in the page
 * once opened, so that it can slide out again and a request goes on meanwhile.
 */
export function AssistantPanel({
  className,
  onSettings,
}: {
  className?: string
  /** Opens the settings of the board, where an owner stores a key. */
  onSettings: (opener: HTMLElement) => void
}) {
  const { store } = useBoard()
  const [shown, setShown] = useState(store.assistantOpen)
  if (store.assistantOpen && !shown) {
    setShown(true)
  }
  if (!shown) {
    return null
  }
  return (
    <Assistant
      open={store.assistantOpen}
      className={className}
      onSettings={onSettings}
    />
  )
}

function Assistant({
  open,
  className,
  onSettings,
}: {
  open: boolean
  className?: string
  onSettings: (opener: HTMLElement) => void
}) {
  const t = useT()
  const a = t.assistant
  const { store, boardId } = useBoard()
  const assistant = store.assistant
  /** Whether the server keeps the conversation; otherwise it lives in this tab. */
  const kept = assistant?.kept === true
  const [turns, setTurns] = useState<AssistantTurn[]>(() =>
    kept ? [] : readConversation(boardId),
  )
  /** Whether a request can be spoken: the server writes it down and the browser records. */
  const voice = assistant?.voice === true
  const [text, setText] = useState('')
  /** Whether the cards of an empty panel show over a running conversation. */
  const [starting, setStarting] = useState(false)
  /** Whether the overview "What can you do?" shows. */
  const [abilities, setAbilities] = useState(false)
  /** Counts the taps on "Understood", so that the note is looked up again. */
  const [understood, setUnderstood] = useState(0)
  // What the note says depends on where the conversation is kept, which is known a moment after the board.
  const seen = useMemo(
    () => understood >= 0 && privacySeen(boardId, kept, voice),
    [boardId, kept, voice, understood],
  )
  /** Whether "New conversation" waits for its yes, where that deletes what the server keeps. */
  const [clearing, setClearing] = useState(false)
  const [failure, setFailure] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  /** The pictures that go with the next request. */
  const [attached, setAttached] = useState<AttachedPicture[]>([])
  /** The pictures of the turns of this tab, by turn: shown while the tab lives, kept nowhere. */
  const [pictured, setPictured] = useState<
    ReadonlyMap<string, readonly string[]>
  >(() => new Map())
  const picker = useRef<HTMLInputElement>(null)
  const seesPictures = assistant?.images === true
  const hears = useMemo(() => voice && canRecord(), [voice])
  const running = useRef<AbortController | null>(null)
  /** The other boards the person allowed in this conversation, as the server signed them. */
  const granted = useRef<string[]>([])
  /** What the request before changed, for "make them blue". */
  const lastChanged = useRef<string[]>([])
  const field = useRef<HTMLTextAreaElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const headingId = useId()
  const frame = useRef<HTMLDivElement>(null)
  const floating = useFloatingPanel('assistant', frame)
  const fieldId = useId()
  const busy = turns.at(-1)?.role === 'assistant' && isRunning(turns.at(-1)!)

  useEffect(() => {
    if (open) {
      field.current?.focus()
    }
  }, [open])

  useEffect(() => {
    // Where the server keeps the conversation, the tab keeps no copy of its own.
    storeConversation(boardId, kept ? [] : turns)
  }, [boardId, turns, kept])

  // The kept conversation is read when the panel opens, and again when the person
  // comes back to the tab after a while: it may have gone on elsewhere.
  useEffect(() => {
    if (!kept || !open) {
      return
    }
    let controller = new AbortController()
    let hiddenAt = 0
    function load() {
      controller.abort()
      controller = new AbortController()
      const signal = controller.signal
      fetchAssistantConversation<AssistantTurn>(boardId, signal)
        .then((conversation) => {
          if (!signal.aborted && running.current === null) {
            setTurns(conversation.turns)
          }
        })
        .catch((error: unknown) => {
          if (!signal.aborted) {
            setFailure(describeError(error))
          }
        })
    }
    function onVisibility() {
      if (document.hidden) {
        hiddenAt = Date.now()
      } else if (hiddenAt > 0 && Date.now() - hiddenAt > READ_AGAIN_AFTER) {
        load()
      }
    }
    load()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      controller.abort()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [boardId, kept, open])

  // The newest words stay in sight.
  useLayoutEffect(() => {
    if (list.current !== null) {
      list.current.scrollTop = list.current.scrollHeight
    }
  }, [turns, open])

  // Leaving the board stops a request that runs.
  useEffect(() => () => running.current?.abort(), [])

  function close() {
    store.showAssistant(false)
    document
      .querySelector<HTMLElement>('[data-slot="assistant-button"]')
      ?.focus()
  }

  /** Changes the answer that is being written. */
  function answer(id: string, change: (turn: Answer) => Answer) {
    setTurns((before) =>
      before.map((turn) =>
        turn.id === id && turn.role === 'assistant' ? change(turn) : turn,
      ),
    )
  }

  /** Takes pictures the person picked, pasted or dropped, up to the most a request holds. */
  async function attach(files: readonly File[]) {
    if (!seesPictures || files.length === 0) {
      return
    }
    setFailure(null)
    let room = MOST_PICTURES - attached.length
    const added: AttachedPicture[] = []
    for (const file of files) {
      if (room <= 0) {
        setFailure(a.tooManyPictures)
        break
      }
      const picture = await preparePicture(file)
      if (picture === null) {
        setFailure(a.pictureUnreadable)
        continue
      }
      added.push(picture)
      room -= 1
    }
    if (added.length > 0) {
      setAttached((before) => [...before, ...added].slice(0, MOST_PICTURES))
    }
  }

  /**
   * Sends a request: what is typed in the field, or the answer to a question
   * the assistant asked back, which marks that question answered.
   */
  function submit(event?: FormEvent, reply?: { text: string; to: string }) {
    event?.preventDefault()
    send((reply?.text ?? text).trim(), undefined, reply)
  }

  /**
   * Sends a request: what was typed, one of the requests to tap with its
   * `kind`, or the answer to a question the assistant asked back. With
   * `continues` it is the request from before, going on after the person
   * allowed a board: no new turn of the person then.
   */
  function send(
    written: string,
    kind?: AssistantKind,
    reply?: { text: string; to: string },
    continues = false,
  ) {
    if (written === '' || busy || !seen || assistant?.available !== true) {
      return
    }
    const request = crypto.randomUUID()
    const controller = new AbortController()
    running.current = controller
    const size = { w: window.innerWidth, h: window.innerHeight }
    const corner = store.toBoard({ x: 0, y: 0 })
    const history = historyOf(turns)
    const pictures = seesPictures && !continues ? attached : []
    if (pictures.length > 0) {
      const urls = pictures.map((picture) => picture.url)
      setPictured((before) => new Map(before).set(`${request}-ask`, urls))
    }
    setFailure(null)
    if (kind === undefined && reply === undefined && !continues) {
      setText('')
    }
    if (!continues) {
      setAttached([])
    }
    setTurns((before) =>
      [
        ...skippedQuestions(before).map((turn) =>
          reply !== undefined &&
          turn.id === reply.to &&
          turn.role === 'assistant' &&
          turn.question !== undefined
            ? {
                ...turn,
                question: {
                  ...turn.question,
                  state: 'answered' as const,
                  answer: written,
                },
              }
            : turn,
        ),
        ...(continues
          ? []
          : [
              {
                id: `${request}-ask`,
                role: 'user' as const,
                text: written,
                at: new Date().toISOString(),
                ...(pictures.length > 0 ? { pictures: pictures.length } : {}),
              },
            ]),
        {
          id: request,
          role: 'assistant' as const,
          text: '',
          steps: [],
          state: 'running' as const,
          asked: written,
          at: new Date().toISOString(),
          ...(kind !== undefined ? { kind } : {}),
        },
      ].slice(-KEPT_TURNS),
    )
    store.followAssistant(request)
    let ended = false
    const onEvent = (event: AssistantEvent) => {
      switch (event.event) {
        case 'text':
          answer(request, (turn) => ({
            ...turn,
            text: turn.text + event.delta,
          }))
          break
        case 'step':
          answer(request, (turn) => ({
            ...turn,
            steps: [
              ...turn.steps,
              { tool: event.tool, count: event.count, failed: event.failed },
            ],
          }))
          break
        case 'confirm':
          answer(request, (turn) => ({
            ...turn,
            confirm: {
              request,
              token: event.token,
              ids: event.ids,
              count: event.count,
              state: 'open',
            },
          }))
          break
        case 'grant':
          answer(request, (turn) => ({
            ...turn,
            grants: [
              ...(turn.grants ?? []),
              {
                board: event.board,
                name: event.name,
                mode: event.mode,
                token: event.token,
                state: 'open',
              },
            ],
          }))
          break
        case 'board':
          if (event.token !== undefined) {
            // A board made here is allowed for what follows in this conversation.
            granted.current = [...granted.current, event.token]
          }
          answer(request, (turn) => ({
            ...turn,
            boards: [
              ...(turn.boards ?? []).filter((board) => board.id !== event.id),
              { id: event.id, name: event.name, did: event.did },
            ],
          }))
          break
        case 'question':
          answer(request, (turn) => ({
            ...turn,
            question: {
              question: event.question,
              options: event.options,
              ...(event.recommended !== undefined
                ? { recommended: event.recommended }
                : {}),
              multiple: event.multiple,
              state: 'open',
            },
          }))
          break
        case 'done':
          ended = true
          answer(request, (turn) => ({
            ...turn,
            state: event.stopped ? 'stopped' : 'done',
            at: new Date().toISOString(),
          }))
          break
        case 'error':
          ended = true
          answer(request, (turn) => ({
            ...turn,
            state: 'failed',
            code: event.code,
          }))
          break
      }
    }
    askAssistant(
      boardId,
      {
        request,
        text: written,
        selection: store.selection,
        view: {
          x: corner.x,
          y: corner.y,
          w: size.w / store.view.zoom,
          h: size.h / store.view.zoom,
        },
        // Where the server keeps the conversation, it knows what was said and changed.
        ...(kept ? {} : { lastChanged: lastChanged.current, history }),
        connection: store.me?.id,
        ...(kind !== undefined ? { kind } : {}),
        ...(granted.current.length > 0 ? { grants: granted.current } : {}),
        ...(continues ? { continues: true } : {}),
        ...(reply !== undefined ? { answering: reply.to } : {}),
        ...(pictures.length > 0
          ? { images: pictures.map((picture) => picture.data) }
          : {}),
      },
      onEvent,
      controller.signal,
    )
      .then(() => {
        if (!ended) {
          // The connection ended without the server saying how the request went.
          answer(request, (turn) => ({
            ...turn,
            state: 'failed',
            code: 'unreachable',
          }))
        }
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          answer(request, (turn) => ({ ...turn, state: 'stopped' }))
        } else {
          answer(request, (turn) => ({
            ...turn,
            state: 'failed',
            code: error instanceof ApiError ? error.code : 'failed',
          }))
        }
      })
      .finally(() => {
        if (running.current === controller) {
          running.current = null
        }
        // What the request changed arrives on the board's own connection, a moment later at times.
        window.setTimeout(() => {
          store.finishAssistant(request, (ids) => settleMaps(store, ids))
          const changed = store.closeAssistant(request)
          if (changed.length > 0) {
            lastChanged.current = changed
          }
        }, LATE_CHANGES)
      })
  }

  function confirm(turn: Answer, yes: boolean) {
    const waiting = turn.confirm
    if (waiting === undefined || waiting.state !== 'open') {
      return
    }
    if (!yes) {
      answer(turn.id, (now) => ({
        ...now,
        confirm: { ...waiting, state: 'kept' },
      }))
      return
    }
    setConfirming(true)
    setFailure(null)
    const request = waiting.request
    // The deletion carries the request's mark, so it is one step of the history too.
    store.followAssistant(request)
    confirmAssistantDeletion(boardId, {
      request,
      token: waiting.token,
      ids: waiting.ids,
    })
      .then(({ deleted }) =>
        answer(turn.id, (now) => ({
          ...now,
          confirm: { ...waiting, state: 'deleted', deleted },
        })),
      )
      .catch((error: unknown) => setFailure(describeError(error)))
      .finally(() => {
        setConfirming(false)
        window.setTimeout(() => store.closeAssistant(request), LATE_CHANGES)
      })
  }

  function clear() {
    if (kept && !clearing) {
      // What the server keeps is gone for good, so this asks once.
      setClearing(true)
      return
    }
    running.current?.abort()
    lastChanged.current = []
    granted.current = []
    setClearing(false)
    setFailure(null)
    if (kept) {
      clearAssistantConversation(boardId)
        .then(() => setTurns([]))
        .catch((error: unknown) => setFailure(describeError(error)))
    } else {
      setTurns([])
    }
    field.current?.focus()
  }

  /**
   * The person's answer to the question about another board. With a yes the
   * request from before goes on by itself, once every question of it is answered.
   */
  function allow(turn: Answer, board: string, yes: boolean) {
    const grants = (turn.grants ?? []).map((grant) =>
      grant.board === board && grant.state === 'open'
        ? {
            ...grant,
            state: yes ? ('allowed' as const) : ('declined' as const),
          }
        : grant,
    )
    const token = turn.grants?.find((grant) => grant.board === board)?.token
    if (yes && token !== undefined) {
      granted.current = [...granted.current, token]
    }
    setTurns((before) =>
      before.map((other) =>
        other.id === turn.id && other.role === 'assistant'
          ? { ...other, grants }
          : other,
      ),
    )
    if (
      grants.every((grant) => grant.state !== 'open') &&
      grants.some((grant) => grant.state === 'allowed') &&
      turn.asked !== undefined
    ) {
      send(turn.asked, turn.kind, undefined, true)
    }
  }

  /** Puts an answer on the clipboard as plain text. */
  function copy(answer: string) {
    navigator.clipboard
      .writeText(answerAsText(answer))
      .then(() => store.announce(a.copiedAnswer))
      .catch((error: unknown) => setFailure(describeError(error)))
  }

  // A request to tap that came from elsewhere, such as the board's menu, goes once the panel can send it.
  const waiting = store.assistantAsk
  useEffect(() => {
    if (
      waiting !== null &&
      seen &&
      !busy &&
      assistant?.available === true &&
      store.takeAssistantAsk() !== null
    ) {
      send(a.suggest[waiting].ask, waiting)
    }
  })

  /** Puts an answer on the board as a text element, without asking the model again. */
  function put(answer: string) {
    const placed = placeAnswer(store, answer)
    if (placed !== null) {
      store.announce(placed.cut ? a.putCut : a.putDone)
    }
  }

  // The requests to tap: about the selection when there is one, otherwise about the board.
  const suggested: readonly SuggestedKind[] =
    store.selection.length > 0
      ? ['selection', 'themes']
      : [
          'summary',
          'open',
          'themes',
          // Only where people voted in some way.
          ...(store.hasVotes ? (['votes'] as const) : []),
          'next_steps',
          'document',
        ]

  const newDays = dayStarts(turns)

  // The cards of an empty panel (#362), and the overview of what it can do.
  const writes = assistant?.write === true && store.canEdit
  const starters = startersFor({
    elements: store.everything().length,
    selected: store.selection.length,
    write: writes,
  })

  /** Puts the start of a request into the field, to finish there. */
  function fill(written: string) {
    setText(written)
    requestAnimationFrame(() => {
      const at = field.current
      at?.focus()
      at?.setSelectionRange(written.length, written.length)
    })
  }

  function start(starter: Starter) {
    const ask = a.starters.items[starter.id].ask
    if (starter.does === 'show') {
      setAbilities(true)
      return
    }
    setStarting(false)
    if (starter.does === 'fill') {
      fill(ask)
    } else {
      send(ask)
    }
  }

  const where =
    assistant?.provider != null
      ? a.privacy(assistant.provider)
      : a.privacyOwn(assistant?.address ?? '')

  return (
    <Island
      id="board-assistant"
      role="complementary"
      aria-labelledby={headingId}
      aria-hidden={!open}
      inert={!open}
      data-slot="assistant-panel"
      ref={frame}
      style={floating.style}
      data-open={open ? '' : undefined}
      className={cn(
        'h-[min(36rem,calc(100dvh-10rem))] w-80 max-w-[calc(100vw-1.5rem)] flex-col items-stretch gap-2 p-3',
        'transition-[translate,visibility] duration-300 ease-out motion-reduce:transition-none',
        // On a phone the assistant covers the board.
        'max-md:fixed max-md:inset-0 max-md:z-40 max-md:bg-background max-md:backdrop-filter-none max-md:h-auto max-md:w-auto max-md:max-w-none max-md:rounded-none',
        !open && 'invisible translate-x-[calc(100%+1.5rem)]',
        className,
      )}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          close()
        }
      }}
    >
      <PanelResizer panel={floating} />
      <div
        className={cn(
          'flex items-center justify-between gap-2',
          floating.enabled &&
            'cursor-grab touch-none select-none active:cursor-grabbing',
        )}
        onPointerDown={floating.enabled ? floating.startMove : undefined}
        onDoubleClick={floating.box !== null ? floating.reset : undefined}
      >
        <div className="flex min-w-0 items-center gap-1">
          <PanelGrip panel={floating} />
          <h2 id={headingId} className="truncate text-sm font-semibold">
            {a.title}
          </h2>
        </div>
        <div className="flex items-center gap-1">
          {turns.length > 0 && assistant?.available === true && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={starting ? a.starters.hide : a.starters.show}
              title={starting ? a.starters.hide : a.starters.show}
              aria-pressed={starting}
              data-slot="assistant-show-starters"
              onClick={() => {
                setAbilities(false)
                setStarting((shown) => !shown)
              }}
            >
              <Icon path={mdiLightbulbOutline} className="size-5" />
            </Button>
          )}
          {turns.length > 0 && (
            <Button type="button" variant="ghost" size="sm" onClick={clear}>
              {a.clear}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={a.close}
            title={a.close}
            onClick={close}
          >
            <Icon path={mdiClose} className="size-5" />
          </Button>
        </div>
      </div>
      {assistant?.available !== true ? (
        <div className="m-auto grid justify-items-center gap-3 text-center">
          <p className="text-sm text-muted-foreground">
            {assistant?.setUp === true ? a.setUp : a.gone}
          </p>
          {assistant?.setUp === true && (
            <Button
              type="button"
              size="sm"
              onClick={(event) => onSettings(event.currentTarget)}
            >
              {a.setUpAction}
            </Button>
          )}
        </div>
      ) : (
        <>
          <div
            ref={list}
            role="log"
            aria-label={a.log}
            tabIndex={0}
            className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1 outline-none focus-ring"
          >
            {abilities ? (
              <Abilities
                onBack={() => setAbilities(false)}
                onExample={(example) => {
                  setAbilities(false)
                  setStarting(false)
                  fill(example)
                }}
              />
            ) : turns.length === 0 || starting ? (
              <Starters
                greeting={
                  writes ? a.starters.greeting : a.starters.greetingReadOnly
                }
                starters={starters}
                disabled={busy || !seen}
                onStart={start}
              />
            ) : (
              <ol className="mt-auto grid gap-3 py-1">
                {turns.map((turn, index) => [
                  newDays.has(index) && turn.at !== undefined && (
                    <li
                      key={`${turn.id}-day`}
                      data-slot="assistant-day"
                      className="flex items-center gap-2 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border"
                    >
                      {dayName(turn.at)}
                    </li>
                  ),
                  turn.role === 'user' ? (
                    <li
                      key={turn.id}
                      data-assistant-turn="user"
                      className="ml-8 grid justify-items-end gap-0.5"
                    >
                      <div className="rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm break-words whitespace-pre-wrap text-primary-foreground shadow-xs">
                        <span className="sr-only">{a.you}: </span>
                        {turn.text}
                        {(turn.pictures ?? 0) > 0 &&
                          (pictured.has(turn.id) ? (
                            <span className="mt-2 flex flex-wrap gap-1.5">
                              {pictured.get(turn.id)!.map((url, at) => (
                                <img
                                  key={at}
                                  src={url}
                                  alt={a.pictureAlt(at + 1)}
                                  className="size-14 rounded-md border border-border object-cover"
                                />
                              ))}
                            </span>
                          ) : (
                            <span
                              data-slot="assistant-pictures"
                              className="mt-1 block text-xs text-muted-foreground"
                            >
                              {a.pictures(turn.pictures ?? 0)}
                            </span>
                          ))}
                      </div>
                      <TurnTime at={turn.at} />
                    </li>
                  ) : (
                    <li
                      key={turn.id}
                      data-assistant-turn="assistant"
                      className="mr-4 grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-2"
                    >
                      <span
                        aria-hidden
                        className="mt-0.5 grid size-7 place-items-center rounded-full bg-primary/10 text-primary"
                      >
                        <Icon path={mdiCreationOutline} className="size-4" />
                      </span>
                      <div className="grid min-w-0 gap-1.5 rounded-2xl rounded-tl-sm border border-border bg-background/60 px-3 py-2">
                        <span className="sr-only">{a.name}: </span>
                        <Steps steps={turn.steps} />
                        {turn.text !== '' && (
                          <AnswerText
                            text={turn.text}
                            streaming={turn.state === 'running'}
                          />
                        )}
                        {(turn.grants ?? []).map((grant) => (
                          <Grant
                            key={grant.board}
                            grant={grant}
                            where={
                              assistant.provider ?? assistant.address ?? ''
                            }
                            // Only the newest answer can go on.
                            current={turn === turns.at(-1)}
                            onAnswer={(yes) => allow(turn, grant.board, yes)}
                          />
                        ))}
                        {(turn.boards ?? []).length > 0 && (
                          <div
                            data-slot="assistant-boards"
                            className="grid gap-1 text-sm"
                          >
                            {turn.boards!.map((board) => (
                              <a
                                key={board.id}
                                href={`/b/${board.id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="justify-self-start rounded-sm font-medium text-primary underline underline-offset-2 focus-ring"
                              >
                                {a.openBoard(board.name)}
                              </a>
                            ))}
                            {turn.boards!.some(
                              (board) => board.did === 'copied_to',
                            ) && (
                              <p className="text-muted-foreground">
                                {a.otherBoardNote}
                              </p>
                            )}
                          </div>
                        )}
                        {turn.text !== '' && turn.state === 'done' && (
                          <div
                            data-slot="assistant-keep"
                            className="flex flex-wrap gap-1.5"
                          >
                            {turn.kind === 'document' && (
                              <SaveResults
                                text={turn.text}
                                at={turn.at}
                                onFailure={setFailure}
                              />
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => copy(turn.text)}
                            >
                              {a.copy}
                            </Button>
                            {assistant.write && store.canEdit && (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => put(turn.text)}
                              >
                                {a.putOnBoard}
                              </Button>
                            )}
                            {assistant.write &&
                              store.canEdit &&
                              assistant.available &&
                              seen &&
                              // It builds on the answer before it, so only the newest answer offers it.
                              turn === turns.at(-1) &&
                              followUpOf(turn.kind) !== null && (
                                <Button
                                  type="button"
                                  size="sm"
                                  data-slot="assistant-follow-up"
                                  onClick={() => {
                                    const answered = followUpOf(turn.kind)!
                                    send(
                                      a.follow[answered].ask,
                                      FOLLOW_UPS[answered],
                                    )
                                  }}
                                >
                                  {a.follow[followUpOf(turn.kind)!].label}
                                </Button>
                              )}
                          </div>
                        )}
                        {turn.state === 'running' && (
                          <p
                            role="status"
                            data-slot="assistant-typing"
                            className="flex items-center gap-1.5 text-sm text-muted-foreground"
                          >
                            <span aria-hidden className="flex gap-0.5">
                              {[0, 1, 2].map((dot) => (
                                <span
                                  key={dot}
                                  className="size-1.5 rounded-full bg-current motion-safe:animate-bounce"
                                  style={{ animationDelay: `${dot * 150}ms` }}
                                />
                              ))}
                            </span>
                            {a.working}
                          </p>
                        )}
                        {turn.state === 'stopped' && (
                          <p className="text-sm text-muted-foreground">
                            {a.stopped}
                          </p>
                        )}
                        {turn.state === 'failed' && (
                          <Alert variant="destructive">
                            {messageForCode(turn.code ?? 'failed')}
                          </Alert>
                        )}
                        {turn.question !== undefined && (
                          <QuestionCard
                            asked={turn.question}
                            disabled={busy || !seen}
                            onAnswer={(said) =>
                              submit(undefined, { text: said, to: turn.id })
                            }
                          />
                        )}
                        {turn.confirm !== undefined && (
                          <Confirmation
                            confirm={turn.confirm}
                            pending={confirming}
                            onAnswer={(yes) => confirm(turn, yes)}
                          />
                        )}
                      </div>
                      {turn.state !== 'running' && (
                        <TurnTime at={turn.at} className="col-start-2" />
                      )}
                    </li>
                  ),
                ])}
              </ol>
            )}
          </div>
          {failure !== null && <Alert variant="destructive">{failure}</Alert>}
          {clearing && (
            <div
              role="group"
              data-slot="assistant-clear"
              className="grid gap-2 rounded-md border border-border p-3"
            >
              <p className="text-sm">{a.clearQuestion}</p>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="destructive"
                  onClick={clear}
                >
                  {a.clearYes}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setClearing(false)}
                >
                  {t.common.cancel}
                </Button>
              </div>
            </div>
          )}
          {!seen && (
            <div
              data-slot="assistant-privacy"
              className="grid gap-2 rounded-md border border-border p-3"
            >
              <p className="text-sm">{where}</p>
              <p className="text-sm">{a.privacyBoards}</p>
              {voice && <p className="text-sm">{a.privacyVoice}</p>}
              {kept && <p className="text-sm">{a.privacyKept}</p>}
              <Button
                type="button"
                size="sm"
                className="justify-self-start"
                onClick={() => {
                  storePrivacySeen(boardId, kept, voice)
                  setUnderstood((count) => count + 1)
                  field.current?.focus()
                }}
              >
                {a.privacyOk}
              </Button>
            </div>
          )}
          {seen && !busy && assistant.available && (
            <div
              role="group"
              aria-label={a.suggestions}
              data-slot="assistant-suggestions"
              className="-mx-1 flex shrink-0 gap-1.5 overflow-x-auto px-1 pb-0.5"
            >
              {suggested.map((kind) => (
                <Button
                  key={kind}
                  type="button"
                  size="sm"
                  variant="outline"
                  className="shrink-0 rounded-full"
                  onClick={() => send(a.suggest[kind].ask, kind)}
                >
                  {a.suggest[kind].label}
                </Button>
              ))}
            </div>
          )}
          <form
            className="grid gap-2"
            onSubmit={submit}
            onDragOver={(event) => {
              if (seesPictures && event.dataTransfer.types.includes('Files')) {
                event.preventDefault()
              }
            }}
            onDrop={(event) => {
              const files = pictureFiles(event.dataTransfer)
              if (seesPictures && files.length > 0) {
                event.preventDefault()
                void attach(files)
              }
            }}
          >
            {attached.length > 0 && (
              <ul
                data-slot="assistant-attached"
                className="flex flex-wrap gap-2"
              >
                {attached.map((picture, at) => (
                  <li key={picture.id} className="relative">
                    <img
                      src={picture.url}
                      alt={a.pictureAlt(at + 1)}
                      className="size-14 rounded-md border border-border object-cover"
                    />
                    <button
                      type="button"
                      aria-label={a.removePicture(at + 1)}
                      title={a.removePicture(at + 1)}
                      className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full border border-border bg-background text-foreground shadow-xs outline-none focus-ring"
                      onClick={() =>
                        setAttached((before) =>
                          before.filter((other) => other.id !== picture.id),
                        )
                      }
                    >
                      <Icon path={mdiClose} className="size-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <label htmlFor={fieldId} className="sr-only">
              {a.write}
            </label>
            <textarea
              ref={field}
              id={fieldId}
              rows={3}
              maxLength={ASK_LENGTH}
              value={text}
              placeholder={a.placeholder}
              aria-describedby={`${fieldId}-hint`}
              className="w-full resize-none rounded-md border border-input bg-field px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-ring"
              onChange={(event) => setText(event.target.value)}
              onPaste={(event) => {
                const files = pictureFiles(event.clipboardData)
                if (seesPictures && files.length > 0) {
                  event.preventDefault()
                  void attach(files)
                }
              }}
              onKeyDown={(event) => {
                // Enter sends; Shift+Enter starts a new line.
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  submit()
                  event.preventDefault()
                }
                // Keys typed here are not the board's shortcuts; Escape closes the panel.
                if (event.key !== 'Escape') {
                  event.stopPropagation()
                }
              }}
            />
            <div className="group flex flex-wrap items-center justify-between gap-2">
              {seesPictures && (
                <>
                  <input
                    ref={picker}
                    type="file"
                    accept={PICTURE_TYPES}
                    multiple
                    hidden
                    data-slot="assistant-picker"
                    onChange={(event) => {
                      void attach([...(event.target.files ?? [])])
                      event.target.value = ''
                    }}
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={a.attach}
                    title={a.attach}
                    disabled={busy || !seen}
                    onClick={() => picker.current?.click()}
                  >
                    <Icon path={mdiPaperclip} className="size-5" />
                  </Button>
                </>
              )}
              {open && hears && (
                <AssistantVoice
                  boardId={boardId}
                  disabled={busy || !seen}
                  onFailure={setFailure}
                  onSaid={(said, sendNow) => {
                    if (sendNow && text.trim() === '') {
                      send(said.slice(0, ASK_LENGTH))
                    } else {
                      // Behind what is typed already, for the person to read and send.
                      setText((before) =>
                        (before.trim() === ''
                          ? said
                          : `${before.trimEnd()} ${said}`
                        ).slice(0, ASK_LENGTH),
                      )
                      field.current?.focus()
                    }
                  }}
                />
              )}
              <span
                id={`${fieldId}-hint`}
                className="text-xs text-muted-foreground group-has-[[data-voice-active]]:hidden"
              >
                {seen ? a.undoHint : ''}
              </span>
              {busy ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="ml-auto"
                  onClick={() => running.current?.abort()}
                >
                  <Icon path={mdiStop} />
                  {a.stop}
                </Button>
              ) : (
                <Button
                  type="submit"
                  size="sm"
                  className="ml-auto"
                  disabled={text.trim() === '' || !seen}
                >
                  {a.send}
                </Button>
              )}
            </div>
          </form>
        </>
      )}
    </Island>
  )
}

type Answer = Extract<AssistantTurn, { role: 'assistant' }>

/**
 * An answer with its formatting (#347): headings, lists, bold, italic and
 * code. Where its words point to elements that are on the board (#346), they
 * are a link that leads there; a pointer to nothing is plain words. Whatever
 * else an answer holds is shown as typed.
 */
function AnswerText({ text, streaming }: { text: string; streaming: boolean }) {
  const { store } = useBoard()
  const a = useT().assistant

  // The parts of an answer only grow at the end while it streams, so their place names them.
  /* eslint-disable react/no-array-index-key */
  function words(parts: readonly Inline[]): ReactNode {
    return parts.map((part, at) => {
      switch (part.kind) {
        case 'bold':
          return <strong key={at}>{words(part.parts)}</strong>
        case 'italic':
          return <em key={at}>{words(part.parts)}</em>
        case 'code':
          return (
            <code key={at} className="rounded-sm bg-secondary px-1 font-mono">
              {part.text}
            </code>
          )
        case 'pointer':
          return pointedIds(store.all(), part.ids).length > 0 ? (
            <button
              key={at}
              type="button"
              data-slot="assistant-pointer"
              title={a.showOnBoard}
              className="inline rounded-sm text-left font-medium text-primary underline underline-offset-2 focus-ring"
              onClick={() => leadTo(store, part.ids)}
            >
              {part.text}
            </button>
          ) : (
            <Fragment key={at}>{part.text}</Fragment>
          )
        default:
          return <Fragment key={at}>{part.text}</Fragment>
      }
    })
  }

  function list(
    items: readonly ListItem[],
    ordered: boolean,
    key?: number,
  ): ReactNode {
    const List = ordered ? 'ol' : 'ul'
    return (
      <List
        key={key}
        className={cn(
          'grid gap-0.5 pl-5',
          ordered ? 'list-decimal' : 'list-disc',
        )}
      >
        {items.map((item, at) => (
          <li key={at}>
            {words(item.parts)}
            {item.items.length > 0 && list(item.items, item.ordered)}
          </li>
        ))}
      </List>
    )
  }

  return (
    <div
      data-slot="assistant-answer"
      className="grid gap-1.5 text-sm break-words"
    >
      {answerBlocks(text, streaming).map((block, at) =>
        block.kind === 'list' ? (
          list(block.items, block.ordered, at)
        ) : block.kind === 'heading' ? (
          <p
            key={at}
            role="heading"
            aria-level={block.level + 2}
            className="font-semibold"
          >
            {words(block.parts)}
          </p>
        ) : (
          <p key={at} className="whitespace-pre-wrap">
            {words(block.parts)}
          </p>
        ),
      )}
    </div>
  )
  /* eslint-enable react/no-array-index-key */
}

function isRunning(turn: AssistantTurn): boolean {
  return turn.role === 'assistant' && turn.state === 'running'
}

/** What the assistant did on the board, a line per kind of step. */
function Steps({ steps }: { steps: readonly AssistantStep[] }) {
  const s = useT().assistant.steps
  if (steps.length === 0) {
    return null
  }
  const line = (step: AssistantStep) => {
    if (step.failed) {
      return s.failed
    }
    switch (step.tool) {
      case 'read_board':
        return s.read
      case 'search_elements':
        return s.search
      case 'create_elements':
        return s.created(step.count)
      case 'update_elements':
        return s.changed(step.count)
      case 'delete_elements':
        return s.deleted(step.count)
      case 'group_elements':
        return s.grouped(step.count)
      case 'ungroup_elements':
        return s.ungrouped
      case 'arrange_elements':
        return s.arranged(step.count)
      case 'tidy_up':
        return s.tidied(step.count)
      case 'lock_elements':
        return s.locked(step.count)
      case 'unlock_elements':
        return s.unlocked(step.count)
      case 'timer_start':
        return s.timerStarted(
          step.count > 0
            ? `${Math.floor(step.count / 60)}:${String(step.count % 60).padStart(2, '0')}`
            : '',
        )
      case 'timer_pause':
        return s.timerPaused
      case 'timer_resume':
        return s.timerResumed
      case 'timer_add_minute':
        return s.timerLonger
      case 'timer_stop':
        return s.timerStopped
      case 'timer_reset':
        return s.timerReset
      case 'breakout_assign':
        return s.breakoutAssigned
      case 'breakout_shuffle':
        return s.breakoutShuffled(step.count)
      case 'breakout_start':
        return s.breakoutStarted(step.count)
      case 'breakout_end':
        return s.breakoutEnded
      case 'place_dots':
        return s.dotsPlaced(step.count)
      case 'inbox_opened':
        return s.inboxOpened
      case 'inbox_closed':
        return s.inboxClosed
      case 'wheel_spun':
        return s.wheelSpun
      case 'wheel_reset':
        return s.wheelReset
      case 'highlight_elements':
        return s.highlighted(step.count)
      case 'bring_people':
        return s.peopleBrought(step.count)
      case 'send_chat_message':
        return s.chatSent
      case 'add_comment':
        return s.commented
      case 'bring_to_front':
        return s.broughtToFront(step.count)
      case 'send_to_back':
        return s.sentToBack(step.count)
      case 'duplicate_elements':
        return s.copied(step.count)
      case 'copy_from_board':
        return s.copiedHere(step.count)
      case 'copy_to_board':
        return s.copiedThere(step.count)
      case 'create_board':
        return s.boardCreated
      case 'create_mind_map':
        return s.mindMap(step.count)
      case 'add_topics':
        return s.topics(step.count)
      case 'create_table':
        return s.table
      case 'sort_into_table':
        return s.sorted(step.count)
      case 'change_table':
        return s.tableChanged
      case 'create_timeline':
        return s.timeline
      case 'change_timeline':
        return s.timelineChanged
      case 'put_on_timeline':
        return s.onTimeline(step.count)
      case 'sort_into_matrix':
        return s.sortedIntoMatrix(step.count)
      case 'change_todo_list':
        return s.todo
      case 'draw_with_pen':
        return s.drew(step.count)
      case 'move_drawing':
        return s.drawingMoved
      case 'label_drawing':
        return s.drawingLabelled(step.count)
      case 'look_at_board':
        return s.looked
      default:
        return s.other
    }
  }
  return (
    <ul className="grid gap-0.5 text-xs text-muted-foreground">
      {mergedSteps(steps).map((step, at) => (
        <li key={at} data-assistant-step={step.tool}>
          {line(step)}
        </li>
      ))}
    </ul>
  )
}

/**
 * The question whether the assistant may reach another board (#343), and what
 * became of it. Nothing of that board is read before the person says yes.
 */
function Grant({
  grant,
  where,
  current,
  onAnswer,
}: {
  grant: AssistantGrant
  where: string
  current: boolean
  onAnswer: (yes: boolean) => void
}) {
  const a = useT().assistant
  if (grant.state === 'allowed') {
    return null
  }
  if (grant.state === 'declined') {
    return (
      <p className="text-sm text-muted-foreground">
        {a.grantDeclined(grant.name)}
      </p>
    )
  }
  if (grant.state === 'expired' || !current) {
    return (
      <p className="text-sm text-muted-foreground">
        {a.grantExpired(grant.name)}
      </p>
    )
  }
  return (
    <div
      role="group"
      data-slot="assistant-grant"
      className="grid gap-2 rounded-md border border-border p-3"
    >
      <p className="text-sm">
        {grant.mode === 'write'
          ? a.grantWrite(grant.name, where)
          : a.grantRead(grant.name, where)}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => onAnswer(true)}>
          {a.grantAllow}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onAnswer(false)}
        >
          {a.grantNotNow}
        </Button>
      </div>
    </div>
  )
}

/** A larger deletion waits for the person's yes; afterwards it says what became of it. */
function Confirmation({
  confirm,
  pending,
  onAnswer,
}: {
  confirm: NonNullable<Answer['confirm']>
  pending: boolean
  onAnswer: (yes: boolean) => void
}) {
  const a = useT().assistant
  if (confirm.state === 'kept') {
    return <p className="text-sm text-muted-foreground">{a.kept}</p>
  }
  if (confirm.state === 'expired') {
    return <p className="text-sm text-muted-foreground">{a.confirmExpired}</p>
  }
  if (confirm.state === 'deleted') {
    return (
      <p className="text-sm text-muted-foreground">
        {a.deleted(confirm.deleted ?? confirm.count)}
      </p>
    )
  }
  return (
    <div
      role="group"
      data-slot="assistant-confirm"
      className="grid gap-2 rounded-md border border-border p-3"
    >
      <p className="text-sm">{a.confirm(confirm.count)}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="destructive"
          disabled={pending}
          onClick={() => onAnswer(true)}
        >
          {a.confirmDelete}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pending}
          onClick={() => onAnswer(false)}
        >
          {a.confirmKeep}
        </Button>
      </div>
    </div>
  )
}

/** A question the assistant asked back, with options to tap and a field for an answer of one's own. */
function QuestionCard({
  asked,
  disabled,
  onAnswer,
}: {
  asked: AssistantQuestion
  disabled: boolean
  onAnswer: (answer: string) => void
}) {
  const q = useT().assistant.question
  const [chosen, setChosen] = useState<string[]>([])
  const [own, setOwn] = useState('')
  const ownId = useId()
  if (asked.state !== 'open') {
    return (
      <div className="grid gap-1 rounded-md border border-border p-3 text-sm">
        <p>{asked.question}</p>
        <p className="text-muted-foreground">
          {asked.state === 'answered'
            ? q.answered(asked.answer ?? '')
            : q.skipped}
        </p>
      </div>
    )
  }
  const sendOwn = () => {
    if (own.trim() !== '') {
      onAnswer(own.trim())
    }
  }
  return (
    <div
      role="group"
      aria-label={asked.question}
      data-slot="assistant-question"
      className="grid gap-2 rounded-md border border-border p-3"
    >
      <p className="text-sm font-medium">{asked.question}</p>
      <div className="grid gap-1.5">
        {asked.options.map((option, index) => {
          const recommended = asked.recommended === index
          const label = (
            <span className="grid text-left">
              <span className="flex flex-wrap items-center gap-1.5">
                {option.label}
                {recommended && (
                  <span className="rounded-sm bg-primary/10 px-1 text-[0.6875rem] font-medium text-primary">
                    {q.recommended}
                  </span>
                )}
              </span>
              {option.description !== undefined && (
                <span className="text-xs font-normal text-muted-foreground">
                  {option.description}
                </span>
              )}
            </span>
          )
          return asked.multiple ? (
            <label
              key={option.label}
              className="flex cursor-pointer items-start gap-2 rounded-md border border-border px-2.5 py-1.5 text-sm has-[:checked]:border-primary"
            >
              <input
                type="checkbox"
                className="mt-0.5"
                disabled={disabled}
                checked={chosen.includes(option.label)}
                onChange={(event) =>
                  setChosen((now) =>
                    event.target.checked
                      ? [...now, option.label]
                      : now.filter((one) => one !== option.label),
                  )
                }
              />
              {label}
            </label>
          ) : (
            <Button
              key={option.label}
              type="button"
              variant={recommended ? 'default' : 'outline'}
              size="sm"
              className="h-auto justify-start py-1.5 whitespace-normal"
              disabled={disabled}
              onClick={() => onAnswer(option.label)}
            >
              {label}
            </Button>
          )
        })}
        {asked.multiple && (
          <Button
            type="button"
            size="sm"
            className="justify-self-start"
            disabled={disabled || chosen.length === 0}
            onClick={() =>
              onAnswer(
                asked.options
                  .map((option) => option.label)
                  .filter((label) => chosen.includes(label))
                  .join(', '),
              )
            }
          >
            {q.choose}
          </Button>
        )}
      </div>
      <form
        className="flex gap-1.5"
        onSubmit={(event) => {
          event.preventDefault()
          sendOwn()
        }}
      >
        <label htmlFor={ownId} className="sr-only">
          {q.own}
        </label>
        <input
          id={ownId}
          value={own}
          placeholder={q.own}
          disabled={disabled}
          maxLength={ASK_LENGTH}
          className="h-8 min-w-0 flex-1 rounded-md border border-input bg-transparent px-2 text-sm focus-ring"
          onChange={(event) => setOwn(event.target.value)}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={disabled || own.trim() === ''}
        >
          {q.send}
        </Button>
      </form>
    </div>
  )
}

/** "Today", "Yesterday" or the date of a day in the conversation. */
function dayName(at: string): string {
  const a = currentMessages().assistant
  const day = dayOf(at)
  const now = new Date()
  if (day === dayOf(now.toISOString())) {
    return a.today
  }
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  return day === dayOf(yesterday.toISOString()) ? a.yesterday : formatDate(at)
}

/** When a turn was sent or answered: the time, with the whole date and time on hover and for screen readers. */
function TurnTime({ at, className }: { at?: string; className?: string }) {
  if (at === undefined) {
    return null
  }
  return (
    <time
      dateTime={at}
      title={formatDateTime(at)}
      data-slot="assistant-time"
      className={cn('px-1 text-[0.6875rem] text-muted-foreground', className)}
    >
      <span aria-hidden>{formatTime(at)}</span>
      <span className="sr-only">{formatDateTime(at)}</span>
    </time>
  )
}

const STARTER_ICONS: Record<StarterId, string> = {
  abilities: mdiHelpCircleOutline,
  retro: mdiViewColumnOutline,
  brainstorm: mdiLightbulbOutline,
  mindMap: mdiSitemapOutline,
  tidy: mdiBroom,
  summaryNote: mdiNoteTextOutline,
  selectionSort: mdiSort,
  selectionMindMap: mdiSitemapOutline,
}

const ABILITY_ICONS: Record<(typeof ABILITIES)[number], string> = {
  create: mdiPlusBoxMultipleOutline,
  draw: mdiDraw,
  format: mdiPaletteOutline,
  tidy: mdiBroom,
  summarise: mdiFormatListChecks,
  questions: mdiChatQuestionOutline,
  workshop: mdiTimerOutline,
}

/** The greeting and the cards of an empty panel (#362). */
function Starters({
  greeting,
  starters,
  disabled,
  onStart,
}: {
  greeting: string
  starters: readonly Starter[]
  disabled: boolean
  onStart: (starter: Starter) => void
}) {
  const a = useT().assistant
  return (
    <div
      data-slot="assistant-starters"
      className="@container my-auto grid gap-3 py-2"
    >
      <p className="flex items-center gap-2 text-sm font-medium">
        <Icon path={mdiCreationOutline} className="size-5 text-primary" />
        {greeting}
      </p>
      <ul className="grid gap-2 @[22rem]:grid-cols-2">
        {starters.map((starter) => {
          const item = a.starters.items[starter.id]
          return (
            <li key={starter.id}>
              <button
                type="button"
                data-starter={starter.id}
                disabled={starter.does !== 'show' && disabled}
                className="flex h-full w-full items-start gap-2.5 rounded-lg border border-border bg-background p-2.5 text-left shadow-xs outline-none hover:bg-accent focus-ring disabled:opacity-50"
                onClick={() => onStart(starter)}
              >
                <Icon
                  path={STARTER_ICONS[starter.id]}
                  className="mt-0.5 size-5 shrink-0 text-primary"
                />
                <span className="grid min-w-0 gap-0.5">
                  <span className="text-sm font-medium break-words">
                    {item.title}
                  </span>
                  <span className="text-xs break-words text-muted-foreground">
                    {item.line}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** "What can you do?", answered from a fixed overview without asking the model. */
function Abilities({
  onBack,
  onExample,
}: {
  onBack: () => void
  onExample: (example: string) => void
}) {
  const a = useT().assistant
  return (
    <div data-slot="assistant-abilities" className="grid gap-3 py-2">
      <div className="flex items-center gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={a.abilities.back}
          title={a.abilities.back}
          onClick={onBack}
        >
          <Icon path={mdiArrowLeft} className="size-5" />
        </Button>
        <h3 className="text-sm font-semibold">{a.abilities.title}</h3>
      </div>
      <p className="text-xs text-muted-foreground">{a.abilities.intro}</p>
      <ul className="grid gap-3">
        {ABILITIES.map((part) => {
          const ability = a.abilities.parts[part]
          return (
            <li key={part} className="flex gap-2.5">
              <Icon
                path={ABILITY_ICONS[part]}
                className="mt-0.5 size-5 shrink-0 text-primary"
              />
              <div className="grid min-w-0 justify-items-start gap-1">
                <span className="text-sm font-medium">{ability.title}</span>
                <span className="text-xs text-muted-foreground">
                  {ability.text}
                </span>
                <button
                  type="button"
                  data-ability={part}
                  className="rounded-full border border-border px-2.5 py-0.5 text-left text-xs outline-none hover:bg-accent focus-ring"
                  onClick={() => onExample(ability.example)}
                >
                  {ability.example}
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

/** "Save as PDF" below a results document (#360), with or without a picture of the board. */
function SaveResults({
  text,
  at,
  onFailure,
}: {
  text: string
  at: string | undefined
  onFailure: (failure: string) => void
}) {
  const { store } = useBoard()
  const a = useT().assistant.results
  const [withBoard, setWithBoard] = useState(false)
  const [saving, setSaving] = useState(false)
  const switchId = useId()
  return (
    <div
      data-slot="assistant-results"
      className="flex w-full flex-wrap items-center gap-x-3 gap-y-1.5"
    >
      <Button
        type="button"
        size="sm"
        disabled={saving}
        onClick={() => {
          setSaving(true)
          printResults(store, text, {
            meta: a.meta(
              store.name,
              formatDate(at ?? new Date().toISOString()),
            ),
            fallbackTitle: a.fallbackTitle(store.name),
            picture: withBoard ? a.boardHeading : undefined,
          })
            .catch(() => onFailure(a.failed))
            .finally(() => setSaving(false))
        }}
      >
        <Icon path={mdiFilePdfBox} className="size-4" />
        {a.save}
      </Button>
      {store.size > 0 && (
        <span className="flex items-center gap-1.5 text-xs">
          <Switch
            id={switchId}
            checked={withBoard}
            onCheckedChange={setWithBoard}
          />
          <label htmlFor={switchId}>{a.withBoard}</label>
        </span>
      )}
    </div>
  )
}
