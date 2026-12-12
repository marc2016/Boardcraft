/** The emoji tab of the picker, to give a sticky note any emoji as a reaction. */

import { useCallback } from 'react'

import { useBoard } from './BoardContext'
import { useEmojiSource } from './emojiSource'
import { PickerFrame } from './GlyphPicker'

export default function ReactionPicker({
  onReact,
  onClose,
}: {
  /** The emoji chosen, in the skin tone of the picker. */
  onReact: (emoji: string) => void
  onClose: () => void
}) {
  const { store } = useBoard()
  const give = useCallback(
    (emoji: string, base: string) => {
      store.usedEmoji(base)
      onReact(emoji)
    },
    [store, onReact],
  )
  const source = useEmojiSource(true, give)
  return (
    <PickerFrame
      sources={[source]}
      tab="emoji"
      onTab={() => {}}
      onClose={onClose}
    />
  )
}
