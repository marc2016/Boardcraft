import { useT } from '@/i18n/LanguageContext'
import {
  mdiArrowDown,
  mdiChatOutline,
  mdiClose,
  mdiDeleteOutline,
} from '@mdi/js'
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type FormEvent,
} from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/Icon'
import { dateFormat } from '@/lib/format'
import { cn } from '@/lib/utils'
import { PanelGrip, PanelResizer } from './PanelControls'
import { useFloatingPanel } from './useFloatingPanel'

import { useBoard } from './BoardContext'
import {
  badge,
  CHAT_LENGTH,
  chatParts,
  continues,
  isMine,
  type ChatMessage,
} from './chat'
import { Island } from './Island'

/** The time of a message; the date too when it was not today. */
function when(at: number): string {
  const today = new Date().toDateString() === new Date(at).toDateString()
  return dateFormat(
    today
      ? { timeStyle: 'short' }
      : { dateStyle: 'medium', timeStyle: 'short' },
  ).format(at)
}

/** Closer to the bottom than this counts as being at the bottom. */
const AT_THE_BOTTOM = 48

/** The button in the people island that opens and closes the chat, with the count of unread messages. */
export function ChatButton() {
  const t = useT()
  const { store } = useBoard()
  const unread = store.chatOpen ? 0 : store.chatUnread
  const label = unread > 0 ? t.chat.unread(unread) : t.chat.button
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="relative"
      aria-label={label}
      title={label}
      aria-pressed={store.chatOpen}
      aria-controls="board-chat"
      data-slot="chat-button"
      onClick={() => store.showChat(!store.chatOpen)}
    >
      <Icon path={mdiChatOutline} className="size-5" />
      {unread > 0 && (
        <span
          aria-hidden="true"
          data-slot="chat-unread"
          className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-primary px-1 text-[0.625rem] leading-4 font-semibold text-primary-foreground"
        >
          {badge(unread)}
        </span>
      )}
    </Button>
  )
}

/**
 * The chat of the board, in a panel that slides in from the right edge; on a
 * phone it covers the board. Everybody on the board reads and writes, guests
 * too. It stays in the page once opened, so that it can slide out again.
 */
export function ChatPanel({ className }: { className?: string }) {
  const { store } = useBoard()
  const [shown, setShown] = useState(store.chatOpen)
  if (store.chatOpen && !shown) {
    setShown(true)
  }
  if (!shown) {
    return null
  }
  return <Chat open={store.chatOpen} className={className} />
}

function Chat({ open, className }: { open: boolean; className?: string }) {
  const t = useT()
  const { store, sync } = useBoard()
  const messages = store.chatMessages
  const [text, setText] = useState('')
  const [atTheBottom, setAtTheBottom] = useState(true)
  const [missed, setMissed] = useState(false)
  const field = useRef<HTMLTextAreaElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const headingId = useId()
  const frame = useRef<HTMLDivElement>(null)
  const floating = useFloatingPanel('chat', frame)
  const fieldId = useId()
  // What the list showed before it changed: to keep the view when older messages come in above.
  const before = useRef({ first: '', last: '', height: 0 })

  useEffect(() => {
    if (open) {
      field.current?.focus()
    }
  }, [open])

  useLayoutEffect(() => {
    const element = list.current
    if (element === null) {
      return
    }
    const first = messages[0]?.id ?? ''
    const last = messages.at(-1)?.id ?? ''
    const was = before.current
    if (first !== was.first && last === was.last && was.height > 0) {
      // Older messages above: the ones in sight stay where they were.
      element.scrollTop += element.scrollHeight - was.height
    } else if (last !== was.last) {
      if (
        atTheBottom ||
        was.last === '' ||
        isMine(messages.at(-1)!, store.me)
      ) {
        element.scrollTop = element.scrollHeight
      } else {
        setMissed(true)
      }
    }
    before.current = { first, last, height: element.scrollHeight }
  }, [messages, atTheBottom, store.me])

  useEffect(() => {
    if (open && list.current !== null) {
      list.current.scrollTop = list.current.scrollHeight
    }
  }, [open])

  function close() {
    store.showChat(false)
    document.querySelector<HTMLElement>('[data-slot="chat-button"]')?.focus()
  }

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const written = text.trim()
    if (written === '') {
      return
    }
    if (sync?.chat(written)) {
      setText('')
    }
  }

  function scrolled() {
    const element = list.current
    if (element === null) {
      return
    }
    const bottom =
      element.scrollHeight - element.scrollTop - element.clientHeight <
      AT_THE_BOTTOM
    setAtTheBottom(bottom)
    if (bottom) {
      setMissed(false)
    }
    if (element.scrollTop < AT_THE_BOTTOM) {
      sync?.chatMore()
    }
  }

  const deletable = (message: ChatMessage) =>
    isMine(message, store.me) || store.role === 'owner'

  return (
    <Island
      id="board-chat"
      role="complementary"
      aria-labelledby={headingId}
      aria-hidden={!open}
      inert={!open}
      data-slot="chat-panel"
      ref={frame}
      style={floating.style}
      data-open={open ? '' : undefined}
      className={cn(
        'h-[min(36rem,calc(100dvh-10rem))] w-80 max-w-[calc(100vw-1.5rem)] flex-col items-stretch gap-2 p-3',
        'transition-[translate,visibility] duration-300 ease-out motion-reduce:transition-none',
        // On a phone the chat covers the board.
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
            {t.chat.title}
          </h2>
        </div>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t.chat.close}
          title={t.chat.close}
          onClick={close}
        >
          <Icon path={mdiClose} className="size-5" />
        </Button>
      </div>
      <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={list}
          role="log"
          aria-label={t.chat.log}
          tabIndex={0}
          className="-mx-1 flex min-h-0 flex-1 flex-col overflow-y-auto px-1 outline-none focus-ring"
          onScroll={scrolled}
        >
          {store.chatLoading && (
            <p
              role="status"
              className="py-1 text-center text-xs text-muted-foreground"
            >
              {t.chat.older}
            </p>
          )}
          {messages.length === 0 && !store.chatLoading ? (
            <p className="m-auto text-sm text-muted-foreground">
              {t.chat.none}
            </p>
          ) : (
            <ol className="mt-auto grid">
              {messages.map((message, index) => {
                const grouped = continues(message, messages[index - 1])
                const mine = isMine(message, store.me)
                const name = mine
                  ? t.chat.you
                  : message.guest
                    ? `${message.name} (${t.guests.tag})`
                    : message.name
                return (
                  <li
                    key={message.id}
                    data-chat-message={message.id}
                    className={cn('group grid gap-0.5', !grouped && 'mt-3')}
                  >
                    {!grouped && (
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="truncate text-sm font-medium">
                          {name}
                        </span>
                        <time
                          dateTime={new Date(message.at).toISOString()}
                          className="shrink-0 text-xs text-muted-foreground"
                        >
                          {when(message.at)}
                        </time>
                      </div>
                    )}
                    <div className="flex items-start gap-1">
                      <p className="min-w-0 flex-1 text-sm break-words whitespace-pre-wrap">
                        {grouped && <span className="sr-only">{name}: </span>}
                        {chatParts(message.text).map((part, at) =>
                          part.href !== undefined ? (
                            <a
                              key={at}
                              href={part.href}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary underline underline-offset-2"
                            >
                              {part.text}
                            </a>
                          ) : (
                            part.text
                          ),
                        )}
                      </p>
                      {deletable(message) && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="-my-1 size-7 shrink-0 opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100"
                          aria-label={t.chat.deleteBy(name)}
                          title={t.chat.delete}
                          onClick={() => sync?.unchat(message.id)}
                        >
                          <Icon path={mdiDeleteOutline} className="size-4" />
                        </Button>
                      )}
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </div>
        {missed && (
          <Button
            type="button"
            size="sm"
            className="absolute bottom-2 left-1/2 -translate-x-1/2 shadow-md"
            onClick={() => {
              const element = list.current
              if (element !== null) {
                element.scrollTop = element.scrollHeight
              }
              setMissed(false)
            }}
          >
            <Icon path={mdiArrowDown} />
            {t.chat.newMessages}
          </Button>
        )}
      </div>
      <form className="grid gap-2" onSubmit={submit}>
        <label htmlFor={fieldId} className="sr-only">
          {t.chat.write}
        </label>
        <textarea
          ref={field}
          id={fieldId}
          rows={2}
          maxLength={CHAT_LENGTH}
          value={text}
          placeholder={t.chat.placeholder}
          aria-describedby={`${fieldId}-hint`}
          className="w-full resize-none rounded-md border border-input bg-field px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-ring"
          onChange={(event) => setText(event.target.value)}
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
        <div className="flex items-center justify-between gap-2">
          <span
            id={`${fieldId}-hint`}
            className="text-xs text-muted-foreground max-md:hidden"
          >
            {t.chat.hint}
          </span>
          <Button
            type="submit"
            size="sm"
            className="ml-auto"
            disabled={text.trim() === ''}
          >
            {t.chat.send}
          </Button>
        </div>
      </form>
    </Island>
  )
}
