/**
 * What a person does to a mind map: starting one, adding, folding, moving and
 * deleting topics, and walking the tree with the keys. Every change writes the
 * layout of its map in the same step, so that undo takes both back together and
 * the others receive the positions like any change; see design.md of
 * add-mind-maps.
 */

import { boundsOf, type Point } from './geometry'
import {
  branchOf,
  childrenOnSide,
  freeBranchColor,
  layoutOf,
  orderAfter,
  orderAt,
  sideForNewMain,
  siblingsOf,
  sizedTopic,
  topicTowards,
  type Forest,
  type TreeKey,
} from './mindmap'
import {
  newId,
  type BoardElement,
  type TopicElement,
  type TopicSide,
} from './model'
import { describeTopic } from './reading'
import type { BoardStore } from './store'

/** The one selected topic, if exactly one topic is selected. */
export function selectedTopic(store: BoardStore): TopicElement | undefined {
  if (store.selection.length !== 1) {
    return undefined
  }
  const element = store.get(store.selection[0])
  return element?.type === 'topic' && !store.isHidden(element.id)
    ? element
    : undefined
}

/**
 * Writes the layout of the map the topic belongs to: every topic whose place
 * changed is set. Inside a step.
 */
export function relayoutMap(store: BoardStore, id: string) {
  const forest = store.forest()
  const node = forest.get(id)
  if (node === undefined) {
    return
  }
  const places = layoutOf(forest, node.centre)
  for (const [topicId, place] of places) {
    const topic = store.get(topicId)
    if (
      topic?.type === 'topic' &&
      (topic.data.x !== place.x || topic.data.y !== place.y)
    ) {
      store.set(
        { ...topic, data: { ...topic.data, ...place } },
        { layout: true },
      )
    }
  }
}

/** A new centre with its middle at a point. */
export function newCentre(at: Point, z: number): TopicElement {
  const topic = sizedTopic({
    id: newId(),
    type: 'topic',
    z,
    version: 0,
    data: {
      x: 0,
      y: 0,
      w: 0,
      h: 0,
      text: '',
      side: 'right',
      order: 0,
      folded: false,
    },
  })
  return {
    ...topic,
    data: {
      ...topic.data,
      x: Math.round(at.x - topic.data.w / 2),
      y: Math.round(at.y - topic.data.h / 2),
    },
  }
}

/** Starts a mind map with its centre at a point, ready for typing. */
export function placeCentre(store: BoardStore, at: Point) {
  if (!store.canEdit) {
    return
  }
  const centre = newCentre(at, store.top())
  store.startEditing(centre.id, centre)
  store.select([centre.id])
  store.setTool('select')
}

/**
 * Hangs a new topic from `parentId` at `order`, unfolds the parent, lays the map
 * out and opens the new topic for typing, all in the step of the typing.
 */
function addTopic(
  store: BoardStore,
  parentId: string,
  order: number,
  side: TopicSide,
) {
  const forest = store.forest()
  const parent = forest.get(parentId)
  if (!store.canEdit || parent === undefined) {
    return
  }
  const main = parent.depth === 0
  const topic = sizedTopic({
    id: newId(),
    type: 'topic',
    z: store.top(),
    version: 0,
    data: {
      // Next to its topic until the layout places it.
      x: parent.topic.data.x,
      y: parent.topic.data.y,
      w: 0,
      h: 0,
      text: '',
      parent: parentId,
      side,
      order,
      folded: false,
      ...(main && { color: freeBranchColor(forest, parentId) }),
    },
  })
  store.startEditing(topic.id, topic)
  if (!store.stepOpen) {
    return
  }
  const above = store.get(parentId)
  if (above?.type === 'topic' && above.data.folded) {
    // A new topic is shown, also below a locked topic.
    store.set(
      { ...above, data: { ...above.data, folded: false } },
      { layout: true },
    )
  }
  relayoutMap(store, topic.id)
  store.select([topic.id])
}

/** Adds a child to a topic: last among its children, on the centre on the emptier side. */
export function addChild(store: BoardStore, id: string) {
  const forest = store.forest()
  const node = forest.get(id)
  if (node === undefined) {
    return
  }
  const side =
    node.depth === 0 ? sideForNewMain(forest, id) : (node.side ?? 'right')
  addTopic(
    store,
    id,
    orderAfter(
      forest,
      childrenOnSide(forest, id, node.depth === 0 ? side : undefined),
    ),
    side,
  )
}

/** Adds a sibling right below a topic; on the centre a main topic. */
export function addSibling(store: BoardStore, id: string) {
  const forest = store.forest()
  const node = forest.get(id)
  if (node === undefined) {
    return
  }
  if (node.parent === undefined) {
    addChild(store, id)
    return
  }
  addTopic(
    store,
    node.parent,
    orderAfter(forest, siblingsOf(forest, id), id),
    node.topic.data.side,
  )
}

/** Folds or unfolds the branch of a topic, as one step. A centre does not fold. */
export function toggleFold(store: BoardStore, id: string) {
  const forest = store.forest()
  const node = forest.get(id)
  if (
    !store.canEdit ||
    node === undefined ||
    node.parent === undefined ||
    node.children.length === 0
  ) {
    return
  }
  const folded = !node.topic.data.folded
  store.run(() => {
    store.set({ ...node.topic, data: { ...node.topic.data, folded } })
    relayoutMap(store, id)
  })
  store.announce(describeTopic(id, store.forest()))
}

/** Selects the topic an arrow key leads to from the selected topic, and says which. */
export function moveAlongTree(store: BoardStore, key: TreeKey): boolean {
  const topic = selectedTopic(store)
  if (topic === undefined) {
    return false
  }
  const forest = store.forest()
  const next = topicTowards(forest, topic.id, key)
  if (next !== topic.id) {
    store.select([next])
    store.setKeyboardFocus(next)
    store.announce(describeTopic(next, forest))
  }
  return true
}

/** Edits the selected topic, its text replaced by `text` when given. */
export function editTopic(store: BoardStore, id: string, text?: string) {
  if (!store.canEdit) {
    return
  }
  store.startEditing(id)
  if (text !== undefined) {
    typeTopicText(store, id, text)
  }
}

/** Sets the text of a topic being typed, with the size it takes and the layout of its map. Inside a step. */
export function typeTopicText(store: BoardStore, id: string, text: string) {
  const topic = store.get(id)
  if (topic?.type !== 'topic') {
    return
  }
  store.set(sizedTopic({ ...topic, data: { ...topic.data, text } }))
  relayoutMap(store, id)
}

/** The centres of the maps that topics among `ids` belong to and that keep some topic. */
function mapsTouched(forest: Forest, ids: Iterable<string>): string[] {
  const centres = new Set<string>()
  for (const id of ids) {
    const node = forest.get(id)
    if (node !== undefined) {
      centres.add(node.centre)
    }
  }
  return [...centres]
}

/**
 * Lays out the maps of the topics after they were deleted, moved or copied:
 * whatever topic of each map is still on the board. Inside a step.
 */
export function relayoutAround(
  store: BoardStore,
  before: Forest,
  ids: Iterable<string>,
) {
  for (const centre of mapsTouched(before, ids)) {
    const left = branchOf(before, centre).find(
      (id) => store.get(id)?.type === 'topic',
    )
    if (left !== undefined) {
      const centreNow = store.forest().get(left)?.centre
      if (centreNow !== undefined) {
        relayoutMap(store, centreNow)
      }
    }
  }
}

/**
 * Where a dragged branch goes when it is let go at `point`: hung from the topic
 * it was dropped on, to the other side of the centre, or to another place among
 * its siblings. Never into its own branch. Then its map is laid out. Inside the
 * step of the drag.
 */
export function dropBranch(store: BoardStore, id: string, point: Point) {
  const forest = store.forest()
  const node = forest.get(id)
  if (node === undefined || node.parent === undefined) {
    return
  }
  const own = new Set(branchOf(forest, id))
  const topic = node.topic
  const target = [...store.all()]
    .reverse()
    .find(
      (element): element is TopicElement =>
        element.type === 'topic' &&
        !own.has(element.id) &&
        forest.has(element.id) &&
        inside(boundsOf(element, store.scene), point),
    )
  const centre = forest.get(node.centre)!.topic
  const centreMiddle = centre.data.x + centre.data.w / 2
  let next: TopicElement = topic
  if (target !== undefined) {
    const targetNode = forest.get(target.id)!
    const side: TopicSide =
      targetNode.depth === 0
        ? point.x < target.data.x + target.data.w / 2
          ? 'left'
          : 'right'
        : (targetNode.side ?? 'right')
    const siblings = childrenOnSide(
      forest,
      target.id,
      targetNode.depth === 0 ? side : undefined,
    ).filter((other) => other !== id)
    next = {
      ...topic,
      data: {
        ...topic.data,
        parent: target.id,
        side,
        order: orderAfter(forest, siblings),
        ...(targetNode.depth === 0 &&
          topic.data.color === undefined && {
            color: freeBranchColor(forest, target.id),
          }),
      },
    }
  } else {
    const side: TopicSide =
      node.depth === 1
        ? point.x < centreMiddle
          ? 'left'
          : 'right'
        : (node.side ?? 'right')
    const parent = node.parent
    const siblings = childrenOnSide(
      forest,
      parent,
      node.depth === 1 ? side : undefined,
    ).filter((other) => other !== id)
    const middle = (other: string) => {
      const data = forest.get(other)!.topic.data
      return data.y + data.h / 2
    }
    const index = siblings.filter((other) => middle(other) < point.y).length
    next = {
      ...topic,
      data: { ...topic.data, side, order: orderAt(forest, siblings, index) },
    }
  }
  store.set(next)
  relayoutMap(store, id)
}

function inside(
  box: { x: number; y: number; w: number; h: number },
  point: Point,
): boolean {
  return (
    point.x >= box.x &&
    point.x <= box.x + box.w &&
    point.y >= box.y &&
    point.y <= box.y + box.h
  )
}

/**
 * Copies of topics for duplicating: a copied topic whose topic above is copied
 * too hangs from that copy; one whose topic above is not stays a sibling right
 * after its original. `copies` are the copies as made for everything else.
 */
export function copiedTopics(
  forest: Forest,
  originals: readonly BoardElement[],
  copies: BoardElement[],
  ids: ReadonlyMap<string, string>,
): BoardElement[] {
  return copies.map((copy, index) => {
    if (copy.type !== 'topic') {
      return copy
    }
    const original = originals[index] as TopicElement
    const node = forest.get(original.id)
    const parent = node?.parent
    if (parent === undefined) {
      return copy
    }
    if (ids.has(parent)) {
      return { ...copy, data: { ...copy.data, parent: ids.get(parent) } }
    }
    // A sibling right after its original, placed by the layout.
    return {
      ...copy,
      data: {
        ...copy.data,
        x: original.data.x,
        y: original.data.y,
        parent,
        order: orderAfter(forest, siblingsOf(forest, original.id), original.id),
      },
    }
  })
}
