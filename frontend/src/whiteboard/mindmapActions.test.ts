import { describe, expect, it } from 'vitest'

import { line, topic } from '@/test/elements'

import {
  alignSelection,
  deleteSelection,
  duplicateSelection,
  nudgeSelection,
  typeText,
} from './actions'
import { contrast, rgbOf } from './contrast'
import {
  BRANCH_COLORS,
  CENTRE_COLOR,
  layoutOf,
  lookOf,
  topicSize,
} from './mindmap'
import {
  addChild,
  addSibling,
  dropBranch,
  markTopics,
  placeCentre,
  selectedTopics,
  toggleFold,
} from './mindmapActions'
import { pictureSvg } from './picture'
import { describeTopic } from './reading'
import type { BoardElement, TopicElement } from './model'
import { BoardStore } from './store'

function storeWith(...elements: BoardElement[]) {
  const store = new BoardStore()
  store.setRole('editor')
  store.run(() => elements.forEach((element) => store.set(element)))
  store.setView({ x: 0, y: 0, zoom: 1 })
  return store
}

/** Trip with Food (Pasta) on the right and Route on the left, laid out. */
function trip(): BoardStore {
  const store = storeWith(
    topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
    topic('food', { parent: 'trip', side: 'right', order: 0, color: 'blue' }),
    topic('pasta', { parent: 'food', order: 0 }),
    topic('route', { parent: 'trip', side: 'left', order: 1, color: 'green' }),
  )
  store.run(() => {
    for (const [id, place] of layoutOf(store.forest(), 'trip')) {
      const element = store.get(id) as TopicElement
      store.set({ ...element, data: { ...element.data, ...place } })
    }
  })
  return store
}

const data = (store: BoardStore, id: string) =>
  (store.get(id) as TopicElement).data

/** Adds a topic as the keys do and types its text. */
function typed(store: BoardStore, add: () => void, text: string): string {
  add()
  const id = store.editing!
  typeText(store, text)
  store.stopEditing()
  return id
}

describe('starting a map', () => {
  it('places a centre around the point, ready for typing, as one step', () => {
    const store = storeWith()
    placeCentre(store, { x: 100, y: 50 })
    const id = store.editing!
    const centre = data(store, id)
    expect(centre.parent).toBeUndefined()
    expect(centre.x + centre.w / 2).toBeCloseTo(100, 0)
    expect(store.selection).toEqual([id])
    typeText(store, 'Trip')
    store.stopEditing()
    store.undo()
    expect(store.get(id)).toBeUndefined()
  })
})

describe('adding topics', () => {
  it('adds a child with a free colour on the emptier side', () => {
    const store = trip()
    const id = typed(store, () => addChild(store, 'trip'), 'Beach')
    expect(data(store, id)).toMatchObject({ parent: 'trip', text: 'Beach' })
    // Food holds two topics on the right, Route one on the left.
    expect(data(store, id).side).toBe('left')
    expect(data(store, id).color).toBe(
      BRANCH_COLORS.find((color) => color !== 'blue' && color !== 'green'),
    )
  })

  it('adds a main topic in the direction the editor chose', () => {
    const store = trip()
    const up = typed(store, () => addChild(store, 'trip', 'up'), 'Sky')
    const down = typed(store, () => addChild(store, 'trip', 'down'), 'Sea')
    expect(data(store, up).side).toBe('up')
    expect(data(store, up).y + data(store, up).h).toBeLessThan(0)
    expect(data(store, down).y).toBeGreaterThan(44)
    // A child of a topic below grows downwards, a sibling stands beside it.
    const fish = typed(store, () => addChild(store, down, 'left'), 'Fish')
    expect(data(store, fish).parent).toBe(down)
    expect(data(store, fish).y).toBeGreaterThan(
      data(store, down).y + data(store, down).h,
    )
    const crab = typed(store, () => addSibling(store, fish), 'Crab')
    expect(data(store, crab).y).toBe(data(store, fish).y)
    expect(data(store, crab).x).toBeGreaterThan(
      data(store, fish).x + data(store, fish).w,
    )
  })

  it('adds a sibling right after a topic', () => {
    const store = trip()
    const first = typed(store, () => addChild(store, 'food'), 'Pizza')
    const between = typed(store, () => addSibling(store, 'pasta'), 'Salad')
    const children = store.forest().get('food')!.children
    expect(children).toEqual(['pasta', between, first])
  })

  it('takes back the topic, its text and the layout in one step', () => {
    const store = trip()
    const before = data(store, 'pasta')
    typed(store, () => addChild(store, 'food'), 'Pizza')
    expect(data(store, 'pasta').y).not.toBe(before.y)
    store.undo()
    expect(store.forest().get('food')!.children).toEqual(['pasta'])
    expect(data(store, 'pasta')).toMatchObject({ x: before.x, y: before.y })
    store.redo()
    expect(store.forest().get('food')!.children).toHaveLength(2)
  })

  it('unfolds a folded topic to add to it', () => {
    const store = trip()
    toggleFold(store, 'food')
    typed(store, () => addChild(store, 'food'), 'Pizza')
    expect(data(store, 'food').folded).toBe(false)
  })

  it('makes room for a longer text in the same step', () => {
    const store = trip()
    const id = typed(store, () => addChild(store, 'food'), 'Pizza')
    const pastaY = data(store, 'pasta').y
    store.startEditing(id)
    typeText(
      store,
      'A pizza with everything on it, and a long name that wraps over lines',
    )
    store.stopEditing()
    expect(data(store, id).h).toBeGreaterThan(40)
    expect(data(store, 'pasta').y).toBeLessThan(pastaY)
    store.undo()
    expect(data(store, 'pasta').y).toBe(pastaY)
  })
})

describe('folding', () => {
  it('hides the branch, closes the gap and is one step', () => {
    const store = trip()
    store.select(['pasta'])
    toggleFold(store, 'food')
    expect(data(store, 'food').folded).toBe(true)
    expect(store.isHidden('pasta')).toBe(true)
    expect(store.all().map((element) => element.id)).not.toContain('pasta')
    expect(store.selection).toEqual([])
    store.undo()
    expect(data(store, 'food').folded).toBe(false)
  })

  it('does not fold a centre or a topic without children', () => {
    const store = trip()
    toggleFold(store, 'trip')
    toggleFold(store, 'route')
    expect(data(store, 'trip').folded).toBe(false)
    expect(data(store, 'route').folded).toBe(false)
  })

  it('hides arrows attached to a hidden topic', () => {
    const store = trip()
    store.run(() =>
      store.set(line('arrow', { to: { x: 0, y: 0, element: 'pasta' } })),
    )
    toggleFold(store, 'food')
    expect(store.isHidden('arrow')).toBe(true)
  })
})

describe('deleting and duplicating', () => {
  it('deletes a branch, the hidden part too, and takes it back as one step', () => {
    const store = trip()
    toggleFold(store, 'food')
    store.select(['food'])
    deleteSelection(store)
    expect(store.get('food')).toBeUndefined()
    expect(store.get('pasta')).toBeUndefined()
    store.undo()
    expect(store.get('pasta')).toBeDefined()
  })

  it('duplicates a branch as a sibling after it, its children hanging from the copy', () => {
    const store = trip()
    store.select(['food'])
    duplicateSelection(store)
    const copy = store.selection[0]
    expect(copy).not.toBe('food')
    expect(store.forest().get('trip')!.children[1]).toBe(copy)
    const below = store.forest().get(copy)!.children
    expect(below).toHaveLength(1)
    expect(data(store, below[0]).text).toBe('pasta')
  })

  it('duplicates a centre as a new map', () => {
    const store = trip()
    store.select(['trip'])
    duplicateSelection(store)
    const copy = store.selection[0]
    expect(store.forest().get(copy)!.depth).toBe(0)
    expect(
      [...store.forest().values()].filter((node) => node.centre === copy),
    ).toHaveLength(4)
  })
})

describe('moving', () => {
  it('hangs a dropped branch from the topic it was dropped on', () => {
    const store = trip()
    const route = data(store, 'route')
    store.run(() =>
      dropBranch(store, 'pasta', {
        x: route.x + route.w / 2,
        y: route.y + route.h / 2,
      }),
    )
    expect(data(store, 'pasta').parent).toBe('route')
    expect(data(store, 'pasta').x).toBeLessThan(route.x)
  })

  it('moves a main topic to the other side of the centre', () => {
    const store = trip()
    store.run(() => dropBranch(store, 'food', { x: -400, y: 0 }))
    expect(data(store, 'food').side).toBe('left')
    expect(data(store, 'pasta').x).toBeLessThan(data(store, 'food').x)
  })

  it('moves a main topic below the centre', () => {
    const store = trip()
    store.run(() => dropBranch(store, 'food', { x: 60, y: 200 }))
    expect(data(store, 'food').side).toBe('down')
    expect(data(store, 'food').y).toBeGreaterThan(44)
    expect(data(store, 'pasta').y).toBeGreaterThan(
      data(store, 'food').y + data(store, 'food').h,
    )
  })

  it('keeps a main topic on the right when let go just below the right end of the centre', () => {
    const store = trip()
    store.run(() => dropBranch(store, 'food', { x: 150, y: 70 }))
    expect(data(store, 'food').side).toBe('right')
  })

  it('keeps the side when a main topic is reordered within a tall stack', () => {
    const store = trip()
    typed(store, () => addChild(store, 'trip', 'right'), 'A')
    typed(store, () => addChild(store, 'trip', 'right'), 'B')
    typed(store, () => addChild(store, 'trip', 'right'), 'C')
    const last = store.forest().get('trip')!.children.at(-1)!
    const top = data(store, 'food')
    store.run(() => dropBranch(store, last, { x: top.x + 10, y: top.y - 2 }))
    expect(data(store, last).side).toBe('right')
  })

  it('hangs a branch dropped on the centre on the side it was dropped on', () => {
    const store = trip()
    store.run(() => dropBranch(store, 'pasta', { x: 60, y: 40 }))
    expect(data(store, 'pasta')).toMatchObject({ parent: 'trip', side: 'down' })
  })

  it('never hangs a branch from its own branch', () => {
    const store = trip()
    const pasta = data(store, 'pasta')
    store.run(() =>
      dropBranch(store, 'food', {
        x: pasta.x + pasta.w / 2,
        y: pasta.y + pasta.h / 2,
      }),
    )
    expect(data(store, 'food').parent).toBe('trip')
  })

  it('puts a topic among its siblings by the height it was let go at', () => {
    const store = trip()
    typed(store, () => addChild(store, 'food'), 'Pizza')
    const food = data(store, 'food')
    store.run(() => dropBranch(store, 'pasta', { x: food.x + 300, y: 9999 }))
    const children = store.forest().get('food')!.children
    expect(children[children.length - 1]).toBe('pasta')
  })

  it('does not align or nudge topics out of the layout, but moves a whole map with its centre', () => {
    const store = trip()
    const pasta = data(store, 'pasta')
    store.select(['food', 'route'])
    alignSelection(store, 'left')
    expect(data(store, 'pasta')).toEqual(pasta)
    const foodX = data(store, 'food').x
    store.select(['food'])
    nudgeSelection(store, 10, 0)
    expect(data(store, 'food').x).toBe(foodX)
    expect(data(store, 'pasta')).toEqual(pasta)
    store.select(['trip'])
    nudgeSelection(store, 10, 0)
    expect(data(store, 'pasta').x).toBe(pasta.x + 10)
  })
})

describe('reading out and pictures', () => {
  it('says the text, level, children and folding of a topic', () => {
    const store = trip()
    expect(describeTopic('trip', store.forest())).toBe(
      'Mind map centre “trip”, 2 children',
    )
    toggleFold(store, 'food')
    expect(describeTopic('food', store.forest())).toBe(
      'Topic “food”, level 1, 1 child, folded, 1 hidden',
    )
  })

  it('draws branch lines and leaves folded branches out of a picture', () => {
    const store = trip()
    toggleFold(store, 'food')
    const svg = pictureSvg(
      store,
      { x: -400, y: -200, w: 800, h: 400 },
      800,
      400,
      '',
    )
    expect(svg).toContain('data-slot="branch-lines"')
    expect(svg).toContain('data-branch-to="food"')
    expect(svg).not.toContain('data-branch-to="pasta"')
    expect(svg).not.toContain('data-element="pasta"')
    expect(svg).not.toContain('data-topic-control')
  })
})

describe('the looks of topics', () => {
  it('keeps text readable on every colour a topic can have', () => {
    for (const color of [...BRANCH_COLORS, CENTRE_COLOR]) {
      for (const depth of [0, 1]) {
        const look = lookOf(depth, color)
        const fill = look.fill!
        const background = fill.startsWith('#')
          ? rgbOf(fill)
          : (fill.match(/\d+/g)!.map(Number) as unknown as [
              number,
              number,
              number,
            ])
        expect(
          contrast(rgbOf(look.text), background),
          `${color} at depth ${depth}`,
        ).toBeGreaterThanOrEqual(4.5)
      }
    }
  })
})

describe('marks on topics', () => {
  it('marks every selected topic in one step, with room for the mark', () => {
    const store = trip()
    const width = topicSize(data(store, 'pasta')).w
    store.select(['pasta', 'route'])
    markTopics(store, { emoji: '👎' })
    expect(data(store, 'pasta').emoji).toBe('👎')
    expect(data(store, 'route').emoji).toBe('👎')
    expect(data(store, 'pasta').w).toBeGreaterThan(width)
    store.undo()
    expect(data(store, 'pasta').emoji).toBeUndefined()
    expect(data(store, 'route').emoji).toBeUndefined()
    expect(data(store, 'pasta').w).toBe(100)
  })

  it('replaces an emoji by an icon, and removes the mark again', () => {
    const store = trip()
    store.select(['food'])
    markTopics(store, { emoji: '👍' })
    markTopics(store, { icon: 'lightbulb-outline' })
    expect(data(store, 'food').emoji).toBeUndefined()
    expect(data(store, 'food').icon).toBe('lightbulb-outline')
    markTopics(store, null)
    expect(data(store, 'food').icon).toBeUndefined()
    expect('icon' in data(store, 'food')).toBe(false)
  })

  it('marks nothing when an element other than a topic is selected', () => {
    const store = trip()
    store.run(() =>
      store.set(line('arrow', { to: { x: 0, y: 0, element: 'route' } })),
    )
    store.select(['food', 'arrow'])
    expect(selectedTopics(store)).toEqual([])
    markTopics(store, { emoji: '👍' })
    expect(data(store, 'food').emoji).toBeUndefined()
  })

  it('keeps the marks of a duplicated branch', () => {
    const store = trip()
    store.select(['pasta'])
    markTopics(store, { emoji: '✅' })
    store.select(['food'])
    duplicateSelection(store)
    const below = store.forest().get(store.selection[0])!.children
    expect(data(store, below[0]).emoji).toBe('✅')
  })

  it('reads the mark before the text', () => {
    const store = trip()
    store.select(['pasta'])
    markTopics(store, { icon: 'lightbulb-outline' })
    expect(describeTopic('pasta', store.forest())).toContain(
      'lightbulb outline pasta',
    )
  })

  it('draws the mark in exported pictures', () => {
    const store = trip()
    store.select(['pasta'])
    markTopics(store, { emoji: '👍' })
    const svg = pictureSvg(
      store,
      { x: -400, y: -200, w: 800, h: 400 },
      800,
      400,
      '',
    )
    expect(svg).toContain('data-slot="topic-mark"')
    expect(svg).toContain('data-mark="👍"')
  })
})
