/**
 * The emoji tab of the picker of emoji and icons: the emoji of the shipped set
 * (Twemoji), the emoji used last on the device, the skin tone of the next
 * emoji and the credit the set's licence asks for. Reactions use it too, to
 * give an emoji instead of placing one.
 */

import { useEffect, useMemo, useState } from 'react'

import { useLanguage } from '@/i18n/LanguageContext'

import { gridPlacement, placeEmoji } from './actions'
import { useBoard } from './BoardContext'
import { Credit, EmojiImage, SkinTones } from './EmojiParts'
import {
  emojiIn,
  emojiLabel,
  groupName,
  loadEmojiIndex,
  loadEmojiNames,
  searchEmoji,
  toned,
  withNames,
  type EmojiIndex,
  type EmojiNamesFile,
} from './emojiSearch'
import type { PickerSource } from './GlyphPicker'

function capitalised(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1)
}

/**
 * The emoji tab; its list is loaded the first time `shown` is true. With
 * `give`, choosing an emoji hands it over instead of choosing it for placing,
 * and nothing can be dragged onto the board.
 */
export function useEmojiSource(
  shown: boolean,
  give?: (emoji: string, base: string) => void,
): PickerSource {
  const { t, language } = useLanguage()
  const { store } = useBoard()
  const [english, setIndex] = useState<EmojiIndex | null>(null)
  const [names, setNames] = useState<EmojiNamesFile | null>(null)
  const [failed, setFailed] = useState(false)
  const { tone, recent } = store.emojiChoice
  const chosen = store.emojiChosen

  useEffect(() => {
    if (!shown || english !== null) {
      return
    }
    let current = true
    loadEmojiIndex().then(
      (loaded) => current && setIndex(loaded),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [shown, english])

  // The other languages come after the English list; until then, or if they
  // fail, the picker searches and names in English.
  useEffect(() => {
    if (english === null || names !== null) {
      return
    }
    let current = true
    loadEmojiNames().then(
      (loaded) => current && setNames(loaded),
      () => {},
    )
    return () => {
      current = false
    }
  }, [english, names])

  const index = useMemo(
    () =>
      english === null || names === null ? english : withNames(english, names),
    [english, names],
  )

  const categories = useMemo(
    () =>
      index?.groups.map((_, at) => ({
        name: groupName(index, at, language),
        at,
      })) ?? [],
    [index, language],
  )

  return useMemo((): PickerSource => {
    const shownAs = (base: string) => {
      const entry = index?.byEmoji.get(base)
      return entry === undefined ? base : toned(entry, tone)
    }
    const label = (base: string) => {
      const entry = index?.byEmoji.get(base)
      return entry === undefined
        ? base
        : capitalised(emojiLabel(entry, language))
    }
    function choose(base: string) {
      const emoji = shownAs(base)
      if (give !== undefined) {
        give(emoji, base)
        return
      }
      store.setEmoji({ emoji, base })
      store.announce(t.board.announce.chosen(label(base)))
    }
    return {
      tab: 'emoji',
      title: t.board.picker.emoji,
      searchLabel: t.board.picker.searchEmoji,
      listLabel: t.board.picker.emoji,
      loadingText: t.board.picker.loadingEmoji,
      failedText: t.board.picker.emojiFailed,
      nothingText: t.board.picker.noEmoji,
      state: failed ? 'failed' : index === null ? 'loading' : 'ready',
      categories,
      sections(category, query) {
        if (index === null) {
          return []
        }
        const pool =
          category < 0 ? index : { ...index, emoji: emojiIn(index, category) }
        if (query.trim() !== '') {
          return [
            {
              title: t.board.picker.results,
              keys: searchEmoji(pool, query).map((entry) => entry.emoji),
            },
          ]
        }
        return [
          {
            title: t.board.picker.recent,
            keys:
              category < 0
                ? recent.filter((base) => index.byEmoji.has(base))
                : [],
          },
          {
            title:
              category < 0
                ? t.board.picker.allEmoji
                : groupName(index, category, language),
            keys: pool.emoji.map((entry) => entry.emoji),
          },
        ]
      },
      label,
      draw: (base, ghost) => (
        <EmojiImage
          emoji={shownAs(base)}
          className={ghost ? 'size-14' : 'size-7'}
        />
      ),
      chosen: (base) => give === undefined && chosen?.base === base,
      choose,
      drop:
        give !== undefined
          ? undefined
          : (base, point) => {
              store.setEmoji({ emoji: shownAs(base), base })
              placeEmoji(
                store,
                store.toBoard(point),
                gridPlacement(store),
                'flyout',
              )
            },
      footer: (
        <>
          <SkinTones
            value={tone}
            onChange={(next) => store.setSkinTone(next)}
          />
          <Credit />
        </>
      ),
      hint:
        give !== undefined
          ? t.board.picker.reactHint
          : chosen === null
            ? t.board.picker.emojiHint
            : t.board.picker.place(chosen.emoji),
    }
  }, [
    store,
    index,
    failed,
    categories,
    tone,
    recent,
    chosen,
    give,
    t,
    language,
  ])
}
