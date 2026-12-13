import { useT } from '@/i18n/LanguageContext'
import { mdiClose, mdiDeleteOutline } from '@mdi/js'
import { useEffect, useId, useRef, useState, type FormEvent } from 'react'

import { Button } from '@/components/ui/button'
import { Icon } from '@/components/Icon'
import { cn } from '@/lib/utils'

import { useBoard } from './BoardContext'
import { canComment, COMMENT_LENGTH, type BoardComment } from './comments'
import { Island } from './Island'

const WHEN = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
})

/**
 * The comments of one element, at the right edge of the board screen: who
 * wrote what and when, a field to write another, and for one's own comments
 * (and every comment, for the owner) a button to delete it. Every member may
 * comment, viewers too.
 */
export function CommentsPanel({ className }: { className?: string }) {
  const { store, sync } = useBoard()
  const id = store.commentsOf
  const element = id === null ? undefined : store.get(id)

  // The panel closes when its element leaves the board.
  useEffect(() => {
    if (id !== null && !canComment(element)) {
      store.showComments(null)
    }
  }, [id, element, store])

  if (id === null || !canComment(element) || store.isGuest) {
    return null
  }
  return (
    <CommentsOf
      key={id}
      element={id}
      className={className}
      onClose={() => store.showComments(null)}
      onWrite={(text) => sync?.comment(id, text) ?? false}
      onDelete={(comment) => sync?.uncomment(comment)}
    />
  )
}

function CommentsOf({
  element,
  className,
  onClose,
  onWrite,
  onDelete,
}: {
  element: string
  className?: string
  onClose: () => void
  onWrite: (text: string) => boolean
  onDelete: (id: string) => void
}) {
  const t = useT()
  const { store } = useBoard()
  const comments = store.commentsOn(element)
  const [text, setText] = useState('')
  const field = useRef<HTMLTextAreaElement>(null)
  const list = useRef<HTMLOListElement>(null)
  const headingId = useId()
  const fieldId = useId()

  useEffect(() => {
    field.current?.focus()
  }, [])
  // The newest comment is in sight.
  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView?.({ block: 'nearest' })
  }, [comments.length])

  function submit(event?: FormEvent) {
    event?.preventDefault()
    const written = text.trim()
    if (written === '') {
      return
    }
    if (onWrite(written)) {
      setText('')
    }
  }

  const mine = (comment: BoardComment) =>
    comment.accountId === store.me?.accountId || store.role === 'owner'

  return (
    <Island
      role="complementary"
      aria-labelledby={headingId}
      data-slot="comments-panel"
      className={cn(
        'max-h-[min(32rem,calc(100dvh-10rem))] w-80 max-w-[calc(100vw-1.5rem)] flex-col items-stretch gap-2 p-3',
        className,
      )}
      onKeyDown={(event) => {
        if (event.key === 'Escape') {
          event.stopPropagation()
          onClose()
        }
      }}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-sm font-semibold">
          {t.board.commentsPanel.title}
        </h2>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t.board.commentsPanel.close}
          title={t.board.commentsPanel.close}
          onClick={onClose}
        >
          <Icon path={mdiClose} className="size-5" />
        </Button>
      </div>
      {comments.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          {t.board.commentsPanel.none}
        </p>
      ) : (
        <ol ref={list} className="-mx-1 grid gap-3 overflow-y-auto px-1">
          {comments.map((comment) => (
            <li
              key={comment.id}
              data-comment={comment.id}
              className="grid gap-0.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="truncate text-sm font-medium">
                  {comment.name}
                </span>
                <span className="flex shrink-0 items-center gap-1">
                  <time
                    dateTime={new Date(comment.at).toISOString()}
                    className="text-xs text-muted-foreground"
                  >
                    {WHEN.format(comment.at)}
                  </time>
                  {mine(comment) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      aria-label={t.board.commentsPanel.deleteBy(comment.name)}
                      title={t.board.commentsPanel.delete}
                      onClick={() => onDelete(comment.id)}
                    >
                      <Icon path={mdiDeleteOutline} className="size-4" />
                    </Button>
                  )}
                </span>
              </div>
              <p className="text-sm break-words whitespace-pre-wrap">
                {comment.text}
              </p>
            </li>
          ))}
        </ol>
      )}
      <form className="grid gap-2" onSubmit={submit}>
        <label htmlFor={fieldId} className="sr-only">
          {t.board.commentsPanel.write}
        </label>
        <textarea
          ref={field}
          id={fieldId}
          rows={2}
          maxLength={COMMENT_LENGTH}
          value={text}
          placeholder={t.board.commentsPanel.placeholder}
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
            className="text-xs text-muted-foreground"
          >
            Enter sends, Shift+Enter makes a new line.
          </span>
          <Button type="submit" size="sm" disabled={text.trim() === ''}>
            {t.board.commentsPanel.send}
          </Button>
        </div>
      </form>
    </Island>
  )
}
