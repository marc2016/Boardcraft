/**
 * Stacks: sticky notes piled on each other like a real pad of Post-its. A
 * stack is a group (see `groups.ts`) whose members are notes that carry
 * `stacked` and lie at the same place; the one with the highest order is on
 * top. Being a group, a stack is selected, moved, copied and deleted as one,
 * and a second click on it picks the top note alone, which can then be pulled
 * off. A stack of one is a plain note.
 */

import { currentMessages } from '@/i18n'

import { elementAt } from './geometry'
import { groupOf, membersOf } from './groups'
import { isLocked, newId, type BoardElement, type NoteElement } from './model'
import type { BoardStore } from './store'

/** The room between spread notes, in board units. */
export const SPREAD_GAP = 16
/** How far each note below the top one shows, in board units. */
export const STACK_EDGE = 4
/** How many notes below the top one show an edge. */
export const STACK_EDGES = 3

/** Where a note lies in its stack: 0 is the top; `count` is how many the stack holds. */
export interface StackPlace {
  stack: string
  depth: number
  count: number
}

function isStackedNote(
  element: BoardElement | undefined,
): element is NoteElement {
  return (
    element?.type === 'note' &&
    element.data.stacked === true &&
    element.data.group !== undefined
  )
}

/** The place of every note that lies in a stack of two or more, by id. */
export function stackPlaces(
  elements: readonly BoardElement[],
): Map<string, StackPlace> {
  const stacks = new Map<string, NoteElement[]>()
  for (const element of elements) {
    if (isStackedNote(element)) {
      const stack = element.data.group as string
      stacks.set(stack, [...(stacks.get(stack) ?? []), element])
    }
  }
  const places = new Map<string, StackPlace>()
  for (const [stack, notes] of stacks) {
    if (notes.length < 2) {
      continue
    }
    const fromTop = [...notes].sort((a, b) => b.z - a.z)
    fromTop.forEach((note, depth) =>
      places.set(note.id, { stack, depth, count: notes.length }),
    )
  }
  return places
}

/** The notes of a stack, from the top down. */
export function stackOf(store: BoardStore, stack: string): NoteElement[] {
  return membersOf(store.all(), stack)
    .map((id) => store.get(id))
    .filter(isStackedNote)
    .sort((a, b) => b.z - a.z)
}

/** The stacks of two or more that the selection holds whole. */
export function selectedStacks(store: BoardStore): string[] {
  const places = stackPlaces(store.all())
  const selection = new Set(store.selection)
  const stacks = new Set(
    store.selection.flatMap((id) => places.get(id)?.stack ?? []),
  )
  return [...stacks].filter((stack) =>
    membersOf(store.all(), stack).every((id) => selection.has(id)),
  )
}

/** Whether an element lies in a stack of two or more. */
export function inStack(store: BoardStore, element: BoardElement): boolean {
  if (!isStackedNote(element)) {
    return false
  }
  return membersOf(store.all(), element.data.group as string).length > 1
}

/** A note put on a stack, or taken off it with undefined; itself when nothing changes. */
function withStack(note: NoteElement, stack: string | undefined): NoteElement {
  const data = { ...note.data }
  if (stack === undefined) {
    if (data.stacked === undefined && data.group === undefined) {
      return note
    }
    delete data.stacked
    delete data.group
  } else {
    data.stacked = true
    data.group = stack
  }
  return { ...note, data }
}

/** Notes that can go onto a stack: unlocked notes in no group, or in a stack. */
function stackable(elements: readonly BoardElement[]) {
  return elements.every(
    (element) =>
      element.type === 'note' &&
      !isLocked(element) &&
      (groupOf(element) === undefined || isStackedNote(element)),
  )
}

/** Whether "Stack" applies: two or more unlocked notes, not already one stack. */
export function canStack(store: BoardStore): boolean {
  const selected = store.selected()
  if (!store.canEdit || selected.length < 2 || !stackable(selected)) {
    return false
  }
  const stacks = new Set(
    selected.map((note) => (isStackedNote(note) ? note.data.group : '')),
  )
  return stacks.size > 1 || stacks.has('')
}

/**
 * Lays notes on the pile of `base`, above it, in the order given; the stack
 * keeps `base`'s id if it is one. Must run inside a step.
 */
function pile(
  store: BoardStore,
  base: NoteElement,
  notes: readonly NoteElement[],
) {
  const stack = isStackedNote(base) ? (base.data.group as string) : newId()
  const bottom = isStackedNote(base) ? stackOf(store, stack) : [base]
  const old = new Set(
    notes.flatMap((note) => (isStackedNote(note) ? [note.data.group] : [])),
  )
  let z = store.top()
  for (const note of bottom) {
    store.set(withStack(note, stack))
  }
  for (const note of notes) {
    if (note.id === base.id || groupOf(note) === stack) {
      continue
    }
    const { x, y } = base.data
    store.set(
      withStack({ ...note, z: z++, data: { ...note.data, x, y } }, stack),
    )
  }
  // Members of other stacks that were not taken along stay a stack of their own.
  for (const other of old) {
    if (other !== stack) {
      unstackIfAlone(store, other as string)
    }
  }
  return stack
}

/** Puts the selected notes on one stack, at the place of the lowest, as one step. */
export function stackSelection(store: BoardStore) {
  if (!canStack(store)) {
    return
  }
  const notes = store.selected() as NoteElement[]
  const ordered = [...notes].sort((a, b) => a.z - b.z)
  const base = ordered[0]
  // Whole stacks keep their order; the lowest note decides the place.
  const rest = ordered.slice(1)
  store.run(() => pile(store, base, rest))
  store.select(membersOf(store.all(), groupOf(store.get(base.id)) as string))
  store.announce(currentMessages().board.announce.stacked(notes.length))
}

/** Takes the last note off a stack that holds only one any more. Must run inside a step. */
function unstackIfAlone(store: BoardStore, stack: string) {
  const left = membersOf(store.all(), stack)
  if (left.length === 1) {
    const note = store.get(left[0])
    if (note?.type === 'note') {
      store.set(withStack(note, undefined))
    }
  }
}

/**
 * After a move, inside its step: notes let go on another note are piled on
 * it; stacked notes moved away from the rest of their stack leave it. `point`
 * is where the pointer was let go, on the board.
 */
export function settleStacks(
  store: BoardStore,
  movedIds: readonly string[],
  point: { x: number; y: number },
) {
  const moved = movedIds.flatMap((id) => store.get(id) ?? [])
  if (moved.length === 0) {
    return
  }
  const ids = new Set(movedIds)
  if (stackable(moved)) {
    const target = elementAt(
      store.all(),
      point,
      0,
      store.scene,
      (element) => !ids.has(element.id),
    )
    if (
      target?.type === 'note' &&
      !isLocked(target) &&
      (groupOf(target) === undefined || isStackedNote(target))
    ) {
      const notes = [...(moved as NoteElement[])].sort((a, b) => a.z - b.z)
      const base = isStackedNote(target)
        ? stackOf(store, target.data.group as string)[0]
        : target
      pile(store, base, notes)
      store.select(
        membersOf(store.all(), groupOf(store.get(base.id)) as string),
      )
      store.announce(currentMessages().board.announce.stacked(notes.length))
      return
    }
  }
  // Notes pulled off a stack: moved without the rest of it.
  const stacks = new Set(
    moved.flatMap((element) =>
      isStackedNote(element) ? [element.data.group as string] : [],
    ),
  )
  for (const stack of stacks) {
    const members = membersOf(store.all(), stack)
    if (members.every((id) => ids.has(id))) {
      continue
    }
    for (const id of members) {
      const note = store.get(id)
      if (ids.has(id) && note?.type === 'note') {
        store.set(withStack(note, undefined))
      }
    }
    unstackIfAlone(store, stack)
  }
}

/** Whether "Spread" applies: the selection holds a whole stack. */
export function canSpread(store: BoardStore): boolean {
  return store.canEdit && selectedStacks(store).length > 0
}

/**
 * Lays the notes of the selected stacks out side by side, from the top note
 * on, starting where the stack lies: in a row, or in a grid about as wide as
 * high. They are no stack any more. One step; the notes stay selected.
 */
export function spreadSelection(store: BoardStore, into: 'row' | 'grid') {
  const stacks = selectedStacks(store)
  if (!store.canEdit || stacks.length === 0) {
    return
  }
  let count = 0
  store.run(() => {
    for (const stack of stacks) {
      const notes = stackOf(store, stack)
      const { x, y } = notes[0].data
      const columns =
        into === 'row' ? notes.length : Math.ceil(Math.sqrt(notes.length))
      const w = Math.max(...notes.map((note) => note.data.w)) + SPREAD_GAP
      const h = Math.max(...notes.map((note) => note.data.h)) + SPREAD_GAP
      notes.forEach((note, index) => {
        const column = index % columns
        const row = Math.floor(index / columns)
        store.set(
          withStack(
            {
              ...note,
              data: { ...note.data, x: x + column * w, y: y + row * h },
            },
            undefined,
          ),
        )
      })
      count += notes.length
    }
  })
  store.announce(currentMessages().board.announce.spread(count))
}

/**
 * Takes the top note off the selected stack and lays it beside the stack,
 * selected. One step.
 */
export function takeTopNote(store: BoardStore) {
  const [stack] = selectedStacks(store)
  if (!store.canEdit || stack === undefined) {
    return
  }
  const [top, ...rest] = stackOf(store, stack)
  store.run(() => {
    store.set(
      withStack(
        {
          ...top,
          data: {
            ...top.data,
            x:
              top.data.x +
              Math.max(...rest.map((note) => note.data.w), top.data.w) +
              SPREAD_GAP,
          },
        },
        undefined,
      ),
    )
    unstackIfAlone(store, stack)
  })
  store.select([top.id])
  store.announce(currentMessages().board.announce.tookTop)
}
