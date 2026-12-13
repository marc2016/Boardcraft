/**
 * Groups: elements that carry the same `group` id in their data are selected,
 * moved, copied and deleted as one. There is no group element; a group is
 * simply the elements that share the id, and a group of one acts as an
 * element of its own. Groups are flat: grouping members of several groups
 * gives all of them one new id.
 */

import { currentMessages } from '@/i18n'

import { isLocked, newId, type BoardElement } from './model'
import type { BoardStore } from './store'

/** The group the element belongs to, if any. */
export function groupOf(element: BoardElement | undefined): string | undefined {
  return element?.data.group
}

/** The element put into a group, or taken out of its group with undefined; itself when nothing changes. */
export function withGroup<T extends BoardElement>(
  element: T,
  group: string | undefined,
): T {
  if (groupOf(element) === group) {
    return element
  }
  const data = { ...element.data }
  if (group === undefined) {
    delete data.group
  } else {
    data.group = group
  }
  return { ...element, data } as T
}

/** The ids of the elements of a group, in the order of the board. */
export function membersOf(
  elements: readonly BoardElement[],
  group: string,
): string[] {
  return elements
    .filter((element) => groupOf(element) === group)
    .map((element) => element.id)
}

/** The ids, with every other element of their groups added after them, each once. */
export function withGroups(
  store: BoardStore,
  ids: readonly string[],
): string[] {
  const groups = new Set(ids.flatMap((id) => groupOf(store.get(id)) ?? []))
  if (groups.size === 0) {
    return [...new Set(ids)]
  }
  const more = store
    .all()
    .filter((element) => groups.has(groupOf(element) ?? ''))
    .map((element) => element.id)
  return [...new Set([...ids, ...more])]
}

/**
 * The group that is open: the selection lies inside one group without being
 * all of it, so that clicks pick single members. Null when no group is open.
 */
export function openGroup(store: BoardStore): string | null {
  const selected = store.selected()
  if (selected.length === 0) {
    return null
  }
  const group = groupOf(selected[0])
  if (
    group === undefined ||
    selected.some((element) => groupOf(element) !== group)
  ) {
    return null
  }
  return membersOf(store.all(), group).length > selected.length ? group : null
}

/**
 * What a press on an element selects: inside an open group the element alone,
 * otherwise its whole group. `adding` (Shift, or picking several) toggles that
 * in the selection instead.
 */
export function pickFor(
  store: BoardStore,
  id: string,
  adding: boolean,
): string[] {
  const group = groupOf(store.get(id))
  const inside = group !== undefined && openGroup(store) === group
  const picked = inside ? [id] : withGroups(store, [id])
  if (!adding) {
    return picked
  }
  const selection = store.selection
  if (picked.every((other) => selection.includes(other))) {
    return selection.filter((other) => !picked.includes(other))
  }
  return [...selection, ...picked.filter((other) => !selection.includes(other))]
}

/**
 * What a press without dragging on a selected element of a selection of
 * several keeps: the element alone where the selection is its group as a
 * whole, which opens the group; otherwise its group.
 */
export function collapsedTo(store: BoardStore, id: string): string[] {
  const group = groupOf(store.get(id))
  if (group === undefined) {
    return [id]
  }
  const members = membersOf(store.all(), group)
  const selection = new Set(store.selection)
  const isTheGroup =
    members.length === selection.size &&
    members.every((member) => selection.has(member))
  return isTheGroup ? [id] : members
}

/** Whether an element is a note of a stack, which is a group of its own: see `stacks.ts`. */
function stacked(element: BoardElement): boolean {
  return element.type === 'note' && element.data.stacked === true
}

/** The selected elements that can be grouped: not locked, not a topic of a mind map, not in a stack. */
function groupable(store: BoardStore): BoardElement[] {
  return store
    .selected()
    .filter(
      (element) =>
        !isLocked(element) && element.type !== 'topic' && !stacked(element),
    )
}

/** Whether "Group" applies: two or more elements that are not one group already. */
export function canGroup(store: BoardStore): boolean {
  const elements = groupable(store)
  if (!store.canEdit || elements.length < 2) {
    return false
  }
  const group = groupOf(elements[0])
  return (
    group === undefined ||
    elements.some((element) => groupOf(element) !== group) ||
    membersOf(store.all(), group).length !== elements.length
  )
}

/** Whether "Ungroup" applies: a selected element belongs to a group. */
export function canUngroup(store: BoardStore): boolean {
  return (
    store.canEdit &&
    store
      .selected()
      .some(
        (element) =>
          !isLocked(element) &&
          !stacked(element) &&
          groupOf(element) !== undefined,
      )
  )
}

/** Puts the selected elements into one new group, as one step. */
export function groupSelection(store: BoardStore) {
  if (!canGroup(store)) {
    return
  }
  const elements = groupable(store)
  const group = newId()
  store.run(() =>
    elements.forEach((element) => store.set(withGroup(element, group))),
  )
  store.select(withGroups(store, store.selection))
  store.announce(currentMessages().board.announce.grouped(elements.length))
}

/** Takes the selected elements out of their groups, as one step. They stay selected. */
export function ungroupSelection(store: BoardStore) {
  if (!canUngroup(store)) {
    return
  }
  const elements = store
    .selected()
    .filter(
      (element) =>
        !isLocked(element) &&
        !stacked(element) &&
        groupOf(element) !== undefined,
    )
  store.run(() =>
    elements.forEach((element) => store.set(withGroup(element, undefined))),
  )
  store.announce(currentMessages().board.announce.ungrouped)
}

/** The copies with new groups: one new id for each group of the originals. */
export function regrouped<T extends BoardElement>(copies: readonly T[]): T[] {
  const ids = new Map<string, string>()
  return copies.map((copy) => {
    const group = groupOf(copy)
    if (group === undefined) {
      return copy
    }
    if (!ids.has(group)) {
      ids.set(group, newId())
    }
    return withGroup(copy, ids.get(group))
  })
}
