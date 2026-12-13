/**
 * The emoji and icons of the picker, to give the selected topics of a mind map
 * a mark: choosing hands the mark over instead of choosing it for placing, and
 * nothing is dragged onto the board.
 */

import { useCallback, useMemo, useState } from 'react'

import { useT } from '@/i18n/LanguageContext'

import { useBoard } from './BoardContext'
import { useEmojiSource } from './emojiSource'
import { PickerFrame, type PickerSource } from './GlyphPicker'
import { IconGlyph } from './IconGlyph'
import { useIconSource } from './iconSource'
import type { TopicMark } from './model'

export default function TopicMarkPicker({
  onMark,
  onClose,
}: {
  onMark: (mark: TopicMark) => void
  onClose: () => void
}) {
  const t = useT()
  const { store } = useBoard()
  // Opens on the tab used last in the picker of emoji and icons, but leaves it as it is.
  const [tab, setTab] = useState(store.emojiChoice.tab)
  const give = useCallback(
    (emoji: string, base: string) => {
      store.usedEmoji(base)
      onMark({ emoji })
    },
    [store, onMark],
  )
  const emoji = useEmojiSource(tab === 'emoji', give)
  const placing = useIconSource(tab === 'icon')
  // Icons on topics take the colour of their branch: the picker draws them in ink, without colours to choose.
  const icons = useMemo(
    (): PickerSource => ({
      ...placing,
      draw: (name, ghost) => (
        <IconGlyph
          name={name}
          color="ink"
          className={ghost ? 'size-12' : 'size-6'}
        />
      ),
      dark: undefined,
      chosen: () => false,
      choose: (icon) => onMark({ icon }),
      drop: undefined,
      footer: null,
      hint: t.board.picker.markHint,
    }),
    [placing, onMark, t],
  )
  return (
    <PickerFrame
      sources={[{ ...emoji, hint: t.board.picker.markHint }, icons]}
      tab={tab}
      onTab={setTab}
      onClose={onClose}
    />
  )
}
