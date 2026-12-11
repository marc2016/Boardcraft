import { useEffect } from 'react'

import {
  deleteSelection,
  duplicateSelection,
  nudgeSelection,
  selectAll,
} from './actions'
import { isBox } from './model'
import type { BoardStore, Tool } from './store'

export const TOOL_KEYS: Record<string, Tool> = {
  v: 'select',
  h: 'hand',
  n: 'note',
  s: 'shape',
  t: 'text',
  p: 'pen',
  a: 'arrow',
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
        store.setTool(TOOL_KEYS[key])
        return
      }
      if (key === 'escape') {
        if (store.tool !== 'select') {
          store.setTool('select')
        } else {
          store.select([])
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
      switch (event.key) {
        case 'Delete':
        case 'Backspace':
          event.preventDefault()
          deleteSelection(store)
          break
        case 'Enter': {
          const selected = store.selected()
          if (selected.length === 1 && isBox(selected[0])) {
            event.preventDefault()
            store.startEditing(selected[0].id)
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
