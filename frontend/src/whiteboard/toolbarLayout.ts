import {
  mdiArrowTopRight,
  mdiCursorDefaultOutline,
  mdiEmoticonHappyOutline,
  mdiEraser,
  mdiFilmstrip,
  mdiFormatListChecks,
  mdiFormatText,
  mdiGraphOutline,
  mdiHandBackRightOutline,
  mdiImageOutline,
  mdiLinkVariant,
  mdiIncognito,
  mdiNoteMultipleOutline,
  mdiChartBubble,
  mdiChartPie,
  mdiGauge,
  mdiPodium,
  mdiPoll,
  mdiNoteOutline,
  mdiParking,
  mdiPencilOutline,
  mdiQrcode,
  mdiTableLarge,
  mdiChartTimelineVariant,
  mdiViewGridOutline,
  mdiShapeOutline,
  mdiTimerOutline,
} from '@mdi/js'

import { currentMessages } from '@/i18n'

import type { Tool } from './store'

/** What a button of the toolbar does: choose a tool, or put an image, a video or a link card on the board. */
export type ToolbarItem = Tool | 'image' | 'video' | 'link'

export type ToolbarEntry = {
  item: ToolbarItem
  name: string
  shortcut?: string
  icon: string
}

/** The buttons of the toolbar in the default order. */
export const TOOLBAR_ENTRIES: readonly ToolbarEntry[] = (
  [
    {
      item: 'select',
      shortcut: 'V',
      icon: mdiCursorDefaultOutline,
    },
    {
      item: 'hand',
      shortcut: 'H',
      icon: mdiHandBackRightOutline,
    },
    { item: 'note', shortcut: 'N', icon: mdiNoteOutline },
    { item: 'shape', shortcut: 'S', icon: mdiShapeOutline },
    { item: 'text', shortcut: 'T', icon: mdiFormatText },
    { item: 'pen', shortcut: 'P', icon: mdiPencilOutline },
    { item: 'eraser', shortcut: 'E', icon: mdiEraser },
    { item: 'arrow', shortcut: 'A', icon: mdiArrowTopRight },
    {
      item: 'icon',
      shortcut: 'I',
      icon: mdiEmoticonHappyOutline,
    },
    { item: 'timer', shortcut: 'C', icon: mdiTimerOutline },
    {
      item: 'todo',
      shortcut: 'K',
      icon: mdiFormatListChecks,
    },
    { item: 'parking', shortcut: 'L', icon: mdiParking },
    { item: 'inbox', shortcut: 'Q', icon: mdiQrcode },
    {
      item: 'pad',
      shortcut: 'B',
      icon: mdiNoteMultipleOutline,
    },
    { item: 'dotpool', shortcut: 'D', icon: mdiChartBubble },
    { item: 'mood', shortcut: 'U', icon: mdiGauge },
    { item: 'ranking', shortcut: 'R', icon: mdiPodium },
    { item: 'poll', shortcut: 'Y', icon: mdiPoll },
    { item: 'wheel', shortcut: 'W', icon: mdiChartPie },
    { item: 'table', shortcut: 'G', icon: mdiTableLarge },
    { item: 'timeline', shortcut: 'Z', icon: mdiChartTimelineVariant },
    { item: 'matrix', shortcut: 'X', icon: mdiViewGridOutline },
    { item: 'anonymous', shortcut: 'O', icon: mdiIncognito },
    { item: 'mindmap', shortcut: 'M', icon: mdiGraphOutline },
    { item: 'image', icon: mdiImageOutline },
    { item: 'video', icon: mdiFilmstrip },
    { item: 'link', icon: mdiLinkVariant },
  ] satisfies Omit<ToolbarEntry, 'name'>[]
).map((entry) => ({
  ...entry,
  // In the language shown when it is read.
  get name() {
    return currentMessages().board.tools[entry.item]
  },
}))

/** The button that always stays in the bar, so that there is a way back to selecting. */
export const ALWAYS_SHOWN: ToolbarItem = 'select'

/** A person's toolbar as it is saved: the order of all buttons and which are behind "More tools". */
export type ToolbarLayout = { order: string[]; hidden: string[] }

/** The buttons in the person's order, split into those in the bar and those behind "More tools". */
export type ArrangedToolbar = {
  /** All of them, in the person's order. */
  ordered: ToolbarEntry[]
  shown: ToolbarEntry[]
  hidden: ToolbarEntry[]
}

/**
 * Puts the available buttons in the person's order. Buttons the layout does not know,
 * such as tools added later, follow the button they follow by default, and are shown.
 */
export function arrange(
  layout: ToolbarLayout | null,
  available: readonly ToolbarEntry[],
): ArrangedToolbar {
  if (layout === null) {
    return { ordered: [...available], shown: [...available], hidden: [] }
  }
  const rank = new Map(layout.order.map((item, index) => [item, index]))
  const known = available.filter(({ item }) => rank.has(item))
  known.sort((a, b) => rank.get(a.item)! - rank.get(b.item)!)
  const ordered = [...known]
  available.forEach((entry, index) => {
    if (!rank.has(entry.item)) {
      // Right after the button before it in the default order, which is placed by now.
      const at = index === 0 ? 0 : ordered.indexOf(available[index - 1]) + 1
      ordered.splice(at, 0, entry)
    }
  })
  const hidden = new Set(layout.hidden)
  hidden.delete(ALWAYS_SHOWN)
  return {
    ordered,
    shown: ordered.filter(({ item }) => !hidden.has(item)),
    hidden: ordered.filter(({ item }) => hidden.has(item)),
  }
}

/** The layout that keeps the arrangement as it is. */
export function layoutOf(order: ToolbarEntry[], hidden: Set<string>) {
  return {
    order: order.map(({ item }) => item),
    hidden: order.map(({ item }) => item).filter((item) => hidden.has(item)),
  }
}

/** Whether the layout is the default one. */
export function isDefault(layout: ToolbarLayout | null): boolean {
  return (
    layout === null ||
    (layout.hidden.length === 0 &&
      TOOLBAR_ENTRIES.every(({ item }, index) => layout.order[index] === item))
  )
}
