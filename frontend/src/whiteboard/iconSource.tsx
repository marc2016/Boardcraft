/**
 * The icons tab of the picker of emoji and icons: the Material Design Icons,
 * the icons used last on the device, and the colour of the next icon.
 */

import { useEffect, useMemo, useState } from 'react'

import { gridPlacement, placeIcon } from './actions'
import { useBoard } from './BoardContext'
import type { PickerSource } from './GlyphPicker'
import { IconColors } from './IconPalette'
import { IconGlyph as Glyph } from './IconGlyph'
import {
  iconsIn,
  loadIconIndex,
  searchIcons,
  type IconIndex,
} from './iconSearch'
import { iconLabel } from './reading'

/** The icons tab; its list is loaded the first time `shown` is true. */
export function useIconSource(shown: boolean): PickerSource {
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
            .map((name, at) => ({ name, at }))
            .sort((a, b) => a.name.localeCompare(b.name)),
    [index],
  )

  return useMemo((): PickerSource => {
    function choose(name: string) {
      store.setIconName(name)
      store.announce(
        `${iconLabel(name)} chosen. Click on the board to place it.`,
      )
    }
    return {
      tab: 'icon',
      title: 'Icons',
      searchLabel: 'Search icons',
      listLabel: 'Icons',
      loadingText: 'Loading icons…',
      failedText: 'The icons could not be loaded.',
      nothingText: 'No icon found',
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
              title: 'Results',
              keys: searchIcons(pool, query).map((entry) => entry.name),
            },
          ]
        }
        return [
          { title: 'Recent', keys: category < 0 ? recent : [] },
          {
            title: category < 0 ? 'All icons' : index.categories[category],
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
          label="Colour of the icon"
          value={color}
          onChange={(next) => store.setIconColor(next)}
          compact
        />
      ),
      hint:
        chosen === null
          ? 'Choose an icon, then click on the board.'
          : `Click on the board to place “${iconLabel(chosen)}”.`,
    }
  }, [store, index, failed, categories, color, recent, chosen])
}
