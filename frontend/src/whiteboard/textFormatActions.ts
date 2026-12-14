/** Setting the format of shape text: from the panel of the selection bar and with Ctrl/Cmd+B, I and U. */

import { grownToFitText } from './geometry'
import { isLocked, type ShapeElement } from './model'
import type { BoardStore } from './store'
import {
  formatOf,
  withFormat,
  type TextFlag,
  type TextFormat,
} from './textFormat'

/** The shapes a format applies to: the one whose text is typed, otherwise the selected ones; never locked ones. */
export function formattableShapes(store: BoardStore): ShapeElement[] {
  const editing = store.editing !== null ? store.get(store.editing) : undefined
  const elements =
    editing !== undefined && editing.type === 'shape'
      ? [editing]
      : store.selected()
  return elements.filter(
    (element): element is ShapeElement =>
      element.type === 'shape' && !isLocked(element),
  )
}

/**
 * Changes parts of the format of the shapes, as one step for undo. A shape
 * grows to fit its text, as it does when the text is typed. While a text is
 * typed its step is open: the change becomes part of it, and typing goes on.
 */
export function formatShapes(store: BoardStore, change: Partial<TextFormat>) {
  if (!store.canEdit) {
    return
  }
  const shapes = formattableShapes(store)
  const apply = () => {
    for (const shape of shapes) {
      const formatted = withFormat(shape, change)
      if (formatted !== shape) {
        store.set(grownToFitText(formatted))
      }
    }
  }
  if (store.stepOpen) {
    apply()
  } else {
    store.run(apply)
  }
}

/** Whether every one of the shapes has the flag on; false when there are none. */
export function allHave(shapes: readonly ShapeElement[], flag: TextFlag) {
  return (
    shapes.length > 0 && shapes.every((shape) => formatOf(shape.data)[flag])
  )
}

/** Turns the flag on for all the shapes, or off when all of them have it already. */
export function toggleFlag(store: BoardStore, flag: TextFlag) {
  const on = !allHave(formattableShapes(store), flag)
  formatShapes(store, { [flag]: on })
}

/** The part of the format that every one of the shapes shares, or undefined when they differ. */
export function shared<K extends keyof TextFormat>(
  shapes: readonly ShapeElement[],
  part: K,
): TextFormat[K] | undefined {
  if (shapes.length === 0) {
    return undefined
  }
  const first = formatOf(shapes[0].data)[part]
  return shapes.every((shape) => formatOf(shape.data)[part] === first)
    ? first
    : undefined
}

const FLAG_KEYS: Record<string, TextFlag> = {
  b: 'bold',
  i: 'italic',
  u: 'underline',
}

/**
 * Ctrl/Cmd+B, I or U: toggles bold, italic or underline of the shapes and
 * reports that it did. Other keys, and these keys without shapes, are left to
 * others.
 */
export function formatKey(
  store: BoardStore,
  event: {
    key: string
    ctrlKey: boolean
    metaKey: boolean
    shiftKey: boolean
    altKey: boolean
    preventDefault: () => void
  },
): boolean {
  const flag = FLAG_KEYS[event.key.toLowerCase()]
  if (
    flag === undefined ||
    !(event.ctrlKey || event.metaKey) ||
    event.shiftKey ||
    event.altKey ||
    !store.canEdit ||
    formattableShapes(store).length === 0
  ) {
    return false
  }
  event.preventDefault()
  toggleFlag(store, flag)
  return true
}
