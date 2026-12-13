import { describe, expect, it } from 'vitest'

import { line, note, topic } from '@/test/elements'

import {
  BRANCH_COLORS,
  CENTRE_COLOR,
  TOPIC_MAX_WIDTH,
  branchOf,
  branchWidth,
  countBelow,
  forestOf,
  freeBranchColor,
  hiddenIds,
  layoutOf,
  mapOf,
  markSpace,
  orderAfter,
  orderAt,
  sideForNewMain,
  sizedTopic,
  topicColor,
  topicSize,
  topicTowards,
  type Forest,
} from './mindmap'
import type { TopicElement } from './model'

/** Trip with Food (Pasta, Pizza) on the right and Route on the left. */
function trip(): TopicElement[] {
  return [
    topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
    topic('food', { parent: 'trip', side: 'right', order: 0, color: 'blue' }),
    topic('pasta', { parent: 'food', order: 0 }),
    topic('pizza', { parent: 'food', order: 1 }),
    topic('route', { parent: 'trip', side: 'left', order: 1, color: 'green' }),
  ]
}

function overlap(
  a: { x: number; y: number; w: number; h: number },
  b: { x: number; y: number; w: number; h: number },
): boolean {
  return (
    a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
  )
}

/** The topics at the places the layout gives them. */
function laidOut(topics: TopicElement[], centre: string): TopicElement[] {
  const forest = forestOf(topics)
  const places = layoutOf(forest, centre)
  return topics
    .filter((one) => places.has(one.id))
    .map((one) => ({ ...one, data: { ...one.data, ...places.get(one.id)! } }))
}

describe('the tree of a mind map', () => {
  it('knows the centre, depth, main topic, side and children in order', () => {
    const forest = forestOf(trip())
    expect(forest.get('trip')).toMatchObject({ depth: 0, centre: 'trip' })
    expect(forest.get('trip')!.children).toEqual(['food', 'route'])
    expect(forest.get('pizza')).toMatchObject({
      depth: 2,
      centre: 'trip',
      main: 'food',
      side: 'right',
      parent: 'food',
    })
    expect(forest.get('route')!.side).toBe('left')
    expect(branchOf(forest, 'food')).toEqual(['food', 'pasta', 'pizza'])
    expect(countBelow(forest, 'trip')).toBe(4)
    expect(mapOf(forest, 'pizza')).toHaveLength(5)
  })

  it('breaks equal orders by id, the same for everybody', () => {
    const a = forestOf([
      topic('c'),
      topic('y', { parent: 'c', order: 1 }),
      topic('x', { parent: 'c', order: 1 }),
    ])
    const b = forestOf([
      topic('x', { parent: 'c', order: 1 }),
      topic('c'),
      topic('y', { parent: 'c', order: 1 }),
    ])
    expect(a.get('c')!.children).toEqual(['x', 'y'])
    expect(b.get('c')!.children).toEqual(['x', 'y'])
  })

  it('makes a topic whose topic above is gone a centre', () => {
    const forest = forestOf([topic('lost', { parent: 'gone' })])
    expect(forest.get('lost')).toMatchObject({ depth: 0, parent: undefined })
  })

  it('takes only topics as the topic above', () => {
    const forest = forestOf([note('n'), topic('t', { parent: 'n' })])
    expect(forest.get('t')!.depth).toBe(0)
  })

  it('makes the topic with the smallest id of a ring its centre', () => {
    const forest = forestOf([
      topic('b', { parent: 'a' }),
      topic('a', { parent: 'c' }),
      topic('c', { parent: 'b' }),
      topic('d', { parent: 'c' }),
    ])
    expect(forest.get('a')!.depth).toBe(0)
    expect(forest.get('b')!.depth).toBe(1)
    expect(forest.get('c')!.depth).toBe(2)
    expect(forest.get('d')!.depth).toBe(3)
  })

  it('hides what lies below a folded topic, and lines to it', () => {
    const topics = trip()
    topics[1] = { ...topics[1], data: { ...topics[1].data, folded: true } }
    const arrow = line('arrow', { to: { x: 0, y: 0, element: 'pasta' } })
    const elements = [...topics, arrow]
    const hidden = hiddenIds(elements, forestOf(elements))
    expect([...hidden].sort()).toEqual(['arrow', 'pasta', 'pizza'])
  })

  it('does not fold a centre', () => {
    const topics = trip()
    topics[0] = { ...topics[0], data: { ...topics[0].data, folded: true } }
    expect(hiddenIds(topics, forestOf(topics)).size).toBe(0)
  })
})

describe('the layout of a mind map', () => {
  it('puts main topics right and left of the centre, children beside them', () => {
    const shown = laidOut(trip(), 'trip')
    const at = (id: string) => shown.find((one) => one.id === id)!.data
    expect(at('trip')).toMatchObject({ x: 0, y: 0 })
    expect(at('food').x).toBeGreaterThan(at('trip').x + at('trip').w)
    expect(at('route').x + at('route').w).toBeLessThan(at('trip').x)
    expect(at('pasta').x).toBeGreaterThan(at('food').x + at('food').w)
    expect(at('pasta').y).toBeLessThan(at('pizza').y)
    // A topic lies in the middle of its children.
    const middle = (id: string) => at(id).y + at(id).h / 2
    expect(middle('food')).toBeCloseTo(
      (middle('pasta') + middle('pizza')) / 2,
      0,
    )
  })

  it('keeps the places of maps that only grow right and left', () => {
    const topics = [
      ...trip(),
      topic('beach', { parent: 'trip', side: 'right', order: 2, h: 60 }),
      topic('sand', { parent: 'beach', order: 0, w: 160 }),
      topic('map', { parent: 'route', order: 0 }),
      topic('car', { parent: 'route', order: 1, h: 48 }),
      topic('fuel', { parent: 'car', order: 0 }),
    ]
    expect(Object.fromEntries(layoutOf(forestOf(topics), 'trip')))
      .toMatchInlineSnapshot(`
        {
          "beach": {
            "x": 192,
            "y": 39,
          },
          "car": {
            "x": -312,
            "y": 18,
          },
          "food": {
            "x": 192,
            "y": -35,
          },
          "fuel": {
            "x": -452,
            "y": 27,
          },
          "map": {
            "x": -312,
            "y": -22,
          },
          "pasta": {
            "x": 332,
            "y": -55,
          },
          "pizza": {
            "x": 332,
            "y": -15,
          },
          "route": {
            "x": -172,
            "y": 7,
          },
          "sand": {
            "x": 332,
            "y": 54,
          },
          "trip": {
            "x": 0,
            "y": 0,
          },
        }
      `)
  })

  it('never lets two shown topics overlap, whatever the map', () => {
    let seed = 7
    const random = () => {
      seed = (seed * 16807) % 2147483647
      return seed / 2147483647
    }
    for (let round = 0; round < 30; round++) {
      const topics: TopicElement[] = [topic('t0', { x: 500, y: 300 })]
      for (let i = 1; i < 40; i++) {
        const parent = topics[Math.floor(random() * topics.length)]
        topics.push(
          topic(`t${i}`, {
            parent: parent.id,
            side: (['left', 'right', 'up', 'down'] as const)[
              Math.floor(random() * 4)
            ],
            order: Math.floor(random() * 5),
            w: 40 + Math.floor(random() * 200),
            h: 24 + Math.floor(random() * 60),
            folded: random() < 0.1,
          }),
        )
      }
      const shown = laidOut(topics, 't0')
      for (let i = 0; i < shown.length; i++) {
        for (let j = i + 1; j < shown.length; j++) {
          expect(
            overlap(shown[i].data, shown[j].data),
            `${shown[i].id} and ${shown[j].id} in round ${round}`,
          ).toBe(false)
        }
      }
    }
  })

  it('puts main topics above and below the centre, children side by side', () => {
    const topics = [
      topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
      topic('food', { parent: 'trip', side: 'down', order: 0 }),
      topic('pasta', { parent: 'food', order: 0 }),
      topic('pizza', { parent: 'food', order: 1 }),
      topic('sky', { parent: 'trip', side: 'up', order: 1 }),
    ]
    const shown = laidOut(topics, 'trip')
    const at = (id: string) => shown.find((one) => one.id === id)!.data
    expect(at('food').y).toBeGreaterThan(at('trip').y + at('trip').h)
    expect(at('pasta').y).toBeGreaterThan(at('food').y + at('food').h)
    expect(at('pasta').y).toBe(at('pizza').y)
    expect(at('pasta').x + at('pasta').w).toBeLessThan(at('pizza').x)
    expect(at('sky').y + at('sky').h).toBeLessThan(at('trip').y)
    // A topic lies in the middle of its children, and the main topics in the middle of the centre.
    const middle = (id: string) => at(id).x + at(id).w / 2
    expect(middle('food')).toBeCloseTo(
      (middle('pasta') + middle('pizza')) / 2,
      0,
    )
    expect(middle('food')).toBeCloseTo(middle('trip'), 0)
    expect(middle('sky')).toBeCloseTo(middle('trip'), 0)
  })

  it('keeps branches below clear of tall branches on the right and left', () => {
    const topics = [
      topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
      ...['a', 'b', 'c', 'd', 'e'].map((id, order) =>
        topic(id, { parent: 'trip', side: 'right', order, h: 40 }),
      ),
      ...['f', 'g', 'h', 'i'].map((id, order) =>
        topic(id, { parent: 'trip', side: 'left', order, h: 40 }),
      ),
      topic('down', { parent: 'trip', side: 'down', order: 9 }),
      ...['j', 'k', 'l', 'm'].map((id, order) =>
        topic(id, { parent: 'down', order, w: 140 }),
      ),
    ]
    const shown = laidOut(topics, 'trip')
    for (let i = 0; i < shown.length; i++) {
      for (let j = i + 1; j < shown.length; j++) {
        expect(overlap(shown[i].data, shown[j].data)).toBe(false)
      }
    }
    // A narrow branch below stays right under the centre.
    const narrow = laidOut(topics.slice(0, 11), 'trip')
    const down = narrow.find((one) => one.id === 'down')!.data
    expect(down.y).toBe(44 + 48)
  })

  it('does not depend on the order the topics come in', () => {
    const forward = layoutOf(forestOf(trip()), 'trip')
    const backward = layoutOf(forestOf(trip().reverse()), 'trip')
    expect(backward).toEqual(forward)
  })

  it('closes the gap of a folded branch', () => {
    const topics = [
      ...trip(),
      topic('beach', { parent: 'trip', side: 'right', order: 2 }),
    ]
    const open = layoutOf(forestOf(topics), 'trip')
    topics[1] = { ...topics[1], data: { ...topics[1].data, folded: true } }
    const folded = layoutOf(forestOf(topics), 'trip')
    expect(folded.has('pasta')).toBe(false)
    expect(folded.get('beach')!.y - folded.get('food')!.y).toBeLessThan(
      open.get('beach')!.y - open.get('food')!.y,
    )
  })
})

describe('colours, widths and order', () => {
  it('gives the branch the colour of its main topic', () => {
    const forest = forestOf(trip())
    expect(topicColor(forest, 'trip')).toBe(CENTRE_COLOR)
    expect(topicColor(forest, 'pizza')).toBe('blue')
    expect(topicColor(forest, 'route')).toBe('green')
  })

  it('offers the first colour no main topic has', () => {
    const forest = forestOf(trip())
    expect(freeBranchColor(forest, 'trip')).toBe(
      BRANCH_COLORS.find((color) => color !== 'blue' && color !== 'green'),
    )
  })

  it('draws lines thinner further out', () => {
    expect(branchWidth(1)).toBeGreaterThan(branchWidth(2))
    expect(branchWidth(2)).toBeGreaterThan(branchWidth(3))
    expect(branchWidth(3)).toBeGreaterThanOrEqual(branchWidth(9))
  })

  it('puts a new topic between siblings or at the end', () => {
    const forest: Forest = forestOf(trip())
    const siblings = forest.get('food')!.children
    expect(orderAfter(forest, siblings, 'pasta')).toBe(0.5)
    expect(orderAfter(forest, siblings, 'pizza')).toBe(2)
    expect(orderAfter(forest, siblings)).toBe(2)
    expect(orderAt(forest, siblings, 0)).toBe(-1)
    expect(orderAt(forest, siblings, 1)).toBe(0.5)
    expect(orderAt(forest, siblings, 2)).toBe(2)
  })

  it('places a new main topic on the side with fewer topics', () => {
    // Three topics on the right (Food with two children), one on the left.
    expect(sideForNewMain(forestOf(trip()), 'trip')).toBe('left')
    expect(sideForNewMain(forestOf([topic('c')]), 'c')).toBe('right')
  })

  it('never chooses up or down for a new main topic', () => {
    const topics = [
      topic('c'),
      topic('a', { parent: 'c', side: 'up', order: 0 }),
      topic('b', { parent: 'c', side: 'up', order: 1 }),
      topic('d', { parent: 'c', side: 'left', order: 2 }),
    ]
    expect(sideForNewMain(forestOf(topics), 'c')).toBe('right')
  })
})

describe('moving along the tree with the arrow keys', () => {
  const forest = forestOf(trip())

  it('goes from the centre to the first main topic of a side', () => {
    expect(topicTowards(forest, 'trip', 'right')).toBe('food')
    expect(topicTowards(forest, 'trip', 'left')).toBe('route')
    expect(topicTowards(forest, 'trip', 'up')).toBe('trip')
  })

  it('goes away from the centre to the first child and back', () => {
    expect(topicTowards(forest, 'food', 'right')).toBe('pasta')
    expect(topicTowards(forest, 'pasta', 'left')).toBe('food')
    expect(topicTowards(forest, 'route', 'right')).toBe('trip')
    expect(topicTowards(forest, 'route', 'left')).toBe('route')
  })

  it('goes up and down among siblings and stays at the ends', () => {
    expect(topicTowards(forest, 'pasta', 'down')).toBe('pizza')
    expect(topicTowards(forest, 'pizza', 'down')).toBe('pizza')
    expect(topicTowards(forest, 'pizza', 'up')).toBe('pasta')
    // Main topics on the other side are not siblings for the keys.
    expect(topicTowards(forest, 'food', 'down')).toBe('food')
  })

  it('walks branches above and below the centre', () => {
    const topics = [
      topic('trip', { x: 0, y: 0, w: 120, h: 44 }),
      topic('food', { parent: 'trip', side: 'down', order: 0 }),
      topic('pasta', { parent: 'food', order: 0 }),
      topic('pizza', { parent: 'food', order: 1 }),
      topic('sky', { parent: 'trip', side: 'up', order: 1 }),
    ]
    const below = forestOf(topics)
    expect(topicTowards(below, 'trip', 'down')).toBe('food')
    expect(topicTowards(below, 'trip', 'up')).toBe('sky')
    expect(topicTowards(below, 'food', 'down')).toBe('pasta')
    expect(topicTowards(below, 'pasta', 'right')).toBe('pizza')
    expect(topicTowards(below, 'pizza', 'left')).toBe('pasta')
    expect(topicTowards(below, 'pasta', 'up')).toBe('food')
    expect(topicTowards(below, 'food', 'up')).toBe('trip')
    expect(topicTowards(below, 'sky', 'down')).toBe('trip')
    expect(topicTowards(below, 'food', 'left')).toBe('food')
  })

  it('does not go into a folded branch', () => {
    const topics = trip()
    topics[1] = { ...topics[1], data: { ...topics[1].data, folded: true } }
    expect(topicTowards(forestOf(topics), 'food', 'right')).toBe('food')
  })
})

describe('the size of a topic', () => {
  it('is just wide enough for a short word', () => {
    const short = topicSize({ parent: 'c', text: 'Go' })
    const longer = topicSize({ parent: 'c', text: 'Go somewhere' })
    expect(short.w).toBeLessThan(longer.w)
  })

  it('wraps a long text at the largest width', () => {
    const one = topicSize({ parent: 'c', text: 'Word' })
    const long = topicSize({
      parent: 'c',
      text: 'A very long text that will never fit into a single line of a topic',
    })
    expect(long.w).toBeLessThanOrEqual(TOPIC_MAX_WIDTH)
    expect(long.h).toBeGreaterThan(one.h * 1.5)
  })

  it('keeps the same object when the size is right', () => {
    const sized = sizedTopic(topic('a', { parent: 'c' }))
    expect(sizedTopic(sized)).toBe(sized)
  })

  it('is larger for the centre', () => {
    expect(topicSize({ text: 'Trip' }).h).toBeGreaterThan(
      topicSize({ parent: 'c', text: 'Trip' }).h,
    )
  })
})

describe('the size of a marked topic', () => {
  it('makes room for the mark before the text, up to the same largest width', () => {
    const plain = topicSize({ parent: 'c', text: 'Cheap' })
    const marked = topicSize({ parent: 'c', text: 'Cheap', emoji: '👍' })
    expect(marked.w).toBeGreaterThan(plain.w)
    expect(marked.h).toBe(plain.h)
    const long = 'A very long topic that wraps over several lines of text'
    expect(topicSize({ parent: 'c', text: long, icon: 'star' }).w).toBe(
      topicSize({ parent: 'c', text: long }).w,
    )
    expect(markSpace({ parent: 'c' })).toBe(0)
  })
})
