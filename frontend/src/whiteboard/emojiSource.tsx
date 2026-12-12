/**
 * The emoji tab of the picker of emoji and icons: the emoji of the shipped set
 * (Twemoji), the emoji used last on the device, the skin tone of the next
 * emoji and the credit the set's licence asks for. Reactions use it too, to
 * give an emoji instead of placing one.
 */

import { useEffect, useMemo, useState } from 'react'

import { gridPlacement, placeEmoji } from './actions'
import { useBoard } from './BoardContext'
import { Credit, EmojiImage, SkinTones } from './EmojiParts'
import {
  emojiIn,
  loadEmojiIndex,
  searchEmoji,
  toned,
  type EmojiIndex,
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
  const { store } = useBoard()
  const [index, setIndex] = useState<EmojiIndex | null>(null)
  const [failed, setFailed] = useState(false)
  const { tone, recent } = store.emojiChoice
  const chosen = store.emojiChosen

  useEffect(() => {
    if (!shown || index !== null) {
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
  }, [shown, index])

  const categories = useMemo(
    () => index?.groups.map((name, at) => ({ name, at })) ?? [],
    [index],
  )

  return useMemo((): PickerSource => {
    const shownAs = (base: string) => {
      const entry = index?.byEmoji.get(base)
      return entry === undefined ? base : toned(entry, tone)
    }
    const label = (base: string) => {
      const entry = index?.byEmoji.get(base)
      return entry === undefined ? base : capitalised(entry.label)
    }
    function choose(base: string) {
      const emoji = shownAs(base)
      if (give !== undefined) {
        give(emoji, base)
        return
      }
      store.setEmoji({ emoji, base })
      store.announce(`${label(base)} chosen. Click on the board to place it.`)
    }
    return {
      tab: 'emoji',
      title: 'Emoji',
      searchLabel: 'Search emoji',
      listLabel: 'Emoji',
      loadingText: 'Loading emoji…',
      failedText: 'The emoji could not be loaded.',
      nothingText: 'No emoji found',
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
              title: 'Results',
              keys: searchEmoji(pool, query).map((entry) => entry.emoji),
            },
          ]
        }
        return [
          {
            title: 'Recent',
            keys:
              category < 0
                ? recent.filter((base) => index.byEmoji.has(base))
                : [],
          },
          {
            title: category < 0 ? 'All emoji' : index.groups[category],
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
          ? 'Choose an emoji to react with.'
          : chosen === null
            ? 'Choose an emoji, then click on the board.'
            : `Click on the board to place ${chosen.emoji}.`,
    }
  }, [store, index, failed, categories, tone, recent, chosen, give])
}
