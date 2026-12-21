import { useEffect } from 'react'

import {
  connectedCopyTowards,
  deleteSelection,
  duplicateSelection,
  moveKeyboardFocus,
  nudgeSelection,
  selectAll,
  toggleKeyboardFocus,
  showEverything,
  toggleLockSelection,
} from './actions'
import { boundsOf, union } from './geometry'
import {
  addChild,
  addSibling,
  editTopic,
  moveAlongTree,
  selectedTopic,
  toggleFold,
} from './mindmapActions'
import { groupSelection, ungroupSelection } from './groups'
import type { TreeKey } from './mindmap'
import { isEditable } from './model'
import { tearOffBeside } from './pads'
import { takeDotBeside } from './dots'
import { formatKey } from './textFormatActions'
import type { BoardStore, Tool } from './store'

export const TOOL_KEYS: Record<string, Tool> = {
  v: 'select',
  h: 'hand',
  n: 'note',
  b: 'pad',
  d: 'dotpool',
  u: 'mood',
  r: 'ranking',
  y: 'poll',
  s: 'shape',
  t: 'text',
  p: 'pen',
  e: 'eraser',
  a: 'arrow',
  i: 'icon',
  c: 'timer',
  m: 'mindmap',
  l: 'parking',
  k: 'todo',
  q: 'inbox',
  g: 'table',
  z: 'timeline',
  x: 'matrix',
  o: 'anonymous',
  w: 'wheel',
}

/** The side of an element each arrow key points to. */
const ARROW_SIDES = {
  ArrowUp: 'top',
  ArrowRight: 'right',
  ArrowDown: 'bottom',
  ArrowLeft: 'left',
} as const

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
        if (formatKey(store, event)) {
          return
        }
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
        } else if (key === 'g') {
          event.preventDefault()
          if (event.shiftKey) {
            ungroupSelection(store)
          } else {
            groupSelection(store)
          }
        } else if (key === 'l' && event.shiftKey) {
          event.preventDefault()
          toggleLockSelection(store)
        } else if (event.key === '/') {
          const topic = selectedTopic(store)
          if (topic !== undefined) {
            event.preventDefault()
            toggleFold(store, topic.id)
          }
        }
        return
      }
      if (event.altKey) {
        // Alt+Shift+arrow: what a click on the docking marker of that side does.
        if (
          event.shiftKey &&
          event.key in ARROW_SIDES &&
          (from === document.body ||
            from.closest?.('[data-board-canvas]') != null) &&
          connectedCopyTowards(
            store,
            ARROW_SIDES[event.key as keyof typeof ARROW_SIDES],
          )
        ) {
          event.preventDefault()
          return
        }
        // Alt+arrow (Option+arrow on a Mac) on a centre adds a main topic that way, instead of going back in history.
        if (
          event.key in TREE_KEYS &&
          !event.shiftKey &&
          (from === document.body ||
            from.closest?.('[data-board-canvas]') != null) &&
          addMainTowards(store, TREE_KEYS[event.key as keyof typeof TREE_KEYS])
        ) {
          event.preventDefault()
        }
        return
      }
      // With one topic of a mind map selected, the keys grow and walk the map.
      if (
        (from === document.body ||
          from.closest?.('[data-board-canvas]') != null) &&
        topicKey(store, event)
      ) {
        event.preventDefault()
        return
      }
      // Letters typed after the colon, before the picker has loaded, belong to its search.
      if (
        store.glyphSearch !== null &&
        store.tool === 'icon' &&
        event.key.length === 1
      ) {
        event.preventDefault()
        store.typeIntoEmojiSearch(event.key)
        return
      }
      // A colon starts a search of emoji, as in chat apps; the letters after it go into the search.
      if (event.key === ':' && store.canEdit) {
        event.preventDefault()
        store.searchEmojiFor(':')
        return
      }
      // Shift+1 shows everything on the board, as in other whiteboards; the code, since the key differs by layout.
      if (event.code === 'Digit1' && event.shiftKey) {
        event.preventDefault()
        showEverything(store)
        return
      }
      // Shift+P points everybody on the board to the selection; plain P is the pen.
      if (event.code === 'KeyP' && event.shiftKey) {
        if (store.selection.length > 0) {
          event.preventDefault()
          store.highlight(store.selection)
        }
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
          if (element !== undefined && isEditable(element)) {
            event.preventDefault()
            store.select([element.id])
            store.startEditing(element.id)
          } else if (element?.type === 'table' && store.canEdit) {
            // Enter opens the name of the first column; Tab in it goes on to the next name.
            event.preventDefault()
            store.select([element.id])
            store.startEditingPart(element.id, {
              kind: 'column',
              id: element.data.columns[0].id,
            })
          } else if (element?.type === 'matrix' && store.canEdit) {
            // Enter opens the title of the first quadrant; Tab in it goes on to the next name.
            event.preventDefault()
            store.select([element.id])
            store.startEditingPart(element.id, { kind: 'matrix', id: 'q0' })
          } else if (element?.type === 'pad' && store.canEdit) {
            event.preventDefault()
            store.select([element.id])
            tearOffBeside(store)
          } else if (element?.type === 'dotpool' && store.canEdit) {
            event.preventDefault()
            store.select([element.id])
            takeDotBeside(store)
          } else if (element?.type === 'timer' && store.canEdit) {
            event.preventDefault()
            store.select([element.id])
            store.setTimerSettings(element.id)
          } else if (element?.type === 'todo') {
            event.preventDefault()
            store.select([element.id])
            store.startEditingTodo(element.id)
          } else if (element?.type === 'ranking') {
            event.preventDefault()
            store.select([element.id])
            store.startEditingRanking(
              element.id,
              element.data.entries[0]?.id ?? 'title',
            )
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

const TREE_KEYS = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
} as const

/** Adds a main topic towards `side` if the one selected topic is a centre. Whether it did. */
function addMainTowards(store: BoardStore, side: TreeKey): boolean {
  const topic = selectedTopic(store)
  if (
    topic === undefined ||
    !store.canEdit ||
    store.forest().get(topic.id)?.parent !== undefined
  ) {
    return false
  }
  addChild(store, topic.id, side)
  return true
}

/**
 * The keys for the one selected topic: Tab adds a child, Enter a sibling, F2 and
 * typing edit it, the arrow keys walk the tree. Whether the key was taken.
 */
function topicKey(store: BoardStore, event: KeyboardEvent): boolean {
  const topic = selectedTopic(store)
  if (topic === undefined) {
    return false
  }
  if (event.key in TREE_KEYS) {
    return moveAlongTree(store, TREE_KEYS[event.key as keyof typeof TREE_KEYS])
  }
  if (!store.canEdit) {
    return false
  }
  if (event.key === 'Tab' && !event.shiftKey) {
    addChild(store, topic.id)
    return true
  }
  if (event.key === 'Enter' && !event.shiftKey) {
    addSibling(store, topic.id)
    return true
  }
  if (event.key === 'F2') {
    editTopic(store, topic.id)
    return true
  }
  // A printable character starts the text anew; the space bar keeps its meaning on the board.
  if (event.key.length === 1 && event.key !== ' ' && !event.repeat) {
    editTopic(store, topic.id, event.key)
    return true
  }
  return false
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
