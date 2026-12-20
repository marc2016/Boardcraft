import { mdiDragVertical } from '@mdi/js'
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react'

import { useT } from '@/i18n/LanguageContext'

import { useBoard } from './BoardContext'
import {
  MAX_RANKING_ENTRIES,
  MAX_RANKING_TEXT,
  MAX_RANKING_TITLE,
  TEXT_COLOR,
  newId,
  type RankingElement,
} from './model'
import {
  dropIndexAt,
  RANKING_AVERAGE_WIDTH,
  RANKING_PADDING,
  rankingLayout,
  type RankingLayout,
} from './ranking'
import { FONT_FAMILY, LINE_HEIGHT } from './text'

/**
 * What lies over a ranking while it is open for writing (#391): a field for
 * the title and one for each entry, in the order of the shared list, each
 * with a handle to move it. As in the editor of to-do lists, everything lies
 * at the place of what it stands for, in the ranking's own units, scaled with
 * the view.
 */
export function RankingEditor({ onDone }: { onDone: () => void }) {
  const { store } = useBoard()
  const editing = store.editing !== null ? store.get(store.editing) : undefined
  if (editing?.type === 'ranking') {
    return <Editor key={editing.id} ranking={editing} onDone={onDone} />
  }
  return null
}

interface FocusRequest {
  /** An entry's id, or `title`. */
  target: string
  caret: 'start' | 'end' | number
}

function Frame({
  ranking,
  layout,
  children,
  label,
}: {
  ranking: RankingElement
  layout: RankingLayout
  children: React.ReactNode
  label: string
}) {
  const { store } = useBoard()
  const origin = store.toScreen({ x: ranking.data.x, y: ranking.data.y })
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="ranking-overlay"
      className="pointer-events-none absolute top-0 left-0"
      style={{
        transform: `translate(${origin.x}px, ${origin.y}px) scale(${store.view.zoom})`,
        transformOrigin: '0 0',
        width: ranking.data.w,
        height: layout.h,
      }}
    >
      {children}
    </div>
  )
}

function Editor({
  ranking,
  onDone,
}: {
  ranking: RankingElement
  onDone: () => void
}) {
  const t = useT()
  const words = t.board.ranking
  const { store } = useBoard()
  const layout = rankingLayout(ranking.data, 'shared')
  const fields = useRef(new Map<string, HTMLTextAreaElement>())
  const focusRequest = useRef<FocusRequest | null>({
    target: store.todoFocus ?? ranking.data.entries.at(-1)?.id ?? 'title',
    caret: 'end',
  })
  /** The text an entry had when typing into it began, by entry: one step in the history when it is left. */
  const typingFrom = useRef(new Map<string, string>())
  const [drag, setDrag] = useState<{
    entry: string
    to: number
    pointer: number
  } | null>(null)

  useLayoutEffect(() => {
    const request = focusRequest.current
    if (request === null) {
      return
    }
    const field = fields.current.get(request.target)
    if (field === undefined) {
      return
    }
    focusRequest.current = null
    field.focus({ preventScroll: true })
    const at =
      request.caret === 'start'
        ? 0
        : request.caret === 'end'
          ? field.value.length
          : request.caret
    field.setSelectionRange(at, at)
  })

  // What was typed into an entry becomes one step once the ranking is closed.
  const finish = useRef<(entry: string) => void>(() => {})
  useEffect(() => {
    finish.current = finishTyping
  })
  useEffect(() => {
    const typing = typingFrom.current
    return () => {
      for (const entry of [...typing.keys()]) {
        finish.current(entry)
      }
    }
  }, [])

  function current(): RankingElement | undefined {
    const now = store.get(ranking.id)
    return now?.type === 'ranking' ? now : undefined
  }

  /** Makes what was typed into an entry since it was entered one step. */
  function finishTyping(entry: string) {
    const from = typingFrom.current.get(entry)
    typingFrom.current.delete(entry)
    const text = current()?.data.entries.find(
      (candidate) => candidate.id === entry,
    )?.text
    if (from === undefined || text === undefined || text === from) {
      return
    }
    store.recordRanking(
      ranking.id,
      { op: 'text', entry, text },
      { op: 'text', entry, text: from },
    )
  }

  function focus(target: string, caret: FocusRequest['caret']) {
    focusRequest.current = { target, caret }
    const field = fields.current.get(target)
    if (field !== undefined) {
      focusRequest.current = null
      field.focus({ preventScroll: true })
      const at =
        caret === 'start' ? 0 : caret === 'end' ? field.value.length : caret
      field.setSelectionRange(at, at)
    }
  }

  function close() {
    store.stopEditing()
    onDone()
  }

  function onEntryKey(
    event: KeyboardEvent<HTMLTextAreaElement>,
    entry: string,
  ) {
    const field = event.currentTarget
    const now = current()
    if (now === undefined) {
      return
    }
    const entries = now.data.entries
    const index = entries.findIndex((candidate) => candidate.id === entry)
    const oneLine = (layout.rows[index]?.lines.length ?? 1) <= 1
    const atStart =
      oneLine || (field.selectionStart === 0 && field.selectionEnd === 0)
    const atEnd = oneLine || field.selectionStart === field.value.length
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      if (entries.length >= MAX_RANKING_ENTRIES) {
        store.announce(words.full(MAX_RANKING_ENTRIES))
        return
      }
      const id = newId()
      const caret = field.selectionStart
      const text = field.value
      if (caret < text.length) {
        // Enter in the middle splits the entry at the cursor.
        store.changeRanking(
          ranking.id,
          { op: 'text', entry, text: text.slice(0, caret) },
          false,
        )
      }
      finishTyping(entry)
      store.changeRanking(ranking.id, {
        op: 'add',
        entry: { id, text: caret < text.length ? text.slice(caret) : '' },
        after: entry,
      })
      focus(id, 'start')
    } else if (event.key === 'Backspace' && field.value === '') {
      event.preventDefault()
      if (entries.length <= 1) {
        return
      }
      finishTyping(entry)
      const next = entries[index - 1] ?? entries[index + 1]
      store.changeRanking(ranking.id, { op: 'remove', entry })
      if (next !== undefined) {
        focus(next.id, index > 0 ? 'end' : 'start')
      }
    } else if (
      event.altKey &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    ) {
      event.preventDefault()
      const caret = field.selectionStart
      if (event.key === 'ArrowUp' && index > 0) {
        store.changeRanking(ranking.id, {
          op: 'move',
          entry,
          after: index > 1 ? entries[index - 2].id : null,
        })
        store.announce(words.moved(field.value.trim(), index))
      } else if (event.key === 'ArrowDown' && index < entries.length - 1) {
        store.changeRanking(ranking.id, {
          op: 'move',
          entry,
          after: entries[index + 1].id,
        })
        store.announce(words.moved(field.value.trim(), index + 2))
      }
      focus(entry, caret)
    } else if (event.key === 'ArrowUp' && atStart) {
      event.preventDefault()
      focus(index > 0 ? entries[index - 1].id : 'title', 'end')
    } else if (
      event.key === 'ArrowDown' &&
      atEnd &&
      index < entries.length - 1
    ) {
      event.preventDefault()
      focus(entries[index + 1].id, 'start')
    }
  }

  function onTitleKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (
      event.key === 'Enter' ||
      (event.key === 'ArrowDown' &&
        event.currentTarget.selectionStart === event.currentTarget.value.length)
    ) {
      event.preventDefault()
      const first = layout.rows[0]?.entry
      if (first !== undefined) {
        focus(first.id, 'start')
      } else if (event.key === 'Enter') {
        const id = newId()
        store.changeRanking(ranking.id, {
          op: 'add',
          entry: { id, text: '' },
          after: null,
        })
        focus(id, 'start')
      }
    }
  }

  function setTitle(title: string) {
    const now = current()
    if (now === undefined) {
      return
    }
    store.set({ ...now, data: { ...now.data, title } })
  }

  /** Leaves the editor when the focus goes somewhere else than one of its fields. */
  function onBlur(event: React.FocusEvent) {
    const next = event.relatedTarget as HTMLElement | null
    if (next?.closest('[data-slot="ranking-overlay"]') == null) {
      close()
    }
  }

  // ---- Moving an entry by its handle -------------------------------------------------

  /** Where the board's area starts on the page: pointer positions are relative to it. */
  function boardTop(): number {
    const overlay = fields.current
      .values()
      .next()
      .value?.closest('[data-slot="ranking-overlay"]')
    const area = overlay?.parentElement?.getBoundingClientRect()
    return area?.top ?? 0
  }

  function toAt(clientY: number): number {
    return dropIndexAt(
      layout,
      store.toBoard({ x: 0, y: clientY - boardTop() }).y,
    )
  }

  function onHandleDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    entry: string,
  ) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({ entry, to: toAt(event.clientY), pointer: event.pointerId })
  }

  function onHandleMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (drag === null || event.pointerId !== drag.pointer) {
      return
    }
    const to = toAt(event.clientY)
    if (to !== drag.to) {
      setDrag({ ...drag, to })
    }
  }

  function onHandleUp(event: ReactPointerEvent<HTMLButtonElement>) {
    if (drag === null || event.pointerId !== drag.pointer) {
      return
    }
    const shown = layout.rows.map((row) => row.entry)
    const from = shown.findIndex((entry) => entry.id === drag.entry)
    setDrag(null)
    if (from < 0 || drag.to === from || drag.to === from + 1) {
      return
    }
    const rest = shown.filter((entry) => entry.id !== drag.entry)
    const place = drag.to > from ? drag.to - 1 : drag.to
    store.changeRanking(ranking.id, {
      op: 'move',
      entry: drag.entry,
      after: place > 0 ? rest[place - 1].id : null,
    })
  }

  function onHandleKey(event: KeyboardEvent<HTMLButtonElement>, entry: string) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      fields.current.get(entry)?.dispatchEvent(
        new globalThis.KeyboardEvent('keydown', {
          key: event.key,
          altKey: true,
          bubbles: true,
        }),
      )
    }
  }

  const { x, y } = ranking.data
  const lineHeight = layout.lineHeight
  const fieldStyle = {
    fontFamily: FONT_FAMILY,
    fontSize: layout.fontSize,
    lineHeight: LINE_HEIGHT,
    color: TEXT_COLOR,
  }
  const titleWidth =
    (layout.chip?.box.x ?? x + ranking.data.w - RANKING_PADDING) -
    layout.titleX -
    (layout.chip === null ? 0 : 8)
  const label = words.label(ranking.data.title.trim())

  return (
    <Frame ranking={ranking} layout={layout} label={words.editing(label)}>
      <textarea
        ref={(field) => {
          if (field) fields.current.set('title', field)
          else fields.current.delete('title')
        }}
        aria-label={words.titleField}
        placeholder={t.board.editor.title}
        value={ranking.data.title}
        maxLength={MAX_RANKING_TITLE}
        spellCheck={false}
        rows={1}
        onFocus={() => store.begin()}
        onBlur={(event) => {
          store.commit()
          onBlur(event)
        }}
        onChange={(event) => setTitle(event.target.value.replace(/\n/g, ' '))}
        onKeyDown={onTitleKey}
        className="pointer-events-auto absolute m-0 resize-none overflow-hidden border-0 bg-transparent p-0 font-semibold break-words whitespace-pre-wrap outline-none placeholder:text-gray-500"
        style={{
          ...fieldStyle,
          left: layout.titleX - x,
          top: layout.titleY - y,
          width: Math.max(titleWidth, layout.fontSize),
          height: Math.max(layout.title.length, 1) * lineHeight,
        }}
      />
      {layout.rows.map((row, index) => (
        <div key={row.entry.id}>
          {drag !== null && drag.to === index && (
            <div
              className="absolute h-0.5 bg-primary"
              style={{
                left: RANKING_PADDING,
                right: RANKING_PADDING,
                top: row.row.y - y - 3,
              }}
            />
          )}
          <button
            type="button"
            aria-label={words.move(row.entry.text.trim())}
            title={words.moveHint}
            tabIndex={-1}
            onPointerDown={(event) => onHandleDown(event, row.entry.id)}
            onPointerMove={onHandleMove}
            onPointerUp={onHandleUp}
            onPointerCancel={() => setDrag(null)}
            onKeyDown={(event) => onHandleKey(event, row.entry.id)}
            className="pointer-events-auto absolute flex cursor-grab touch-none items-center justify-center rounded text-gray-500 hover:bg-black/5"
            style={{
              left: -22,
              top: row.row.y - y,
              width: 20,
              height: row.row.h,
            }}
          >
            <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden>
              <path d={mdiDragVertical} fill="currentColor" />
            </svg>
          </button>
          <textarea
            ref={(field) => {
              if (field) fields.current.set(row.entry.id, field)
              else fields.current.delete(row.entry.id)
            }}
            aria-label={words.entry(row.place)}
            placeholder={words.emptyEntry}
            value={row.entry.text}
            maxLength={MAX_RANKING_TEXT}
            spellCheck={false}
            rows={1}
            onFocus={() => {
              if (!typingFrom.current.has(row.entry.id)) {
                typingFrom.current.set(row.entry.id, row.entry.text)
              }
            }}
            onBlur={(event) => {
              finishTyping(row.entry.id)
              onBlur(event)
            }}
            onChange={(event) =>
              store.changeRanking(
                ranking.id,
                {
                  op: 'text',
                  entry: row.entry.id,
                  text: event.target.value.replace(/\n/g, ' '),
                },
                false,
              )
            }
            onKeyDown={(event) => onEntryKey(event, row.entry.id)}
            className="pointer-events-auto absolute m-0 resize-none overflow-hidden border-0 bg-transparent p-0 break-words whitespace-pre-wrap outline-none placeholder:text-gray-400"
            style={{
              ...fieldStyle,
              left: row.textX - x,
              top: row.textY - y,
              width:
                ranking.data.w -
                (row.textX - x) -
                RANKING_PADDING -
                (ranking.data.own === true ? RANKING_AVERAGE_WIDTH : 0),
              height: Math.max(row.lines.length, 1) * lineHeight,
            }}
          />
        </div>
      ))}
      {drag !== null && drag.to === layout.rows.length && (
        <div
          className="absolute h-0.5 bg-primary"
          style={{
            left: RANKING_PADDING,
            right: RANKING_PADDING,
            top:
              (layout.rows.at(-1)?.row.y ?? layout.rowsTop) -
              y +
              (layout.rows.at(-1)?.row.h ?? 0) +
              1,
          }}
        />
      )}
    </Frame>
  )
}
