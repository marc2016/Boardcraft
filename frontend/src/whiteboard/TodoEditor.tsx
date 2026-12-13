import type { Messages } from '@/i18n'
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
  MAX_TODO_ENTRIES,
  MAX_TODO_TEXT,
  MAX_TODO_TITLE,
  TEXT_COLOR,
  newId,
  type TodoElement,
} from './model'
import type { BoardStore } from './store'
import { FONT_FAMILY, LINE_HEIGHT } from './text'
import {
  TODO_BOX,
  TODO_PADDING,
  TODO_PROGRESS_SIZE,
  todoLayout,
  type TodoLayout,
} from './todo'

/**
 * What lies over a to-do list: while it is open for writing, a field for the
 * title and one for each entry, with a checkbox and a handle to move it; while
 * it is only selected, checkboxes that the keys reach and screen readers name.
 * Everything lies at the place of what it stands for, in the list's own units,
 * scaled with the view.
 */
export function TodoEditor({ onDone }: { onDone: () => void }) {
  const { store } = useBoard()
  const editing = store.editing !== null ? store.get(store.editing) : undefined
  if (editing?.type === 'todo') {
    return <Editor key={editing.id} list={editing} onDone={onDone} />
  }
  const selected = store.selected()
  if (selected.length === 1 && selected[0].type === 'todo') {
    return <Checks key={selected[0].id} list={selected[0]} />
  }
  return null
}

/** The frame of the list on the screen, in which children are placed in board units from the list's corner. */
function Frame({
  list,
  layout,
  children,
  label,
}: {
  list: TodoElement
  layout: TodoLayout
  children: React.ReactNode
  label: string
}) {
  const { store } = useBoard()
  const origin = store.toScreen({ x: list.data.x, y: list.data.y })
  return (
    <div
      role="group"
      aria-label={label}
      data-slot="todo-overlay"
      className="pointer-events-none absolute top-0 left-0"
      style={{
        transform: `translate(${origin.x}px, ${origin.y}px) scale(${store.view.zoom})`,
        transformOrigin: '0 0',
        width: list.data.w,
        height: layout.h,
      }}
    >
      {children}
    </div>
  )
}

function listLabel(t: Messages, list: TodoElement): string {
  return t.board.editor.list(list.data.title.trim())
}

function tick(
  store: BoardStore,
  list: TodoElement,
  entry: string,
  done: boolean,
) {
  store.changeTodo(list.id, { op: 'done', entry, done })
}

/** Checkboxes over the boxes of a selected list, for the keys and for screen readers. */
function Checks({ list }: { list: TodoElement }) {
  const t = useT()
  const { store } = useBoard()
  const layout = todoLayout(list.data)
  return (
    <Frame list={list} layout={layout} label={listLabel(t, list)}>
      {layout.rows.map((row) => (
        <input
          key={row.entry.id}
          type="checkbox"
          aria-label={
            row.entry.text.trim() === ''
              ? t.board.editor.emptyEntry
              : row.entry.text
          }
          checked={row.entry.done}
          disabled={!store.canEdit}
          onChange={(event) =>
            tick(store, list, row.entry.id, event.target.checked)
          }
          className="absolute m-0 appearance-none rounded-sm opacity-0 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          style={{
            left: row.box.x - list.data.x,
            top: row.box.y - list.data.y,
            width: row.box.w,
            height: row.box.h,
          }}
        />
      ))}
    </Frame>
  )
}

interface FocusRequest {
  /** An entry's id, or `title`. */
  target: string
  caret: 'start' | 'end' | number
}

function Editor({ list, onDone }: { list: TodoElement; onDone: () => void }) {
  const t = useT()
  const { store } = useBoard()
  const layout = todoLayout(list.data)
  const fields = useRef(new Map<string, HTMLTextAreaElement>())
  const focusRequest = useRef<FocusRequest | null>({
    target: store.todoFocus ?? list.data.entries.at(-1)?.id ?? 'title',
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

  // What was typed into an entry becomes one step once the list is closed.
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

  function current(): TodoElement | undefined {
    const now = store.get(list.id)
    return now?.type === 'todo' ? now : undefined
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
    store.recordTodo(
      list.id,
      { op: 'text', entry, text },
      { op: 'text', entry, text: from },
    )
  }

  function focus(target: string, caret: FocusRequest['caret']) {
    focusRequest.current = { target, caret }
    const field = fields.current.get(target)
    if (field !== undefined) {
      // The field is there already: focus it now, the layout effect finds nothing to do.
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
    const shown = layout.rows.map((row) => row.entry)
    const index = shown.findIndex((candidate) => candidate.id === entry)
    // An entry on one line is left with the arrow keys from anywhere in it; a longer one from its start or end.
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
      if (entries.length >= MAX_TODO_ENTRIES) {
        store.announce(t.board.announce.listFull(MAX_TODO_ENTRIES))
        return
      }
      const id = newId()
      const caret = field.selectionStart
      const text = field.value
      if (caret < text.length) {
        // Enter in the middle splits the entry at the cursor.
        store.changeTodo(
          list.id,
          { op: 'text', entry, text: text.slice(0, caret) },
          false,
        )
        finishTyping(entry)
      } else {
        finishTyping(entry)
      }
      store.changeTodo(list.id, {
        op: 'add',
        entry: {
          id,
          text: caret < text.length ? text.slice(caret) : '',
          done: false,
        },
        after: entry,
      })
      focus(id, 'start')
    } else if (event.key === 'Backspace' && field.value === '') {
      event.preventDefault()
      if (entries.length <= 1) {
        return
      }
      finishTyping(entry)
      const above = shown[index - 1] ?? shown[index + 1]
      store.changeTodo(list.id, { op: 'remove', entry })
      if (above !== undefined) {
        focus(above.id, index > 0 ? 'end' : 'start')
      }
    } else if (
      event.altKey &&
      (event.key === 'ArrowUp' || event.key === 'ArrowDown')
    ) {
      event.preventDefault()
      const position = entries.findIndex((candidate) => candidate.id === entry)
      const caret = field.selectionStart
      if (event.key === 'ArrowUp' && position > 0) {
        store.changeTodo(list.id, {
          op: 'move',
          entry,
          after: position > 1 ? entries[position - 2].id : null,
        })
      } else if (event.key === 'ArrowDown' && position < entries.length - 1) {
        store.changeTodo(list.id, {
          op: 'move',
          entry,
          after: entries[position + 1].id,
        })
      }
      focus(entry, caret)
    } else if (event.key === 'ArrowUp' && atStart) {
      event.preventDefault()
      focus(index > 0 ? shown[index - 1].id : 'title', 'end')
    } else if (event.key === 'ArrowDown' && atEnd && index < shown.length - 1) {
      event.preventDefault()
      focus(shown[index + 1].id, 'start')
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
    if (next?.closest('[data-slot="todo-overlay"]') == null) {
      close()
    }
  }

  // ---- Moving an entry by its handle -------------------------------------------------

  function rowIndexAt(y: number): number {
    // The place before the first row whose middle lies below the pointer.
    const index = layout.rows.findIndex((row) => row.row.y + row.row.h / 2 > y)
    return index < 0 ? layout.rows.length : index
  }

  function onHandleDown(
    event: ReactPointerEvent<HTMLButtonElement>,
    entry: string,
  ) {
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDrag({
      entry,
      to: rowIndexAt(store.toBoard({ x: 0, y: event.clientY - boardTop() }).y),
      pointer: event.pointerId,
    })
  }

  /** Where the board's area starts on the page: pointer positions are relative to it. */
  function boardTop(): number {
    const overlay = fields.current
      .values()
      .next()
      .value?.closest('[data-slot="todo-overlay"]')
    const area = overlay?.parentElement?.getBoundingClientRect()
    return area?.top ?? 0
  }

  function onHandleMove(event: ReactPointerEvent<HTMLButtonElement>) {
    if (drag === null || event.pointerId !== drag.pointer) {
      return
    }
    const to = rowIndexAt(
      store.toBoard({ x: 0, y: event.clientY - boardTop() }).y,
    )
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
    store.changeTodo(list.id, {
      op: 'move',
      entry: drag.entry,
      after: place > 0 ? rest[place - 1].id : null,
    })
  }

  function onHandleKey(event: KeyboardEvent<HTMLButtonElement>, entry: string) {
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const field = fields.current.get(entry)
      field?.dispatchEvent(
        new globalThis.KeyboardEvent('keydown', {
          key: event.key,
          altKey: true,
          bubbles: true,
        }),
      )
    }
  }

  const { x, y } = list.data
  const lineHeight = layout.lineHeight
  const fieldStyle = {
    fontFamily: FONT_FAMILY,
    fontSize: layout.fontSize,
    lineHeight: LINE_HEIGHT,
    color: TEXT_COLOR,
  }
  const titleWidth =
    list.data.w -
    2 * TODO_PADDING -
    (layout.progress === ''
      ? 0
      : layout.progress.length * TODO_PROGRESS_SIZE * 0.55 + 10)

  return (
    <Frame
      list={list}
      layout={layout}
      label={t.board.editor.editing(listLabel(t, list))}
    >
      {layout.progress !== '' && (
        <span
          aria-live="polite"
          className="absolute"
          style={{
            right: TODO_PADDING,
            top: layout.titleY - y,
            lineHeight: `${lineHeight}px`,
            fontFamily: FONT_FAMILY,
            fontSize: TODO_PROGRESS_SIZE,
            color: '#4b5563',
          }}
        >
          {layout.progress}
        </span>
      )}
      <textarea
        ref={(field) => {
          if (field) fields.current.set('title', field)
          else fields.current.delete('title')
        }}
        aria-label={t.board.editor.listTitle}
        placeholder={t.board.editor.title}
        value={list.data.title}
        maxLength={MAX_TODO_TITLE}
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
                left: TODO_PADDING,
                right: TODO_PADDING,
                top: row.row.y - y - 4,
              }}
            />
          )}
          <button
            type="button"
            aria-label={t.board.editor.move(row.entry.text.trim())}
            title={t.board.editor.dragHint}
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
              height: lineHeight,
            }}
          >
            <svg viewBox="0 0 24 24" width={16} height={16} aria-hidden>
              <path d={mdiDragVertical} fill="currentColor" />
            </svg>
          </button>
          <input
            type="checkbox"
            aria-label={
              row.entry.text.trim() === ''
                ? t.board.editor.emptyEntry
                : row.entry.text
            }
            checked={row.entry.done}
            onChange={(event) =>
              tick(store, list, row.entry.id, event.target.checked)
            }
            onBlur={onBlur}
            className="pointer-events-auto absolute m-0 cursor-pointer appearance-none rounded-sm opacity-0 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-primary"
            style={{
              left: row.box.x - x,
              top: row.box.y - y,
              width: TODO_BOX,
              height: TODO_BOX,
            }}
          />
          <textarea
            ref={(field) => {
              if (field) fields.current.set(row.entry.id, field)
              else fields.current.delete(row.entry.id)
            }}
            aria-label={t.board.editor.entry(index + 1)}
            value={row.entry.text}
            maxLength={MAX_TODO_TEXT}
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
              store.changeTodo(
                list.id,
                {
                  op: 'text',
                  entry: row.entry.id,
                  text: event.target.value.replace(/\n/g, ' '),
                },
                false,
              )
            }
            onKeyDown={(event) => onEntryKey(event, row.entry.id)}
            className="pointer-events-auto absolute m-0 resize-none overflow-hidden border-0 bg-transparent p-0 break-words whitespace-pre-wrap outline-none"
            style={{
              ...fieldStyle,
              left: row.textX - x,
              top: row.textY - y,
              width: list.data.w - (row.textX - x) - TODO_PADDING,
              height: Math.max(row.lines.length, 1) * lineHeight,
              color: row.entry.done ? '#4b5563' : TEXT_COLOR,
              textDecoration: row.entry.done ? 'line-through' : undefined,
            }}
          />
        </div>
      ))}
    </Frame>
  )
}
