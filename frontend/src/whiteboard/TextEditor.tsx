import { useEffect, useLayoutEffect, useRef } from 'react'

import { useT } from '@/i18n/LanguageContext'

import { typeLabel, typeLineLabel, typeText } from './actions'
import { useBoard } from './BoardContext'
import {
  labelOnPath,
  linePath,
  LINE_LABEL_BACKGROUND,
  LINE_LABEL_PADDING,
  LINE_LABEL_SIZE,
  textLayout,
  textPlacement,
  centerOf,
  frameOf,
  rotationOf,
} from './geometry'
import { topicLook } from './mindmap'
import { addChild, addSibling } from './mindmapActions'
import {
  INK_COLORS,
  TEXT_COLOR,
  INBOX_LABEL_MAX,
  PARKING_LABEL_MAX,
  hasText,
  isLabelled,
  shapeTextColor,
  shapeBackground,
  LINE_LABEL_MAX,
  type LabelledElement,
  type MatrixElement,
  type TableElement,
  type LineElement,
  type TextBoxElement,
} from './model'
import { INBOX_LABEL_SIZE, inboxLabelBox } from './inbox'
import { labelBox, PARKING_LABEL_SIZE } from './parking'
import { FONT_FAMILY, LINE_HEIGHT, textWidth } from './text'
import { caretAfter } from './textMerge'
import { formatKey } from './textFormatActions'
import { nextMatrixPart, partName, typeMatrixPart } from './matrix'
import {
  isMatrixPart,
  MATRIX_AXIS_SIZE,
  MATRIX_NAME_MAX,
  MATRIX_TITLE_SIZE,
  matrixPartBox,
  type MatrixPart,
} from './matrixLayout'
import { nextPart, typePartName } from './tables'
import { ROOM_NAME_MAX, ROOM_NAME_SIZE, roomNameBox } from './roomLayout'
import {
  notesOf,
  partBox,
  TABLE_NAME_MAX,
  TABLE_NAME_SIZE,
  tableLayout,
  type PartRef,
} from './tableLayout'

/**
 * The text field that lies over a note, a shape or a text while it is being
 * typed: at the same place, in the same size, so that nothing jumps.
 */
export function TextEditor({ onDone }: { onDone: () => void }) {
  const { store } = useBoard()
  const element = store.editing !== null ? store.get(store.editing) : undefined
  if (isLabelled(element)) {
    return <LabelField key={element.id} element={element} onDone={onDone} />
  }
  if (element?.type === 'matrix' && store.editingPart?.kind === 'matrix') {
    const part = store.editingPart.id
    return isMatrixPart(part) ? (
      <MatrixPartField
        key={`${element.id}:${part}`}
        element={element}
        part={part}
        onDone={onDone}
      />
    ) : null
  }
  if (
    element?.type === 'table' &&
    store.editingPart !== null &&
    store.editingPart.kind !== 'matrix'
  ) {
    return (
      <TablePartField
        key={`${element.id}:${store.editingPart.id}`}
        element={element}
        part={{ kind: store.editingPart.kind, id: store.editingPart.id }}
        onDone={onDone}
      />
    )
  }
  if (element?.type === 'line') {
    return <LineLabelField key={element.id} element={element} onDone={onDone} />
  }
  if (element === undefined || !hasText(element)) {
    return null
  }
  return <Field key={element.id} element={element} onDone={onDone} />
}

function Field({
  element,
  onDone,
}: {
  element: TextBoxElement
  onDone: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const field = useRef<HTMLTextAreaElement>(null)
  // The text as this field last showed it, and where its caret was.
  const shown = useRef({ text: element.data.text, start: 0, end: 0 })

  useEffect(() => {
    const textarea = field.current!
    textarea.focus({ preventScroll: true })
    textarea.setSelectionRange(textarea.value.length, textarea.value.length)
  }, [])

  // Text that somebody else typed into it meanwhile keeps the caret where it was in the text.
  const text = element.data.text
  useLayoutEffect(() => {
    const textarea = field.current!
    const before = shown.current
    if (before.text !== text && document.activeElement === textarea) {
      textarea.setSelectionRange(
        caretAfter(before.text, text, before.start),
        caretAfter(before.text, text, before.end),
      )
    }
    shown.current = {
      text,
      start: textarea.selectionStart,
      end: textarea.selectionEnd,
    }
  }, [text])

  function remember() {
    const textarea = field.current
    if (textarea !== null) {
      shown.current = {
        text: textarea.value,
        start: textarea.selectionStart,
        end: textarea.selectionEnd,
      }
    }
  }

  const { zoom } = store.view
  const layout = textLayout(element)
  const centered = element.type !== 'text'
  const height = layout.lines.length * layout.fontSize * LINE_HEIGHT
  // A topic is only as wide as its text without the spaces at its end: room for
  // them on both sides, or the field breaks the line at a space just typed (#240).
  const slack =
    element.type === 'topic'
      ? trailingSpaceWidth(element.data.text, layout.fontSize)
      : 0
  const placement = textPlacement(layout, centered)
  const origin = store.toScreen({
    x: layout.box.x - slack,
    y: placement.top,
  })
  const { face, format } = layout
  // A turned element is typed in a field turned the same way around its centre.
  const degrees = rotationOf(element)
  const pivot = store.toScreen(centerOf(frameOf(element, store.scene)))

  return (
    <textarea
      ref={field}
      aria-label={t.board.reading.text}
      value={element.data.text}
      maxLength={10_000}
      spellCheck={false}
      onChange={(event) => {
        // What was typed here moves no caret: remembered before the store shows it.
        remember()
        typeText(store, event.target.value)
      }}
      onSelect={remember}
      onBlur={() => store.stopEditing()}
      onKeyDown={(event) => {
        // Ctrl/Cmd+B, I and U format the whole text of a shape, without leaving it.
        if (element.type === 'shape' && formatKey(store, event)) {
          return
        }
        if (event.key === 'Escape') {
          event.preventDefault()
          event.stopPropagation()
          store.stopEditing()
          onDone()
          return
        }
        // In a topic of a mind map, Tab and Enter finish the text and add the next topic.
        if (
          element.type === 'topic' &&
          (event.key === 'Tab' || event.key === 'Enter') &&
          !event.shiftKey &&
          !event.nativeEvent.isComposing
        ) {
          event.preventDefault()
          event.stopPropagation()
          store.stopEditing()
          if (event.key === 'Tab') {
            addChild(store, element.id)
          } else {
            addSibling(store, element.id)
          }
        }
      }}
      className="absolute m-0 resize-none overflow-hidden border-0 bg-transparent p-0 break-words whitespace-pre-wrap outline-none"
      style={{
        left: origin.x,
        top: origin.y,
        transform: degrees !== 0 ? `rotate(${degrees}deg)` : undefined,
        transformOrigin:
          degrees !== 0
            ? `${pivot.x - origin.x}px ${pivot.y - origin.y}px`
            : undefined,
        width: (layout.box.w + 2 * slack) * zoom,
        // One line more than there is, so that a line just begun has room.
        height: (height + layout.fontSize * LINE_HEIGHT) * zoom,
        fontFamily: face.family,
        fontWeight: face.weight,
        fontStyle: face.italic ? 'italic' : 'normal',
        textDecorationLine:
          format === undefined
            ? undefined
            : [
                format.underline ? 'underline' : '',
                format.strike ? 'line-through' : '',
              ]
                .join(' ')
                .trim() || undefined,
        fontSize: layout.fontSize * zoom,
        lineHeight: LINE_HEIGHT,
        textAlign:
          placement.anchor === 'start'
            ? 'left'
            : placement.anchor === 'end'
              ? 'right'
              : 'center',
        color:
          element.type === 'text'
            ? INK_COLORS[element.data.color].stroke
            : element.type === 'topic'
              ? topicLook(store.forest(), element.id).text
              : element.type === 'shape'
                ? shapeTextColor(element)
                : TEXT_COLOR,
      }}
    />
  )
}

/** The width of the widest run of spaces at the end of a line of the text, plus a pixel for rounding. */
function trailingSpaceWidth(text: string, fontSize: number): number {
  const widest = Math.max(
    0,
    ...text
      .split('\n')
      .map((line) => textWidth(/[^\S\n]*$/.exec(line)![0], fontSize)),
  )
  return widest > 0 ? widest + 1 : 0
}

/** The one-line field over the label of a parking lot or a note inbox while it is typed. */
/** Room for one more line, and for a label still empty: what a line of the field holds at least. */
const EMPTY_LABEL_WIDTH = 48

/**
 * The text field at the middle of a line while its label is typed: centred where
 * the label is drawn, in its size and colour, on the colour of the board.
 */
function LineLabelField({
  element,
  onDone,
}: {
  element: LineElement
  onDone: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const field = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const textarea = field.current!
    textarea.focus({ preventScroll: true })
    textarea.select()
  }, [])

  const { zoom } = store.view
  const text = element.data.label ?? ''
  const layout = labelOnPath(linePath(element, store.scene), text || ' ')!
  const width = Math.max(layout.box.w, EMPTY_LABEL_WIDTH) + LINE_LABEL_SIZE
  const height = layout.box.h
  const origin = store.toScreen({
    x: layout.center.x - width / 2,
    y: layout.center.y - height / 2,
  })

  return (
    <textarea
      ref={field}
      aria-label={t.board.editor.label}
      value={text}
      rows={1}
      maxLength={LINE_LABEL_MAX}
      spellCheck={false}
      onChange={(event) => typeLineLabel(store, event.target.value)}
      onBlur={() => store.stopEditing()}
      onKeyDown={(event) => {
        if (
          event.key === 'Escape' ||
          (event.key === 'Enter' &&
            !event.shiftKey &&
            !event.nativeEvent.isComposing)
        ) {
          event.preventDefault()
          event.stopPropagation()
          store.stopEditing()
          onDone()
        }
      }}
      className="absolute m-0 resize-none overflow-hidden rounded border-0 outline-none"
      style={{
        left: origin.x,
        top: origin.y,
        width: width * zoom,
        height: height * zoom,
        padding: `${LINE_LABEL_PADDING * zoom}px 0`,
        fontFamily: FONT_FAMILY,
        fontSize: LINE_LABEL_SIZE * zoom,
        lineHeight: LINE_HEIGHT,
        textAlign: 'center',
        whiteSpace: 'pre',
        color: INK_COLORS[element.data.color].stroke,
        background: LINE_LABEL_BACKGROUND,
      }}
    />
  )
}

function LabelField({
  element,
  onDone,
}: {
  element: LabelledElement
  onDone: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = field.current!
    input.focus({ preventScroll: true })
    input.select()
  }, [])

  const { zoom } = store.view
  const inbox = element.type === 'inbox'
  const room = element.type === 'room'
  const box =
    element.type === 'inbox'
      ? inboxLabelBox(element)
      : element.type === 'room'
        ? roomNameBox(element)
        : labelBox(element)
  const origin = store.toScreen({ x: box.x, y: box.y })

  return (
    <input
      ref={field}
      aria-label={t.board.editor.label}
      value={element.data.label}
      maxLength={
        inbox ? INBOX_LABEL_MAX : room ? ROOM_NAME_MAX : PARKING_LABEL_MAX
      }
      placeholder={room ? t.board.breakout.room : undefined}
      spellCheck={false}
      onChange={(event) => typeLabel(store, event.target.value)}
      onBlur={() => store.stopEditing()}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          store.stopEditing()
          onDone()
        }
      }}
      className="absolute m-0 border-0 bg-transparent p-0 outline-none"
      style={{
        left: origin.x,
        top: origin.y,
        width: box.w * zoom,
        height: box.h * zoom,
        fontFamily: FONT_FAMILY,
        fontSize:
          (inbox
            ? INBOX_LABEL_SIZE
            : room
              ? ROOM_NAME_SIZE
              : PARKING_LABEL_SIZE) * zoom,
        fontWeight: 600,
        color: TEXT_COLOR,
      }}
    />
  )
}

/**
 * The field over the name of a column or a row of a table. Enter and Escape
 * end it; Tab goes on to the next name, Shift+Tab back to the one before.
 */
function TablePartField({
  element,
  part,
  onDone,
}: {
  element: TableElement
  part: PartRef
  onDone: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = field.current!
    input.focus({ preventScroll: true })
    input.select()
  }, [])

  const parts =
    part.kind === 'column' ? element.data.columns : element.data.rows
  const name = parts.find((each) => each.id === part.id)?.name
  const box = partBox(
    element,
    tableLayout(element, notesOf(element, store.everything())),
    part,
  )
  if (name === undefined || box === undefined) {
    return null
  }
  const { zoom } = store.view
  const origin = store.toScreen({ x: box.x, y: box.y })

  return (
    <input
      ref={field}
      aria-label={
        part.kind === 'column'
          ? t.board.editor.columnName
          : t.board.editor.rowName
      }
      value={name}
      maxLength={TABLE_NAME_MAX}
      spellCheck={false}
      onChange={(event) => typePartName(store, event.target.value)}
      onBlur={() => store.stopEditing()}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          store.stopEditing()
          onDone()
        } else if (event.key === 'Tab') {
          const next = nextPart(element, part, event.shiftKey)
          if (next !== undefined) {
            event.preventDefault()
            event.stopPropagation()
            store.stopEditing()
            store.startEditingPart(element.id, next)
          }
        }
      }}
      className="absolute m-0 rounded-sm border-0 p-0 outline-none"
      style={{
        left: origin.x,
        top: origin.y,
        width: box.w * zoom,
        height: box.h * zoom,
        fontFamily: FONT_FAMILY,
        fontSize: TABLE_NAME_SIZE * zoom,
        fontWeight: 600,
        color: TEXT_COLOR,
        background: `rgb(${shapeBackground(element.data.color, 20)
          .map(Math.round)
          .join(' ')})`,
      }}
    />
  )
}

/** The field over the title of a quadrant or the name of an axis of a matrix while it is typed. */
function MatrixPartField({
  element,
  part,
  onDone,
}: {
  element: MatrixElement
  part: MatrixPart
  onDone: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  const field = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const input = field.current!
    input.focus({ preventScroll: true })
    input.select()
  }, [])

  const axis = part === 'x' || part === 'y'
  const name = partName(element, part)
  const box = matrixPartBox(element, part)
  const { zoom } = store.view
  const origin = store.toScreen({ x: box.x, y: box.y })

  return (
    <input
      ref={field}
      data-slot="matrix-part-field"
      aria-label={axis ? t.board.editor.axisName : t.board.editor.quadrantTitle}
      value={name}
      maxLength={MATRIX_NAME_MAX}
      spellCheck={false}
      onChange={(event) => typeMatrixPart(store, event.target.value)}
      onBlur={() => store.stopEditing()}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Enter') {
          event.preventDefault()
          event.stopPropagation()
          store.stopEditing()
          onDone()
        } else if (event.key === 'Tab') {
          const next = nextMatrixPart(part, event.shiftKey)
          if (next !== undefined) {
            event.preventDefault()
            event.stopPropagation()
            store.stopEditing()
            store.startEditingPart(element.id, { kind: 'matrix', id: next })
          }
        }
      }}
      className="absolute m-0 rounded-sm border-0 bg-white/90 px-1 py-0 shadow-sm outline-none"
      style={{
        left: origin.x,
        top: origin.y,
        width: box.w * zoom,
        height: box.h * zoom,
        fontFamily: FONT_FAMILY,
        fontSize: (axis ? MATRIX_AXIS_SIZE : MATRIX_TITLE_SIZE) * zoom,
        fontWeight: 600,
        color: TEXT_COLOR,
        textAlign: axis ? 'center' : 'left',
      }}
    />
  )
}
