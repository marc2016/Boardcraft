import type { Messages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'
import { useEffect, useRef, useState } from 'react'
import { useParams } from 'react-router'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  ApiError,
  fetchGuestInbox,
  sendGuestNote,
  type GuestInbox,
} from '@/lib/api'
import { cn } from '@/lib/utils'
import {
  COLOR_NAMES,
  GUEST_NAME_MAX,
  NOTE_COLORS,
  type NoteColor,
} from '@/whiteboard/model'

/** The longest note a guest can send; the server takes no more. */
export const GUEST_NOTE_MAX = 500

const DEVICE_KEY = 'boardcraft.guest.device'
const NAME_KEY = 'boardcraft.guest.name'

type State =
  | { status: 'loading' }
  | { status: 'closed' }
  | { status: 'failed' }
  | { status: 'ready'; inbox: GuestInbox }

/**
 * The page behind the QR code of a note inbox: a stack of sticky notes on the
 * phone of somebody who needs no account. They write a note and send it; it
 * lands in the inbox on the board. Nothing else of the board is shown.
 */
export default function GuestInboxPage() {
  const t = useT()
  const { token = '' } = useParams()
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    fetchGuestInbox(token, controller.signal)
      .then((inbox) => setState({ status: 'ready', inbox }))
      .catch((failure: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setState(
          failure instanceof ApiError && failure.status === 404
            ? { status: 'closed' }
            : { status: 'failed' },
        )
      })
    return () => controller.abort()
  }, [token])

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-5 bg-gray-50 px-5 py-6 text-gray-900">
      {state.status === 'loading' && (
        <p className="m-auto text-sm text-gray-500">{t.common.loading}</p>
      )}
      {state.status === 'closed' && (
        <div className="m-auto text-center">
          <h1 className="text-xl font-semibold">{t.guest.closed}</h1>
          <p className="mt-2 text-sm text-gray-600">{t.guest.closedHint}</p>
        </div>
      )}
      {state.status === 'failed' && (
        <div className="m-auto text-center" role="alert">
          <h1 className="text-xl font-semibold">{t.guest.offline}</h1>
          <p className="mt-2 text-sm text-gray-600">{t.guest.offlineHint}</p>
        </div>
      )}
      {state.status === 'ready' && (
        <Stack
          token={token}
          inbox={state.inbox}
          onClosed={() => setState({ status: 'closed' })}
        />
      )}
    </main>
  )
}

function Stack({
  token,
  inbox,
  onClosed,
}: {
  token: string
  inbox: GuestInbox
  onClosed: () => void
}) {
  const t = useT()
  const [name, setName] = useState<string | null>(() => readName())
  const [color, setColor] = useState<NoteColor>('yellow')
  const [text, setText] = useState('')
  const [sent, setSent] = useState(0)
  const [sending, setSending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [closed, setClosed] = useState(false)
  const note = useRef<HTMLDivElement>(null)
  const field = useRef<HTMLTextAreaElement>(null)

  async function send() {
    if (text.trim() === '' || sending) {
      return
    }
    setSending(true)
    setProblem(null)
    try {
      await sendGuestNote(token, {
        text,
        color,
        name: name ?? undefined,
        device: deviceId(),
      })
      flyAway(note.current)
      setText('')
      setSent((count) => count + 1)
      field.current?.focus()
    } catch (failure) {
      // The text stays on the note, so that nothing written is lost.
      setProblem(problemOf(t, failure))
      setClosed(failure instanceof ApiError && failure.code === 'closed')
    } finally {
      setSending(false)
    }
  }

  if (name === null) {
    return (
      <>
        <Heading inbox={inbox} />
        <NameForm
          onDone={(chosen) => {
            storeName(chosen)
            setName(chosen)
          }}
        />
      </>
    )
  }

  return (
    <>
      <Heading inbox={inbox} />
      <p className="text-sm text-gray-600">
        {t.guest.sendingAs(name)}{' '}
        <button
          type="button"
          className="font-medium text-gray-900 underline underline-offset-2"
          onClick={() => setName(null)}
        >
          {t.guest.change}
        </button>
      </p>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        <div className="relative mx-auto aspect-square w-full max-w-80">
          {/* The notes below the top one, a little turned, make the stack. */}
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-2 translate-y-3 rotate-3 rounded-md shadow-sm"
            style={{ background: NOTE_COLORS[color] }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 translate-x-1 translate-y-1.5 -rotate-2 rounded-md shadow-sm"
            style={{ background: NOTE_COLORS[color] }}
          />
          <div
            ref={note}
            data-slot="guest-note"
            className="absolute inset-0 flex flex-col rounded-md p-4 shadow-md"
            style={{ background: NOTE_COLORS[color] }}
          >
            <label htmlFor="guest-note-text" className="sr-only">
              {t.guest.note}
            </label>
            <textarea
              ref={field}
              id="guest-note-text"
              value={text}
              maxLength={GUEST_NOTE_MAX}
              placeholder={t.guest.placeholder}
              className="min-h-0 flex-1 resize-none border-0 bg-transparent text-center text-lg leading-snug text-gray-900 outline-none placeholder:text-gray-600/70"
              onChange={(event) => setText(event.target.value)}
            />
            <span
              data-slot="guest-note-count"
              className="self-end text-xs text-gray-600 tabular-nums"
            >
              {text.length}/{GUEST_NOTE_MAX}
            </span>
          </div>
        </div>
        <fieldset className="flex justify-center gap-3">
          <legend className="sr-only">{t.board.bar.colour}</legend>
          {(Object.keys(NOTE_COLORS) as NoteColor[]).map((option) => (
            <button
              key={option}
              type="button"
              aria-label={COLOR_NAMES[option]}
              aria-pressed={option === color}
              className={cn(
                'size-9 rounded-full border border-black/10 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
                option === color && 'ring-2 ring-gray-900 ring-offset-2',
              )}
              style={{ background: NOTE_COLORS[option] }}
              onClick={() => setColor(option)}
            />
          ))}
        </fieldset>
        {problem !== null && (
          <p
            role="alert"
            data-slot="guest-problem"
            className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {problem}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          disabled={text.trim() === '' || sending}
        >
          {sending ? t.guest.sending : t.guest.send}
        </Button>
        <p
          aria-live="polite"
          data-slot="guest-sent"
          className="text-center text-sm text-gray-600"
        >
          {t.guest.sent(sent)}
        </p>
      </form>
      {closed && (
        <Button variant="outline" onClick={onClosed}>
          {t.guest.done}
        </Button>
      )}
    </>
  )
}

function Heading({ inbox }: { inbox: GuestInbox }) {
  const t = useT()
  return (
    <header>
      <p className="text-sm font-medium text-gray-500">{inbox.board}</p>
      <h1 className="text-2xl font-semibold">
        {inbox.label || t.board.inboxLabel}
      </h1>
    </header>
  )
}

function NameForm({ onDone }: { onDone: (name: string) => void }) {
  const t = useT()
  const [value, setValue] = useState(() => localStorage.getItem(NAME_KEY) ?? '')
  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(event) => {
        event.preventDefault()
        onDone(value.trim())
      }}
    >
      <label htmlFor="guest-name" className="text-sm font-medium">
        {t.guest.name}
      </label>
      <Input
        id="guest-name"
        value={value}
        maxLength={GUEST_NAME_MAX}
        autoComplete="given-name"
        onChange={(event) =>
          setValue(event.target.value.replace(/[\r\n]/g, ''))
        }
      />
      <div className="flex gap-2">
        <Button type="submit" className="flex-1">
          {t.guest.continue}
        </Button>
        <Button type="button" variant="outline" onClick={() => onDone('')}>
          {t.guest.skip}
        </Button>
      </div>
    </form>
  )
}

/** The note leaves the stack upward, unless the person prefers less motion. */
function flyAway(note: HTMLElement | null) {
  if (
    note === null ||
    typeof note.animate !== 'function' ||
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  ) {
    return
  }
  const copy = note.cloneNode(true) as HTMLElement
  copy.removeAttribute('data-slot')
  copy.setAttribute('aria-hidden', 'true')
  // A copied field starts empty: it takes the text that leaves with it.
  const from = note.querySelector('textarea')
  const to = copy.querySelector('textarea')
  if (from !== null && to !== null) {
    to.value = from.value
  }
  note.parentElement?.appendChild(copy)
  const flight = copy.animate(
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(-120%) rotate(-8deg)', opacity: 0 },
    ],
    { duration: 450, easing: 'cubic-bezier(0.4, 0, 1, 1)' },
  )
  flight.onfinish = () => copy.remove()
  flight.oncancel = () => copy.remove()
}

function problemOf(t: Messages, failure: unknown): string {
  const problems = t.guest.problems
  if (!(failure instanceof ApiError)) {
    return problems.failed
  }
  switch (failure.code) {
    case 'closed':
      return problems.closed
    case 'too_fast':
      return problems.tooFast(failure.retryAfterSeconds ?? 10)
    case 'inbox_full':
      return problems.inboxFull
    case 'board_full':
      return problems.boardFull
    case 'unreachable':
      return problems.unreachable
    default:
      return problems.failed
  }
}

/** The name chosen on this device: a name, '' for none, or null if not asked yet. */
function readName(): string | null {
  try {
    return localStorage.getItem(NAME_KEY)
  } catch {
    return null
  }
}

function storeName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    // Without storage the name is asked again next time.
  }
}

/** A random id this device keeps, so that the server can count its notes. */
function deviceId(): string {
  try {
    let id = localStorage.getItem(DEVICE_KEY)
    if (id === null) {
      id = crypto.randomUUID()
      localStorage.setItem(DEVICE_KEY, id)
    }
    return id
  } catch {
    return 'no-storage'
  }
}
