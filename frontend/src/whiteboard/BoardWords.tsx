import { useEffect, useMemo, useRef, useState } from 'react'

import { useT } from '@/i18n/LanguageContext'

import { useBoard } from './BoardContext'
import { inkedNotes } from './ink'
import { describeElement, describeSelection, readingOrder } from './reading'

/**
 * What a screen reader says about the board as it changes: where Tab has gone,
 * what is selected, and what aligning, distributing and deleting did. Nothing
 * is said in the middle of a gesture, only once it is over.
 */
export function BoardAnnouncer() {
  const { store } = useBoard()
  const [said, setSaid] = useState({ text: '', count: 0 })
  const seen = useRef({
    announcements: store.announcements,
    selection: store.selection.join(' '),
  })
  const { busy, announcements } = store
  const selection = store.selection.join(' ')

  useEffect(() => {
    if (busy) {
      return
    }
    const before = seen.current
    seen.current = { announcements, selection }
    // What was announced says more than the selection that came with it: "Deleted" rather than "Nothing selected".
    const text =
      announcements !== before.announcements
        ? store.announcement
        : selection !== before.selection
          ? describeSelection(
              store.selected(),
              store.scene,
              inkedNotes(store.all(), store.scene),
              store.forest(),
            )
          : null
    if (text !== null) {
      setSaid((last) => ({ text, count: last.count + 1 }))
    }
  }, [busy, announcements, selection, store])

  return (
    <p role="status" data-slot="board-announcer" className="sr-only">
      {/* The same words again are only said when the text changes: every other time it ends with a space. */}
      {said.text}
      {said.count % 2 === 1 ? ' ' : ''}
    </p>
  )
}

/**
 * Everything on the board as a list in reading order, for screen readers. It
 * is made anew when the elements change, not in the middle of a gesture.
 */
export function BoardContent() {
  const t = useT()
  const { store } = useBoard()
  const elements = store.all()
  const [shown, setShown] = useState(elements)
  if (!store.busy && shown !== elements) {
    setShown(elements)
  }
  const words = useMemo(() => {
    const inked = inkedNotes(shown, store.scene)
    return readingOrder(shown, store.scene).map((element) =>
      describeElement(element, store.scene, inked, store.forest(), store.all()),
    )
  }, [shown, store])

  return (
    <section
      data-slot="board-content"
      aria-labelledby="board-content-heading"
      className="sr-only"
    >
      <h2 id="board-content-heading">{t.board.words.content}</h2>
      {words.length === 0 ? (
        <p>{t.board.words.empty}</p>
      ) : (
        <ol>
          {words.map((text, index) => (
            <li key={index}>{text}</li>
          ))}
        </ol>
      )}
    </section>
  )
}
