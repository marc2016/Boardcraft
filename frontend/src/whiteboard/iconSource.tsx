/**
 * The icons tab of the picker of emoji and icons: the Material Design Icons,
 * the icons used last on the device, and the colour of the next icon.
 */

import { useEffect, useMemo, useState } from 'react'

import { useLanguage } from '@/i18n/LanguageContext'

import { gridPlacement, placeIcon } from './actions'
import { useBoard } from './BoardContext'
import type { PickerSource } from './GlyphPicker'
import { IconColors } from './IconPalette'
import { IconGlyph as Glyph } from './IconGlyph'
import {
  categoryName,
  iconsIn,
  loadIconIndex,
  searchIcons,
  type IconIndex,
} from './iconSearch'
import { iconLabel } from './reading'

/** The icons tab; its list is loaded the first time `shown` is true. */
export function useIconSource(shown: boolean): PickerSource {
  const { t, language } = useLanguage()
  const { store } = useBoard()
  const [index, setIndex] = useState<IconIndex | null>(null)
  const [failed, setFailed] = useState(false)
  const color = store.iconChoice.color
  const recent = store.iconChoice.recent
  const chosen = store.iconName

  useEffect(() => {
    if (!shown || index !== null) {
      return
    }
    let current = true
    loadIconIndex().then(
      (loaded) => current && setIndex(loaded),
      () => current && setFailed(true),
    )
    return () => {
      current = false
    }
  }, [shown, index])

  const categories = useMemo(
    () =>
      index === null
        ? []
        : index.categories
            .map((_, at) => ({ name: categoryName(index, at, language), at }))
            .sort((a, b) => a.name.localeCompare(b.name, language)),
    [index, language],
  )

  return useMemo((): PickerSource => {
    function choose(name: string) {
      store.setIconName(name)
      store.announce(t.board.announce.chosen(iconLabel(name)))
    }
    return {
      tab: 'icon',
      title: t.board.picker.icons,
      searchLabel: t.board.picker.searchIcons,
      listLabel: t.board.picker.icons,
      loadingText: t.board.picker.loadingIcons,
      failedText: t.board.picker.iconsFailed,
      nothingText: t.board.picker.noIcon,
      state: failed ? 'failed' : index === null ? 'loading' : 'ready',
      categories,
      sections(category, query) {
        if (index === null) {
          return []
        }
        const pool =
          category < 0 ? index : { ...index, icons: iconsIn(index, category) }
        if (query.trim() !== '') {
          return [
            {
              title: t.board.picker.results,
              keys: searchIcons(pool, query).map((entry) => entry.name),
            },
          ]
        }
        return [
          { title: t.board.picker.recent, keys: category < 0 ? recent : [] },
          {
            title:
              category < 0
                ? t.board.picker.allIcons
                : categoryName(index, category, language),
            keys: pool.icons.map((entry) => entry.name),
          },
        ]
      },
      label: iconLabel,
      draw: (name, ghost) => (
        <Glyph
          name={name}
          color={color}
          className={ghost ? 'size-12' : 'size-6'}
        />
      ),
      dark: () => color === 'white',
      chosen: (name) => chosen === name,
      choose,
      drop(name, point) {
        store.setIconName(name)
        placeIcon(store, store.toBoard(point), gridPlacement(store), 'flyout')
      },
      footer: (
        <IconColors
          label={t.board.bar.iconColour}
          value={color}
          onChange={(next) => store.setIconColor(next)}
          compact
        />
      ),
      hint:
        chosen === null
          ? t.board.picker.iconHint
          : t.board.picker.placeQuoted(iconLabel(chosen)),
    }
  }, [store, index, failed, categories, color, recent, chosen, t, language])
}
