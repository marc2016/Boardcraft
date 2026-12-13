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
  mdiNoteMultipleOutline,
  mdiNoteOutline,
  mdiParking,
  mdiPencilOutline,
  mdiQrcode,
  mdiTableLarge,
  mdiShapeOutline,
  mdiTimerOutline,
} from '@mdi/js'

import type { Tool } from './store'

/** What a button of the toolbar does: choose a tool, or put an image or a video on the board. */
export type ToolbarItem = Tool | 'image' | 'video'

export type ToolbarEntry = {
  item: ToolbarItem
  name: string
  shortcut?: string
  icon: string
}

/** The buttons of the toolbar in the default order. */
export const TOOLBAR_ENTRIES: readonly ToolbarEntry[] = [
  {
    item: 'select',
    name: 'Select',
    shortcut: 'V',
    icon: mdiCursorDefaultOutline,
  },
  {
    item: 'hand',
    name: 'Move the view',
    shortcut: 'H',
    icon: mdiHandBackRightOutline,
  },
  { item: 'note', name: 'Sticky note', shortcut: 'N', icon: mdiNoteOutline },
  { item: 'shape', name: 'Shape', shortcut: 'S', icon: mdiShapeOutline },
  { item: 'text', name: 'Text', shortcut: 'T', icon: mdiFormatText },
  { item: 'pen', name: 'Pen', shortcut: 'P', icon: mdiPencilOutline },
  { item: 'eraser', name: 'Eraser', shortcut: 'E', icon: mdiEraser },
  { item: 'arrow', name: 'Arrow', shortcut: 'A', icon: mdiArrowTopRight },
  {
    item: 'icon',
    name: 'Emoji and icons',
    shortcut: 'I',
    icon: mdiEmoticonHappyOutline,
  },
  { item: 'timer', name: 'Timer', shortcut: 'C', icon: mdiTimerOutline },
  {
    item: 'todo',
    name: 'To-do list',
    shortcut: 'K',
    icon: mdiFormatListChecks,
  },
  { item: 'parking', name: 'Parking lot', shortcut: 'L', icon: mdiParking },
  { item: 'inbox', name: 'Note inbox', shortcut: 'Q', icon: mdiQrcode },
  {
    item: 'pad',
    name: 'Note pad',
    shortcut: 'B',
    icon: mdiNoteMultipleOutline,
  },
  { item: 'table', name: 'Table', shortcut: 'G', icon: mdiTableLarge },
  { item: 'mindmap', name: 'Mind map', shortcut: 'M', icon: mdiGraphOutline },
  { item: 'image', name: 'Image', icon: mdiImageOutline },
  { item: 'video', name: 'Video', icon: mdiFilmstrip },
]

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
