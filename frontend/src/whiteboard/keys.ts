import { useEffect } from 'react'

import {
  deleteSelection,
  duplicateSelection,
  moveKeyboardFocus,
  nudgeSelection,
  selectAll,
  toggleKeyboardFocus,
} from './actions'
import { boundsOf, union } from './geometry'
import { hasText } from './model'
import type { BoardStore, Tool } from './store'

export const TOOL_KEYS: Record<string, Tool> = {
  v: 'select',
  h: 'hand',
  n: 'note',
  s: 'shape',
  t: 'text',
  p: 'pen',
  a: 'arrow',
  i: 'icon',
  c: 'timer',
  k: 'todo',
}

/** How far an arrow key moves the selection, alone and with Shift. */
const STEP = 1
const LARGE_STEP = 10

/** The keys of the board screen. Keys typed into a field, a dialog or a menu are theirs. */
export function useBoardKeys(store: BoardStore) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const from = event.target as HTMLElement
      if (
        from.closest?.(
          'input, textarea, select, [contenteditable="true"], [role="dialog"], [role="menu"]',
        )
      ) {
        return
      }
      const key = event.key.toLowerCase()
      if (event.ctrlKey || event.metaKey) {
        if (key === 'z') {
          event.preventDefault()
          if (event.shiftKey) {
            store.redo()
          } else {
            store.undo()
          }
        } else if (key === 'y') {
          event.preventDefault()
          store.redo()
        } else if (key === 'd') {
          event.preventDefault()
          duplicateSelection(store)
        } else if (key === 'a') {
          event.preventDefault()
          selectAll(store)
        }
        return
      }
      if (event.altKey) {
        return
      }
      if (key in TOOL_KEYS) {
        // The tool may open a field that takes the focus; the letter is not meant for it.
        event.preventDefault()
        store.setTool(TOOL_KEYS[key])
        return
      }
      if (key === 'escape') {
        if (store.tool !== 'select') {
          store.setTool('select')
        } else if (store.selection.length > 0) {
          store.select([])
        } else {
          store.setKeyboardFocus(null)
        }
        return
      }
      // Tab goes from element to element while the board has the focus, and then on to what follows it.
      if (event.key === 'Tab' && from.closest?.('[data-board-canvas]')) {
        if (moveKeyboardFocus(store, !event.shiftKey)) {
          event.preventDefault()
          revealKeyboardFocus(store)
        }
        return
      }
      // The keys below mean something else on a button: they belong to the board alone.
      const onBoard =
        from === document.body || from.closest?.('[data-board-canvas]') != null
      if (!onBoard) {
        return
      }
      const step = event.shiftKey ? LARGE_STEP : STEP
      if (
        event.key === 'ContextMenu' ||
        (event.key === 'F10' && event.shiftKey)
      ) {
        event.preventDefault()
        openMenuAtSelection(store)
        return
      }
      switch (event.key) {
        case ' ':
          // Held down, the space bar pans with the pointer: only the first press counts.
          if (!event.repeat && toggleKeyboardFocus(store)) {
            event.preventDefault()
          }
          break
        case 'Delete':
        case 'Backspace':
          event.preventDefault()
          deleteSelection(store)
          break
        case 'Enter': {
          // The text of the one selected element, or of the element reached with Tab while nothing else is selected.
          const focus =
            store.keyboardFocus !== null
              ? store.get(store.keyboardFocus)
              : undefined
          const selected = store.selected()
          const element =
            selected.length === 1
              ? selected[0]
              : selected.length === 0
                ? focus
                : undefined
          if (element !== undefined && hasText(element)) {
            event.preventDefault()
            store.select([element.id])
            store.startEditing(element.id)
          } else if (element?.type === 'timer' && store.canEdit) {
            event.preventDefault()
            store.select([element.id])
            store.setTimerSettings(element.id)
          } else if (element?.type === 'todo') {
            event.preventDefault()
            store.select([element.id])
            store.startEditingTodo(element.id)
          }
          break
        }
        case 'ArrowLeft':
          event.preventDefault()
          nudgeSelection(store, -step, 0)
          break
        case 'ArrowRight':
          event.preventDefault()
          nudgeSelection(store, step, 0)
          break
        case 'ArrowUp':
          event.preventDefault()
          nudgeSelection(store, 0, -step)
          break
        case 'ArrowDown':
          event.preventDefault()
          nudgeSelection(store, 0, step)
          break
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [store])
}

/** How far inside the board an element reached with Tab has to lie, clear of most of the islands. */
const REVEAL_MARGIN = 80

/** Moves the view so that the element with the focus of the keys is in sight, if it is not. The board fills the window. */
function revealKeyboardFocus(store: BoardStore) {
  const element =
    store.keyboardFocus === null ? undefined : store.get(store.keyboardFocus)
  if (element === undefined) {
    return
  }
  const box = store.boxToScreen(boundsOf(element, store.scene))
  const width = window.innerWidth
  const height = window.innerHeight
  const inSight =
    box.x >= REVEAL_MARGIN &&
    box.y >= REVEAL_MARGIN &&
    box.x + box.w <= width - REVEAL_MARGIN &&
    box.y + box.h <= height - REVEAL_MARGIN
  if (!inSight) {
    store.panBy(
      width / 2 - (box.x + box.w / 2),
      height / 2 - (box.y + box.h / 2),
    )
  }
}

/** Keeps a menu opened from the keys this far inside the window. */
const MENU_MARGIN = 8

/** Opens the menu of the selection at the middle of the selection on the screen, inside the window. */
function openMenuAtSelection(store: BoardStore) {
  const box = union(
    store.selected().map((element) => boundsOf(element, store.scene)),
  )
  if (!store.canEdit || box === null) {
    return
  }
  const onScreen = store.boxToScreen(box)
  const surface = document
    .querySelector('[data-board-canvas]')
    ?.getBoundingClientRect() ?? { left: 0, top: 0 }
  const clamp = (value: number, size: number) =>
    Math.min(Math.max(value, MENU_MARGIN), size - MENU_MARGIN)
  store.openMenu({
    x: clamp(surface.left + onScreen.x + onScreen.w / 2, window.innerWidth),
    y: clamp(surface.top + onScreen.y + onScreen.h / 2, window.innerHeight),
  })
}
