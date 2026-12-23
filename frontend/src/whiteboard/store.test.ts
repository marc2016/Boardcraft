import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  icon,
  line,
  note,
  parking,
  pen,
  shape,
  text,
  todo,
} from '@/test/elements'

import {
  alignSelection,
  blankCopy,
  connectedCopy,
  deleteSelection,
  distributeSelection,
  duplicateSelection,
  fillSelection,
  gridPlacement,
  moveKeyboardFocus,
  newText,
  nudgeSelection,
  participants,
  placeIcon,
  placeNote,
  placeShape,
  setSelectionOpacity,
  toggleKeyboardFocus,
  unfillSelection,
} from './actions'
import { boundsOf, intersects, lineEnds } from './geometry'
import type { BoxElement, LineElement, PenElement } from './model'
import { BoardStore, type ChangeListener } from './store'

let store: BoardStore
let sent: { id: string; restore: boolean }[]
let listener: ChangeListener

beforeEach(() => {
  store = new BoardStore()
  store.setRole('editor')
  sent = []
  listener = {
    changed: (id, restore) => sent.push({ id, restore }),
    committed: vi.fn<() => void>(),
    selected: vi.fn<(ids: readonly string[]) => void>(),
  }
  store.listener = listener
})

function add(...elements: Parameters<BoardStore['set']>[0][]) {
  store.run(() => elements.forEach((element) => store.set(element)))
}

describe('steps', () => {
  it('change elements and tell who sends them', () => {
    add(note('a'))
    expect(store.get('a')).toBeDefined()
    expect(sent).toEqual([{ id: 'a', restore: false }])
    expect(listener.committed).toHaveBeenCalledTimes(1)
  })

  it('refuse changes outside a step', () => {
    expect(() => store.set(note('a'))).toThrow()
  })

  it('tell React about every change', () => {
    const heard = vi.fn()
    const stop = store.subscribe(heard)
    const before = store.getRevision()
    add(note('a'))
    expect(heard).toHaveBeenCalled()
    expect(store.getRevision()).toBeGreaterThan(before)
    stop()
    heard.mockClear()
    add(note('b'))
    expect(heard).not.toHaveBeenCalled()
  })

  it('can be given up, which puts everything back', () => {
    add(note('a'))
    store.begin()
    store.set(note('a', { x: 500 }))
    store.set(note('b'))
    store.cancel()
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
    expect(store.get('b')).toBeUndefined()
    store.undo()
    expect(store.get('a')).toBeUndefined()
  })

  it('keep the elements in order and know what lies on top', () => {
    add({ ...note('a'), z: 5 }, { ...note('b'), z: -3 })
    expect(store.all().map((element) => element.id)).toEqual(['b', 'a'])
    expect(store.top()).toBe(6)
    expect(store.bottom()).toBe(-4)
  })

  it('leave lines standing when the element at their end is removed', () => {
    add(
      note('a'),
      note('b', { x: 300 }),
      line('l', {
        from: { x: 0, y: 0, element: 'a' },
        to: { x: 0, y: 0, element: 'b' },
      }),
    )
    store.run(() => store.removeWithLines(['b']))
    const left = store.get('l') as LineElement
    expect(left.data.to).toEqual({ x: 300, y: 50 })
    expect(left.data.from.element).toBe('a')
    store.undo()
    expect((store.get('l') as LineElement).data.to.element).toBe('b')
    expect(store.get('b')).toBeDefined()
  })

  it('set a docked end free without its side when its element is removed', () => {
    add(
      note('a'),
      note('b', { x: 300 }),
      line('l', {
        from: { x: 0, y: 0, element: 'a', side: 'right' },
        to: { x: 0, y: 0, element: 'b', side: 'top' },
      }),
    )
    store.run(() => store.removeWithLines(['b']))
    const left = store.get('l') as LineElement
    // Docked at the top of b, beside a: it was drawn at the side facing a.
    expect(left.data.to).toEqual({ x: 300, y: 50 })
    expect(left.data.from).toEqual({ x: 0, y: 0, element: 'a', side: 'right' })
  })

  it('dock the copy of a line between copied elements at the same sides', () => {
    add(
      note('a'),
      note('b', { x: 300 }),
      line('l', {
        from: { x: 0, y: 0, element: 'a', side: 'right' },
        to: { x: 0, y: 0, element: 'b', side: 'left' },
        route: 'elbow',
      }),
    )
    store.select(['a', 'b', 'l'])
    duplicateSelection(store)
    const copies = store.selected()
    const copy = copies.find((element) => element.type === 'line')!
    const [copyOfA, copyOfB] = copies.filter(
      (element) => element.type === 'note',
    )
    expect(copy.data.from).toMatchObject({ element: copyOfA.id, side: 'right' })
    expect(copy.data.to).toMatchObject({ element: copyOfB.id, side: 'left' })
    expect(copy.data.route).toBe('elbow')
  })
})

describe('a viewer', () => {
  beforeEach(() => {
    add(note('a'))
    store.setRole('viewer')
    sent = []
  })

  it('changes nothing', () => {
    store.run(() => {
      store.set(note('a', { x: 99 }))
      store.set(note('b'))
      store.remove('a')
    })
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
    expect(store.get('b')).toBeUndefined()
    expect(sent).toEqual([])
  })

  it('has no history and only the tools for looking', () => {
    expect(store.canUndo).toBe(false)
    store.setTool('pen')
    expect(store.tool).toBe('select')
    store.setTool('hand')
    expect(store.tool).toBe('hand')
  })

  it('is taken out of what they were doing when the role is lowered', () => {
    store.setRole('editor')
    store.setTool('pen')
    store.startEditing('a')
    store.setRole('viewer')
    expect(store.tool).toBe('select')
    expect(store.editing).toBeNull()
    expect(store.stepOpen).toBe(false)
  })
})

describe('undo and redo', () => {
  it('take back and repeat a step as a whole', () => {
    add(note('a'), note('b'))
    store.run(() => {
      store.set(note('a', { x: 50 }))
      store.set(note('b', { x: 60 }))
    })
    store.undo()
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
    expect(store.get('b')?.data).toMatchObject({ x: 0 })
    store.redo()
    expect(store.get('a')?.data).toMatchObject({ x: 50 })
    expect(store.get('b')?.data).toMatchObject({ x: 60 })
  })

  it('count many changes to an element in one step as one', () => {
    add(note('a'))
    store.begin()
    for (let x = 1; x <= 20; x++) {
      store.set(note('a', { x }))
    }
    store.commit()
    store.undo()
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
  })

  it('delete what a step created and bring back what it deleted', () => {
    add(note('a'))
    sent = []
    store.undo()
    expect(store.get('a')).toBeUndefined()
    store.redo()
    expect(store.get('a')).toBeDefined()
    expect(sent).toEqual([
      { id: 'a', restore: false },
      { id: 'a', restore: true },
    ])
  })

  it('bring back an element the person deleted', () => {
    add(note('a'))
    store.run(() => store.remove('a'))
    sent = []
    store.undo()
    expect(store.get('a')).toBeDefined()
    expect(sent).toEqual([{ id: 'a', restore: true }])
    expect(store.selection).toEqual(['a'])
  })

  it('bring back what was moved and deleted in one step where it was before the move', () => {
    add(note('a', { x: 10, y: 20 }))
    const before = store.get('a')!
    store.begin()
    store.set({
      ...before,
      data: { ...before.data, x: 400, y: 300 },
    } as typeof before)
    store.removeWithLines(['a'])
    store.commit()
    expect(store.get('a')).toBeUndefined()
    store.undo()
    expect(store.get('a')).toMatchObject({ data: { x: 10, y: 20 } })
    store.redo()
    expect(store.get('a')).toBeUndefined()
  })

  it('forget what could be repeated once something new is done', () => {
    add(note('a'))
    store.undo()
    expect(store.canRedo).toBe(true)
    add(note('b'))
    expect(store.canRedo).toBe(false)
  })

  it('do not bring back what somebody else deleted in between', () => {
    add(note('a'))
    store.run(() => store.set(note('a', { x: 50 })))
    store.applyRemoteDeletion('a')
    sent = []
    store.undo()
    expect(store.get('a')).toBeUndefined()
    expect(sent).toEqual([])
  })

  it('bring back what the step removed itself, even after the server passed the removal on', () => {
    add(note('a'))
    store.begin()
    store.remove('a')
    store.applyRemoteDeletion('a')
    store.commit()
    store.undo()
    expect(store.get('a')).toBeDefined()
  })

  it('keep the version the server knows', () => {
    add({ ...note('a'), version: 0 })
    store.acknowledge('a', 1)
    store.run(() => store.set({ ...note('a', { x: 50 }), version: 1 }))
    store.acknowledge('a', 2)
    store.undo()
    expect(store.get('a')).toMatchObject({ version: 2, data: { x: 0 } })
  })

  it('do nothing while a step is open', () => {
    add(note('a'))
    store.begin()
    store.undo()
    expect(store.get('a')).toBeDefined()
  })
})

describe('typing', () => {
  it('is one step however much is typed', () => {
    add(note('a'))
    store.startEditing('a')
    store.set(note('a', { text: 'H' }))
    store.set(note('a', { text: 'Hi' }))
    store.stopEditing()
    expect(store.editing).toBeNull()
    store.undo()
    expect(store.get('a')?.data).toMatchObject({ text: '' })
  })

  it('leaves nothing behind when a new text stays empty', () => {
    store.startEditing('t', text('t', { text: '' }))
    expect(store.editing).toBe('t')
    store.stopEditing()
    expect(store.get('t')).toBeUndefined()
    expect(store.canUndo).toBe(false)
  })

  it('keeps a new text that was filled, as one step', () => {
    store.startEditing('t', text('t', { text: '' }))
    store.set(text('t', { text: 'Hello' }))
    store.stopEditing()
    expect(store.get('t')).toBeDefined()
    store.undo()
    expect(store.get('t')).toBeUndefined()
  })

  it('ends when somebody else deletes the element', () => {
    add(note('a'))
    store.startEditing('a')
    store.set(note('a', { text: 'Hi' }))
    store.applyRemoteDeletion('a')
    expect(store.editing).toBeNull()
    expect(store.stepOpen).toBe(false)
  })

  it('is not for viewers', () => {
    add(note('a'))
    store.setRole('viewer')
    store.startEditing('a')
    expect(store.editing).toBeNull()
    expect(store.stepOpen).toBe(false)
  })
})

describe('what the server says', () => {
  it('replaces an element with a newer version', () => {
    add(note('a'))
    store.applyRemote({ ...note('a', { x: 70 }), version: 2 }, false)
    expect(store.get('a')?.data).toMatchObject({ x: 70 })
  })

  it('is ignored when it is not newer', () => {
    add({ ...note('a', { x: 5 }), version: 3 })
    store.applyRemote({ ...note('a', { x: 70 }), version: 3 }, false)
    expect(store.get('a')?.data).toMatchObject({ x: 5 })
  })

  it('does not disturb an element the person is changing', () => {
    add(note('a'))
    store.begin()
    store.set(note('a', { x: 20 }))
    store.applyRemote({ ...note('a', { x: 70 }), version: 2 }, false)
    expect(store.get('a')).toMatchObject({ version: 2, data: { x: 20 } })
    store.commit()
    store.undo()
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
  })

  it('removes an element even while the person is changing it', () => {
    add(note('a'))
    store.select(['a'])
    store.begin()
    store.set(note('a', { x: 20 }))
    store.applyRemoteDeletion('a')
    store.set(note('a', { x: 30 }))
    store.commit()
    expect(store.get('a')).toBeUndefined()
    expect(store.selection).toEqual([])
    // Only the step that created the note is left in the history.
    store.undo()
    expect(store.canUndo).toBe(false)
  })

  it('becomes the board after connecting, except for what is under way here', () => {
    add(note('mine', { x: 10 }), note('theirs'), note('old'), note('deleted'))
    store.run(() => store.remove('deleted'))
    store.select(['old', 'mine'])
    store.reset(
      [
        { ...note('mine', { x: 99 }), version: 7 },
        { ...note('theirs', { x: 42 }), version: 4 },
        { ...note('deleted'), version: 2 },
        { ...note('new'), version: 1 },
      ],
      new Set(['mine']),
      new Set(['deleted']),
    )
    expect(store.get('mine')).toMatchObject({ version: 7, data: { x: 10 } })
    expect(store.get('theirs')?.data).toMatchObject({ x: 42 })
    expect(store.get('old')).toBeUndefined()
    expect(store.get('deleted')).toBeUndefined()
    expect(store.get('new')).toBeDefined()
    expect(store.selection).toEqual(['mine'])
    expect(store.loaded).toBe(true)
  })
})

describe('the view', () => {
  it('converts between the screen and the board', () => {
    store.setView({ x: 100, y: 50, zoom: 2 })
    expect(store.toBoard({ x: 300, y: 250 })).toEqual({ x: 100, y: 100 })
    expect(store.toScreen({ x: 100, y: 100 })).toEqual({ x: 300, y: 250 })
    expect(store.boxToScreen({ x: 0, y: 0, w: 10, h: 20 })).toEqual({
      x: 100,
      y: 50,
      w: 20,
      h: 40,
    })
  })

  it('zooms around a point that stays where it is', () => {
    store.setView({ x: 0, y: 0, zoom: 1 })
    const anchor = { x: 200, y: 100 }
    const before = store.toBoard(anchor)
    store.zoomAt(anchor, 2.5)
    expect(store.view.zoom).toBe(2.5)
    expect(store.toBoard(anchor).x).toBeCloseTo(before.x)
    expect(store.toBoard(anchor).y).toBeCloseTo(before.y)
  })

  it('stays within its limits', () => {
    store.zoomAt({ x: 0, y: 0 }, 100)
    expect(store.view.zoom).toBe(4)
    store.zoomAt({ x: 0, y: 0 }, 0.001)
    expect(store.view.zoom).toBe(0.1)
  })
})

describe('selection and people', () => {
  it('selects only what is there and says so once', () => {
    add(note('a'))
    store.select(['a', 'nothing'])
    store.select(['a'])
    expect(store.selection).toEqual(['a'])
    expect(listener.selected).toHaveBeenCalledTimes(1)
  })

  it('drops a deleted element from the selection', () => {
    add(note('a'), note('b'))
    store.select(['a', 'b'])
    store.run(() => store.remove('a'))
    expect(store.selection).toEqual(['b'])
  })

  it('keeps track of who is here, where they point and what they selected', () => {
    const ada = { id: 'c1', accountId: 'ada', name: 'Ada', color: 0 }
    const grace = { id: 'c2', accountId: 'grace', name: 'Grace', color: 1 }
    store.setPeople(ada, [ada])
    store.personJoined(grace)
    store.cursorMoved('c2', { x: 1, y: 2 }, 1000)
    store.remoteSelected('c2', ['a'])
    expect(store.people).toEqual([ada, grace])
    expect(store.cursors.get('c2')).toEqual({ x: 1, y: 2, at: 1000 })
    expect(store.remoteSelections.get('c2')).toEqual(['a'])
    store.remoteSelected('c2', [])
    expect(store.remoteSelections.has('c2')).toBe(false)
    store.personLeft('c2')
    expect(store.people).toEqual([ada])
    expect(store.cursors.has('c2')).toBe(false)
  })
})

describe('placing', () => {
  it('puts elements where they are asked for without snapping', () => {
    placeNote(store, { x: 10, y: 20 }, 'yellow')
    placeShape(store, { x: 400, y: 5 }, 'rectangle')
    expect(store.all().map((element) => element.data)).toMatchObject([
      { x: -62, y: -52 },
      { x: 312, y: -47 },
    ])
    expect(newText({ x: 3.4, y: 7.6 }, 1).data).toMatchObject({ x: 3, y: 8 })
  })

  it('puts their top left corner on the grid with the grid placement', () => {
    const snap = gridPlacement(store)!
    placeNote(store, { x: 10, y: 20 }, 'yellow', snap)
    expect(store.all()[0].data).toMatchObject({ x: -72, y: -48 })
    expect(newText({ x: 30, y: 13 }, 1, snap).data).toMatchObject({
      x: 24,
      y: 24,
    })
  })

  it('puts the tool down and selects the element after a click on the board', () => {
    store.setTool('note')
    placeNote(store, { x: 0, y: 0 }, 'yellow')
    expect(store.tool).toBe('select')
    expect(store.selection).toEqual([store.all()[0].id])
    expect(store.editing).toBe(store.all()[0].id)
  })

  it('keeps the tool and selects nothing after a drag out of the flyout', () => {
    store.setTool('note')
    placeNote(store, { x: 0, y: 0 }, 'yellow', undefined, 'flyout')
    placeNote(store, { x: 300, y: 0 }, 'pink', undefined, 'flyout')
    expect(store.all()).toHaveLength(2)
    expect(store.tool).toBe('note')
    expect(store.selection).toEqual([])
    expect(store.editing).toBeNull()

    store.setTool('shape')
    placeShape(store, { x: 0, y: 300 }, 'ellipse', undefined, 'flyout')
    expect(store.tool).toBe('shape')
    expect(store.selection).toEqual([])

    store.setTool('icon')
    store.setIconName('server')
    expect(placeIcon(store, { x: 0, y: 600 }, undefined, 'flyout')).toBe(true)
    expect(store.tool).toBe('icon')
    expect(store.selection).toEqual([])
  })

  it('has no grid placement on a plain board or when the grid is switched off', () => {
    store.setBoard('Plan', 'plain')
    expect(gridPlacement(store)).toBeUndefined()
    store.setBoard('Plan', 'grid')
    store.setSnapToGrid(false)
    expect(gridPlacement(store)).toBeUndefined()
  })
})

describe('the background of shapes', () => {
  it('takes a colour as one step and leaves other elements alone', () => {
    add(
      shape('a'),
      shape('b', { shape: 'ellipse', fill: true, color: 'red' }),
      shape('c', { shape: 'diamond' }),
      line('l'),
    )
    store.select(['a', 'b', 'c', 'l'])
    fillSelection(store, 'teal')
    for (const id of ['a', 'b', 'c']) {
      expect(store.get(id)?.data).toMatchObject({ color: 'teal', fill: true })
    }
    expect(store.get('l')?.data).toMatchObject({ color: 'ink' })
    store.undo()
    expect(store.get('a')?.data).toMatchObject({ color: 'ink', fill: false })
    expect(store.get('b')?.data).toMatchObject({ color: 'red', fill: true })
    expect(store.get('c')?.data).toMatchObject({ color: 'ink', fill: false })
  })

  it('keeps its opacity without fill and has it back with the next colour', () => {
    add(shape('a', { color: 'blue', fill: true, fillOpacity: 60 }))
    store.select(['a'])
    unfillSelection(store)
    expect(store.get('a')?.data).toMatchObject({
      color: 'blue',
      fill: false,
      fillOpacity: 60,
    })
    fillSelection(store, 'orange')
    expect(store.get('a')?.data).toMatchObject({
      color: 'orange',
      fill: true,
      fillOpacity: 60,
    })
  })

  it('takes an opacity inside a step that is already open', () => {
    add(shape('a', { fill: true }), shape('b', { fill: true }), note('n'))
    store.select(['a', 'b', 'n'])
    store.begin()
    setSelectionOpacity(store, 60)
    setSelectionOpacity(store, 20)
    store.commit()
    expect(store.get('a')?.data).toMatchObject({ fillOpacity: 20 })
    expect(store.get('b')?.data).toMatchObject({ fillOpacity: 20 })
    expect(store.get('n')?.data).not.toHaveProperty('fillOpacity')
    store.undo()
    expect(store.get('a')?.data).toMatchObject({ fillOpacity: 100 })
  })
})

describe('a connected copy', () => {
  /** The elements the last step made besides those given. */
  function made(...known: string[]) {
    return store.all().filter((element) => !known.includes(element.id))
  }

  it('is the same kind of element without its text', () => {
    const sources: BoxElement[] = [
      note('n', { color: 'pink', w: 120, h: 90, text: 'Note' }),
      shape('s', {
        shape: 'diamond',
        color: 'blue',
        fill: true,
        text: 'Shape',
      }),
      text('t', { size: 'l', color: 'red', w: 240, text: 'Text' }),
    ]
    for (const source of sources) {
      const copy = blankCopy(source, 9)
      expect(copy.id).not.toBe(source.id)
      expect(copy.z).toBe(9)
      expect(copy.data).toEqual({ ...source.data, text: '' })
    }
  })

  it('has the colour and the opacity of a shape that can be seen through', () => {
    const source = shape('a', { color: 'magenta', fill: true, fillOpacity: 40 })
    add(source)
    connectedCopy(store, source, 'right', null)
    const copy = made('a').find((element) => element.type === 'shape')!
    expect(copy.data).toMatchObject({
      color: 'magenta',
      fill: true,
      fillOpacity: 40,
    })
  })

  it('lies with its opposite side where the arrow was let go, docked there', () => {
    const source = shape('a', { color: 'blue', fill: true })
    add(source)
    connectedCopy(store, source, 'right', { x: 300, y: 50 })
    const [copy, arrow] = [
      made('a').find((element) => element.type === 'shape')!,
      made('a').find((element) => element.type === 'line') as LineElement,
    ]
    expect(copy.data).toMatchObject({
      x: 300,
      y: 0,
      w: 100,
      h: 100,
      color: 'blue',
      fill: true,
      text: '',
    })
    expect(arrow.data.from).toMatchObject({ element: 'a', side: 'right' })
    expect(arrow.data.to).toEqual({
      x: 300,
      y: 50,
      element: copy.id,
      side: 'left',
    })
    expect(store.selection).toEqual([copy.id])
    expect(store.editing).toBe(copy.id)
  })

  it('lies beside the side that was clicked, centred on it', () => {
    const cases = [
      ['right', { x: 180, y: 0 }],
      ['left', { x: -180, y: 0 }],
      ['bottom', { x: 0, y: 180 }],
      ['top', { x: 0, y: -180 }],
    ] as const
    for (const [side, place] of cases) {
      store = new BoardStore()
      store.setRole('editor')
      const source = note('a')
      add(source)
      connectedCopy(store, source, side, null)
      expect(
        made('a').find((element) => element.type === 'note')!.data,
      ).toMatchObject(place)
    }
  })

  it('moves on past a copy that is already there', () => {
    const source = note('a')
    add(source)
    connectedCopy(store, source, 'right', null)
    store.stopEditing()
    connectedCopy(store, source, 'right', null)
    store.stopEditing()
    const copies = made('a').filter((element) => element.type === 'note')
    expect(copies.map((copy) => copy.data)).toEqual([
      expect.objectContaining({ x: 180, y: 0 }),
      expect.objectContaining({ x: 180, y: 140 }),
    ])
    expect(
      intersects(
        boundsOf(copies[0], store.scene),
        boundsOf(copies[1], store.scene),
      ),
    ).toBe(false)
    const arrows = made('a').filter(
      (element) => element.type === 'line',
    ) as LineElement[]
    expect(arrows.map((arrow) => arrow.data.from.element)).toEqual(['a', 'a'])
  })

  it('goes away with its arrow in one step', () => {
    const source = note('a')
    add(source)
    connectedCopy(store, source, 'bottom', null)
    store.stopEditing()
    expect(store.all()).toHaveLength(3)
    store.undo()
    expect(store.all().map((element) => element.id)).toEqual(['a'])
  })

  it('of a text leaves neither elements nor history behind when it stays empty', () => {
    const source = text('t', { text: 'Start' })
    add(source)
    connectedCopy(store, source, 'right', null)
    expect(store.all()).toHaveLength(3)
    store.stopEditing()
    expect(store.all().map((element) => element.id)).toEqual(['t'])
    // The only step left is the one that added the source.
    store.undo()
    expect(store.get('t')).toBeUndefined()
    expect(store.canUndo).toBe(false)
  })

  it('keeps the arrow drawn so far, with its id', () => {
    const source = note('a')
    add(source)
    store.begin()
    const drawn = line('l', {
      from: { x: 100, y: 50, element: 'a', side: 'right' },
      to: { x: 400, y: 50 },
    })
    store.set(drawn)
    connectedCopy(store, source, 'right', { x: 400, y: 50 }, drawn)
    store.stopEditing()
    expect((store.get('l') as LineElement).data.to.element).toBe(
      store.selection[0],
    )
    store.undo()
    expect(store.all().map((element) => element.id)).toEqual(['a'])
  })
})

describe('icons', () => {
  beforeEach(() => localStorage.clear())

  it('are placed in the chosen colour, centred, and remembered as recent', () => {
    store.setTool('icon')
    expect(placeIcon(store, { x: 100, y: 100 })).toBe(false)
    expect(store.all()).toEqual([])

    store.setIconColor('teal')
    store.setIconName('server')
    expect(placeIcon(store, { x: 100, y: 100 })).toBe(true)
    const [placed] = store.all()
    expect(placed).toMatchObject({
      type: 'icon',
      data: { x: 76, y: 76, w: 48, h: 48, icon: 'server', color: 'teal' },
    })
    expect(store.selection).toEqual([placed.id])
    expect(store.tool).toBe('select')
    expect(store.iconChoice.recent).toEqual(['server'])

    const again = new BoardStore()
    expect(again.iconChoice).toEqual({ color: 'teal', recent: ['server'] })
  })

  it('are one step to undo', () => {
    store.setIconName('server')
    placeIcon(store, { x: 0, y: 0 })
    store.undo()
    expect(store.all()).toEqual([])
  })

  it('give a connected copy of the same icon, colour and size, without a text field', () => {
    const source = icon('a', { w: 64, h: 64, icon: 'server', color: 'orange' })
    add(source)
    connectedCopy(store, source, 'right', null)
    const copy = store
      .all()
      .find((element) => element.type === 'icon' && element.id !== 'a')!
    expect(copy.data).toMatchObject({
      w: 64,
      h: 64,
      icon: 'server',
      color: 'orange',
    })
    expect(store.editing).toBeNull()
    expect(store.selection).toEqual([copy.id])
    const arrow = store.all().find((element) => element.type === 'line')!
    expect(arrow.data).toMatchObject({
      from: { element: 'a', side: 'right' },
      to: { element: copy.id, side: 'left' },
    })
    expect(store.stepOpen).toBe(false)
    store.undo()
    expect(store.all().map((element) => element.id)).toEqual(['a'])
  })

  it('give a copy without text when dragged to the empty board', () => {
    const source = icon('a', { icon: 'server' })
    add(source)
    expect(blankCopy(source, 3).data).toEqual(source.data)
  })
})

describe('reactions', () => {
  const ADA = { id: 'c1', accountId: 'ada', name: 'Ada', color: 0 }
  const GRACE = { accountId: 'grace', name: 'Grace' }
  let reacted: { element: string; emoji: string; on: boolean }[]

  beforeEach(() => {
    reacted = []
    listener.reacted = (element, emoji, on) =>
      reacted.push({ element, emoji, on })
    store.setPeople(ADA, [])
    add(note('a'), shape('s'))
  })

  it('are given and taken back by the person, and sent', () => {
    store.react('a', 'thumbs-up', true)
    expect(store.reactionsOf('a')).toEqual([
      {
        emoji: 'thumbs-up',
        people: [{ accountId: 'ada', name: 'Ada' }],
        mine: true,
      },
    ])
    store.react('a', 'thumbs-up', false)
    expect(store.reactionsOf('a')).toEqual([])
    expect(reacted).toEqual([
      { element: 'a', emoji: 'thumbs-up', on: true },
      { element: 'a', emoji: 'thumbs-up', on: false },
    ])
  })

  it('come in the order of the emoji and count everybody', () => {
    store.applyReactions('a', 'thinking', [GRACE])
    store.applyReactions('a', 'heart', [GRACE])
    store.react('a', 'heart', true)
    const chips = store.reactionsOf('a')
    expect(chips.map((chip) => chip.emoji)).toEqual(['heart', 'thinking'])
    expect(chips[0].people.map((person) => person.name)).toEqual([
      'Grace',
      'Ada',
    ])
    expect(chips[0].mine).toBe(true)
    expect(chips[1].mine).toBe(false)
  })

  it('are only for notes, and the same one is not given twice', () => {
    store.react('s', 'heart', true)
    store.react('nothing', 'heart', true)
    store.react('a', 'heart', true)
    store.react('a', 'heart', true)
    expect(reacted).toHaveLength(1)
    expect(store.reactionsOf('s')).toEqual([])
  })

  it('are undone and redone one at a time, without touching others', () => {
    store.applyReactions('a', 'party', [GRACE])
    store.react('a', 'party', true)
    store.undo()
    expect(store.reactionsOf('a')[0].people).toEqual([GRACE])
    store.redo()
    expect(store.reactionsOf('a')[0].people).toHaveLength(2)
    expect(reacted.map((reaction) => reaction.on)).toEqual([true, false, true])
  })

  it('stay in the history of a viewer, who can take them back', () => {
    store.react('a', 'laugh', true)
    store.setRole('viewer')
    expect(store.canUndo).toBe(true)
    store.undo()
    expect(store.hasReacted('a', 'laugh')).toBe(false)
    store.react('a', 'laugh', true)
    expect(store.hasReacted('a', 'laugh')).toBe(true)
  })

  it('are not undone on a note that is gone', () => {
    store.react('a', 'heart', true)
    store.applyRemoteDeletion('a')
    store.undo()
    expect(reacted).toHaveLength(1)
  })

  it('keep the own reaction that is on its way', () => {
    store.applyReactions('a', 'heart', [GRACE], true)
    expect(store.hasReacted('a', 'heart')).toBe(true)
    store.applyReactions(
      'a',
      'heart',
      [GRACE, { accountId: 'ada', name: 'Ada' }],
      false,
    )
    expect(store.hasReacted('a', 'heart')).toBe(false)
    expect(store.reactionsOf('a')[0].people).toEqual([GRACE])
  })

  it('go with a duplicate, but not with a connected copy', () => {
    store.applyReactions('a', 'heart', [GRACE])
    store.select(['a'])
    duplicateSelection(store)
    const copy = store.selection[0]
    expect(store.reactionsOf(copy)[0].people).toEqual([GRACE])
    expect(store.takeCopyOf(copy)).toBe('a')
    expect(store.takeCopyOf(copy)).toBeUndefined()

    const blank = blankCopy(note('a'), 9)
    expect(store.takeCopyOf(blank.id)).toBeUndefined()
    expect(store.reactionsOf(blank.id)).toEqual([])
  })
})

describe('parking lots', () => {
  const ADA = { id: 'c1', accountId: 'ada', name: 'Ada', color: 0 }
  const GRACE = { accountId: 'grace', name: 'Grace' }
  const ADA_PARKED = { accountId: 'ada', name: 'Ada' }
  let parked: { element: string; on: boolean }[]
  let emptied: string[]

  beforeEach(() => {
    parked = []
    emptied = []
    listener.parked = (element, on) => parked.push({ element, on })
    listener.unparkedAll = (element) => emptied.push(element)
    store.setPeople(ADA, [])
    add(parking('p'), parking('q'), note('n'))
  })

  it('park and unpark the person, and send it, without a step in the history', () => {
    store.applyParking('p', [GRACE])
    store.park('p', true)
    expect(store.parkedIn('p')).toEqual([GRACE, ADA_PARKED])
    expect(store.myLot).toBe('p')
    store.park('p', false)
    expect(store.parkedIn('p')).toEqual([GRACE])
    expect(store.myLot).toBeNull()
    expect(parked).toEqual([
      { element: 'p', on: true },
      { element: 'p', on: false },
    ])
    // Placing the lots was a step; parking was none.
    store.undo()
    expect(store.get('p')).toBeUndefined()
    expect(store.canUndo).toBe(false)
  })

  it('keep the person in one lot only', () => {
    store.park('p', true)
    store.park('q', true)
    expect(store.parkedIn('p')).toEqual([])
    expect(store.parkedIn('q')).toEqual([ADA_PARKED])
  })

  it('are only lots, and parking twice sends once', () => {
    store.park('n', true)
    store.park('nothing', true)
    store.park('p', true)
    store.park('p', true)
    store.park('q', false)
    expect(parked).toEqual([{ element: 'p', on: true }])
  })

  it('let viewers park, but not empty a lot', () => {
    store.applyParking('p', [GRACE])
    store.setRole('viewer')
    store.park('p', true)
    expect(store.myLot).toBe('p')
    store.unparkAll('p')
    expect(emptied).toEqual([])
    expect(store.parkedIn('p')).toHaveLength(2)
  })

  it('are emptied by editors, one lot at a time', () => {
    store.applyParking('p', [GRACE])
    store.applyParking('q', [{ accountId: 'linus', name: 'Linus' }])
    store.unparkAll('p')
    expect(store.parkedIn('p')).toEqual([])
    expect(store.parkedIn('q')).toHaveLength(1)
    expect(emptied).toEqual(['p'])
    store.unparkAll('p')
    expect(emptied).toEqual(['p'])
  })

  it('keep the own parking that is on its way', () => {
    store.applyParking('p', [GRACE], { element: 'p', on: true })
    expect(store.myLot).toBe('p')
    store.applyParking('p', [GRACE, ADA_PARKED], { element: 'p', on: false })
    expect(store.myLot).toBeNull()
    store.resetParkings([{ element: 'q', people: [ADA_PARKED] }], {
      element: 'p',
      on: true,
    })
    expect(store.parkedIn('q')).toEqual([])
    expect(store.parkedIn('p')).toEqual([ADA_PARKED])
  })

  it('count the different people on the board', () => {
    store.setPeople(ADA, [
      { id: 'c2', accountId: 'ada', name: 'Ada', color: 0 },
      { id: 'c3', accountId: 'grace', name: 'Grace', color: 1 },
      { id: 'c4', accountId: 'linus', name: 'Linus', color: 2 },
    ])
    store.applyParking('p', [GRACE, { accountId: 'away', name: 'Away' }])
    expect(store.lotCount('p')).toEqual({ done: 1, total: 3 })
    store.park('p', true)
    expect(store.lotCount('p')).toEqual({ done: 2, total: 3 })
    store.personLeft('c3')
    expect(store.lotCount('p')).toEqual({ done: 1, total: 2 })
  })

  it('do not go with a duplicate', () => {
    store.applyParking('p', [GRACE])
    store.select(['p'])
    duplicateSelection(store)
    expect(store.selection[0]).not.toBe('p')
    expect(store.parkedIn(store.selection[0])).toEqual([])
  })
})

describe('aligning and distributing', () => {
  /** Three elements of different sizes, inside the box from 0, 0 to 290, 340. */
  function threeOfDifferentSizes() {
    add(
      note('a', { x: 0, y: 0, w: 100, h: 100 }),
      shape('b', { x: 200, y: 50, w: 60, h: 120 }),
      note('c', { x: 90, y: 300, w: 200, h: 40 }),
    )
    store.select(['a', 'b', 'c'])
  }

  function places(...ids: string[]) {
    return ids.map((id) => {
      const { x, y } = boundsOf(store.get(id)!, store.scene)
      return [x, y]
    })
  }

  it.each([
    [
      'left',
      [
        [0, 0],
        [0, 50],
        [0, 300],
      ],
    ],
    [
      'centerX',
      [
        [95, 0],
        [115, 50],
        [45, 300],
      ],
    ],
    [
      'right',
      [
        [190, 0],
        [230, 50],
        [90, 300],
      ],
    ],
    [
      'top',
      [
        [0, 0],
        [200, 0],
        [90, 0],
      ],
    ],
    [
      'centerY',
      [
        [0, 120],
        [200, 110],
        [90, 150],
      ],
    ],
    [
      'bottom',
      [
        [0, 240],
        [200, 220],
        [90, 300],
      ],
    ],
  ] as const)('aligns %s along one axis only', (edge, expected) => {
    threeOfDifferentSizes()
    alignSelection(store, edge)
    expect(places('a', 'b', 'c')).toEqual(expected)
  })

  it('leaves out an attached arrow, which still connects its elements', () => {
    add(
      shape('a', { x: 0, y: 0, w: 100, h: 100 }),
      shape('b', { x: 300, y: 80, w: 100, h: 100 }),
      line('arrow', {
        from: { x: 100, y: 50, element: 'a', side: 'right' },
        to: { x: 300, y: 130, element: 'b', side: 'left' },
      }),
    )
    const arrow = store.get('arrow')
    store.select(['a', 'b', 'arrow'])
    expect(participants(store.selected()).map((element) => element.id)).toEqual(
      ['a', 'b'],
    )
    alignSelection(store, 'top')
    expect(places('a', 'b')).toEqual([
      [0, 0],
      [300, 0],
    ])
    expect(store.get('arrow')).toBe(arrow)
    expect(lineEnds(store.get('arrow') as LineElement, store.scene)).toEqual([
      { x: 100, y: 50 },
      { x: 300, y: 50 },
    ])
  })

  it('takes part a line that is attached to nothing', () => {
    add(
      note('a'),
      line('free', { from: { x: 0, y: 200 }, to: { x: 100, y: 260 } }),
    )
    store.select(['a', 'free'])
    alignSelection(store, 'right')
    expect(boundsOf(store.get('free')!, store.scene).x).toBe(0)
    expect((store.get('free') as LineElement).data.from.y).toBe(200)
  })

  it('makes the gaps between three notes equal and keeps the outer two', () => {
    add(
      note('a', { x: 0, y: 10 }),
      note('b', { x: 120, y: 40 }),
      note('c', { x: 320, y: 0 }),
    )
    const [a, c] = [store.get('a'), store.get('c')]
    store.select(['c', 'b', 'a'])
    distributeSelection(store, 'x')
    expect(places('a', 'b', 'c')).toEqual([
      [0, 10],
      [160, 40],
      [320, 0],
    ])
    expect(store.get('a')).toBe(a)
    expect(store.get('c')).toBe(c)
  })

  it('makes equal negative gaps between elements that overlap', () => {
    add(note('a', { y: 0 }), note('b', { y: 10 }), note('c', { y: 60 }))
    store.select(['a', 'b', 'c'])
    distributeSelection(store, 'y')
    expect(places('a', 'b', 'c')).toEqual([
      [0, 0],
      [0, 30],
      [0, 60],
    ])
  })

  it('rounds to whole units, so the gaps differ by one unit at most', () => {
    add(
      note('a', { x: 0 }),
      note('b', { x: 130 }),
      note('c', { x: 150 }),
      note('d', { x: 401 }),
    )
    store.select(['a', 'b', 'c', 'd'])
    distributeSelection(store, 'x')
    const xs = places('a', 'b', 'c', 'd').map(([x]) => x)
    expect(xs.every(Number.isInteger)).toBe(true)
    const gaps = xs.slice(1).map((x, index) => x - xs[index] - 100)
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeLessThanOrEqual(1)
    expect([xs[0], xs[3]]).toEqual([0, 401])
  })

  it('takes elements in the order of their centres, with ties by id', () => {
    add(
      note('a', { x: 0 }),
      note('m2', { x: 150, y: 200 }),
      note('m1', { x: 150 }),
      note('z', { x: 600 }),
    )
    store.select(['z', 'm2', 'm1', 'a'])
    distributeSelection(store, 'x')
    expect(places('m1', 'm2')).toEqual([
      [200, 0],
      [400, 200],
    ])
  })

  it('leaves everything as it is with too few elements', () => {
    add(
      shape('a', { x: 0, y: 0 }),
      shape('b', { x: 300, y: 80 }),
      line('arrow', {
        from: { x: 100, y: 50, element: 'a', side: 'right' },
        to: { x: 300, y: 130, element: 'b', side: 'left' },
      }),
    )
    const before = store.all()
    const steps = vi.mocked(listener.committed).mock.calls.length
    store.select(['a', 'b', 'arrow'])
    distributeSelection(store, 'x')
    store.select(['a'])
    alignSelection(store, 'left')
    expect(store.all()).toEqual(before)
    expect(listener.committed).toHaveBeenCalledTimes(steps)
  })

  it('does nothing for a viewer', () => {
    threeOfDifferentSizes()
    store.setRole('viewer')
    alignSelection(store, 'left')
    distributeSelection(store, 'y')
    expect(places('a', 'b', 'c')).toEqual([
      [0, 0],
      [200, 50],
      [90, 300],
    ])
  })

  it('takes back each action with one undo', () => {
    add(
      note('a', { x: 0, y: 0 }),
      note('b', { x: 140, y: 30 }),
      note('c', { x: 330, y: 70 }),
      shape('d', { x: 500, y: 20, w: 40, h: 160 }),
    )
    store.select(['a', 'b', 'c', 'd'])
    const start = places('a', 'b', 'c', 'd')
    alignSelection(store, 'bottom')
    const aligned = places('a', 'b', 'c', 'd')
    expect(aligned).not.toEqual(start)
    distributeSelection(store, 'x')
    expect(places('a', 'b', 'c', 'd')).not.toEqual(aligned)
    store.undo()
    expect(places('a', 'b', 'c', 'd')).toEqual(aligned)
    store.undo()
    expect(places('a', 'b', 'c', 'd')).toEqual(start)
  })
})

describe('the keys going from element to element', () => {
  // In reading order: a, b, c.
  function three() {
    add(
      note('c', { x: 0, y: 200, text: 'Ship' }),
      note('a', { x: 0, y: 0, text: 'Plan' }),
      note('b', { x: 150, y: 0, text: 'Build' }),
    )
  }

  it('goes forwards and backwards in reading order and says where it is', () => {
    three()
    expect(moveKeyboardFocus(store, true)).toBe(true)
    expect(store.keyboardFocus).toBe('a')
    expect(store.announcement).toBe('Yellow sticky note “Plan”, 1 of 3')
    moveKeyboardFocus(store, true)
    expect(store.keyboardFocus).toBe('b')
    expect(store.announcement).toBe('Yellow sticky note “Build”, 2 of 3')
    expect(moveKeyboardFocus(store, false)).toBe(true)
    expect(store.keyboardFocus).toBe('a')
    expect(store.selection).toEqual([])
  })

  it('leaves the elements past the last, and lets Tab go on from the board', () => {
    three()
    moveKeyboardFocus(store, true)
    moveKeyboardFocus(store, true)
    moveKeyboardFocus(store, true)
    expect(store.keyboardFocus).toBe('c')
    expect(moveKeyboardFocus(store, true)).toBe(false)
    expect(store.keyboardFocus).toBeNull()
  })

  it('stays on the board before the first, and lets Shift+Tab go on from there', () => {
    three()
    moveKeyboardFocus(store, true)
    expect(moveKeyboardFocus(store, false)).toBe(true)
    expect(store.keyboardFocus).toBeNull()
    expect(moveKeyboardFocus(store, false)).toBe(false)
    expect(moveKeyboardFocus(store, true)).toBe(true)
    expect(store.keyboardFocus).toBe('a')
  })

  it('has nowhere to go on an empty board', () => {
    expect(moveKeyboardFocus(store, true)).toBe(false)
    expect(moveKeyboardFocus(store, false)).toBe(false)
    expect(store.keyboardFocus).toBeNull()
  })

  it('adds the element with the focus to the selection or takes it out with Space', () => {
    three()
    expect(toggleKeyboardFocus(store)).toBe(false)
    moveKeyboardFocus(store, true)
    toggleKeyboardFocus(store)
    expect(store.selection).toEqual(['a'])
    expect(store.announcement).toBe('Selected')
    moveKeyboardFocus(store, true)
    moveKeyboardFocus(store, true)
    expect(store.announcement).toBe('Yellow sticky note “Ship”, 3 of 3')
    toggleKeyboardFocus(store)
    expect(store.selection).toEqual(['a', 'c'])
    expect(store.announcement).toBe('Selected, 2 elements in all')
    moveKeyboardFocus(store, false)
    moveKeyboardFocus(store, false)
    expect(store.announcement).toBe(
      'Yellow sticky note “Plan”, 1 of 3, selected',
    )
    toggleKeyboardFocus(store)
    expect(store.selection).toEqual(['c'])
    expect(store.announcement).toBe('Not selected, 1 element remains selected')
  })

  it('forgets the element with the focus when it goes', () => {
    three()
    moveKeyboardFocus(store, true)
    store.run(() => store.remove('a'))
    expect(store.keyboardFocus).toBeNull()
  })

  it('says each time what aligning, distributing and deleting did', () => {
    three()
    store.select(['a', 'b', 'c'])
    alignSelection(store, 'left')
    expect(store.announcement).toBe('Aligned left')
    alignSelection(store, 'left')
    expect(store.announcements).toBe(2)
    distributeSelection(store, 'y')
    expect(store.announcement).toBe('Distributed vertically')
    deleteSelection(store)
    expect(store.announcement).toBe('Deleted 3 elements')
  })
})

describe('the board timer', () => {
  const timer = (state: 'running' | 'paused' | 'ended', run = 'r1') => ({
    run,
    state,
    durationMs: 60_000,
    endsAt: state === 'paused' ? null : 1_000,
    remainingMs: state === 'ended' ? 0 : 60_000,
    startedBy: { accountId: 'ada', name: 'Ada' },
  })

  function storeWithSound() {
    const store = new BoardStore()
    const play = vi.fn(() => true)
    store.sound = { play }
    store.timerSound = true
    return { store, play }
  }

  it('signals the end once, whoever notices it first', () => {
    const { store, play } = storeWithSound()
    store.setTimer(timer('running'))

    store.timerEnded('r1')
    store.setTimer(timer('ended'))
    store.timerEnded('r1')

    expect(play).toHaveBeenCalledTimes(1)
    expect(store.announcement).toBe("Time's up")
    expect(store.announcements).toBe(1)
  })

  it('stays silent for who comes after the end', () => {
    const { store, play } = storeWithSound()

    store.setTimer(timer('ended'))

    expect(play).not.toHaveBeenCalled()
    expect(store.announcements).toBe(0)
    expect(store.timer?.state).toBe('ended')
  })

  it('signals again after "+1 min" on the end', () => {
    const { store, play } = storeWithSound()
    store.setTimer(timer('running'))
    store.setTimer(timer('ended'))
    store.setTimer(timer('running'))
    store.setTimer(timer('ended'))

    expect(play).toHaveBeenCalledTimes(2)
  })

  it('shows the end without the sound when the sound is off, and remembers that', () => {
    const { store, play } = storeWithSound()
    store.setTimerSound(false)
    store.setTimer(timer('running'))
    store.setTimer(timer('ended'))

    expect(play).not.toHaveBeenCalled()
    expect(store.announcement).toBe("Time's up")
    expect(new BoardStore().timerSound).toBe(false)
    store.setTimerSound(true)
    expect(new BoardStore().timerSound).toBe(true)
  })

  it('does not signal the end of an earlier timer', () => {
    const { store, play } = storeWithSound()
    store.setTimer(timer('running', 'r1'))
    store.setTimer(timer('running', 'r2'))

    store.timerEnded('r1')

    expect(play).not.toHaveBeenCalled()
  })

  it('is no step in the history', () => {
    const store = new BoardStore()
    store.setRole('editor')
    store.run(() => store.set(note('a')))
    store.setTimer(timer('running'))

    store.undo()

    expect(store.get('a')).toBeUndefined()
    expect(store.timer?.state).toBe('running')
  })
})

describe('what changed and why', () => {
  let reports: { cause: string; changes: string[] }[]

  beforeEach(() => {
    reports = []
    store.onChange((changes, cause) =>
      reports.push({
        cause,
        changes: changes.map(
          (change) =>
            `${change.id}:${change.before === null ? '-' : 'b'}${change.after === null ? '-' : 'a'}`,
        ),
      }),
    )
  })

  it('reports the gestures of the person as they happen', () => {
    add(note('a'))
    store.run(() => store.set(note('a', { x: 10 })))
    store.run(() => store.remove('a'))
    expect(reports).toEqual([
      { cause: 'gesture', changes: ['a:-a'] },
      { cause: 'gesture', changes: ['a:ba'] },
      { cause: 'gesture', changes: ['a:b-'] },
    ])
  })

  it('reports what a step that is given up puts back', () => {
    add(note('a'))
    store.begin()
    store.set(note('a', { x: 10 }))
    reports = []
    store.cancel()
    expect(reports).toEqual([{ cause: 'gesture', changes: ['a:ba'] }])
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
  })

  it('reports undo and redo together', () => {
    add(note('a'), note('b'))
    store.run(() => {
      store.set(note('a', { x: 10 }))
      store.remove('b')
    })
    reports = []
    store.undo()
    expect(reports).toEqual([{ cause: 'history', changes: ['a:ba', 'b:-a'] }])
    reports = []
    store.redo()
    expect(reports).toEqual([{ cause: 'history', changes: ['a:ba', 'b:b-'] }])
  })

  it('reports what arrived in one message together', () => {
    add(note('a'))
    reports = []
    store.receive(() => {
      store.applyRemote({ ...note('a', { x: 70 }), version: 2 }, false)
      store.applyRemote(note('b'), false)
      store.applyRemoteDeletion('c')
    })
    expect(reports).toEqual([{ cause: 'remote', changes: ['a:ba', 'b:-a'] }])
  })

  it('does not report what the person is changing themselves', () => {
    add(note('a'))
    reports = []
    store.applyRemote({ ...note('a', { x: 70 }), version: 2 }, true)
    expect(reports).toEqual([])
  })

  it('reports a fresh state of the board as loaded', () => {
    store.reset([note('a')], new Set(), new Set())
    expect(reports).toEqual([{ cause: 'load', changes: [] }])
  })
})

describe('picking several elements', () => {
  it('stays on while something is selected and ends with the selection', () => {
    add(note('a'), note('b'))
    store.select(['a'])
    store.setMultiSelect(true)
    store.select(['a', 'b'])
    expect(store.multiSelect).toBe(true)

    store.select([])
    expect(store.multiSelect).toBe(false)
  })

  it('is not for viewers', () => {
    store.setRole('viewer')
    store.setMultiSelect(true)
    expect(store.multiSelect).toBe(false)
  })
})

describe('the menu', () => {
  it('opens as the menu of the selection or of the board', () => {
    store.openMenu({ x: 1, y: 2 })
    expect(store.menuKind).toBe('selection')
    store.openMenu({ x: 1, y: 2 }, 'board')
    expect(store.menuKind).toBe('board')
  })
})

describe('ink on sticky notes', () => {
  /** A note of 100 at 100, 100, with a stroke written on it. */
  const card = note('card', { x: 100, y: 100 })
  const word = pen('word', { points: [120, 120, 150, 150], note: 'card' })

  const pointsOf = (id: string) =>
    (store.get(id) as PenElement | undefined)?.data.points

  beforeEach(() => add(card, word))

  it('moves with the note by the arrow keys, once also when it is selected too, in one step', () => {
    store.select(['card', 'word'])
    nudgeSelection(store, 10, -5)

    expect(store.get('card')).toMatchObject({ data: { x: 110, y: 95 } })
    expect(pointsOf('word')).toEqual([130, 115, 160, 145])
    store.undo()
    expect(pointsOf('word')).toEqual([120, 120, 150, 150])
    expect(store.get('card')).toMatchObject({ data: { x: 100, y: 100 } })
  })

  it('keeps its place on the note when notes are aligned and distributed', () => {
    add(note('left', { x: 0, y: 300 }), note('far', { x: 600, y: 0 }))
    store.select(['card', 'left'])
    alignSelection(store, 'left')
    expect(store.get('card')).toMatchObject({ data: { x: 0 } })
    expect(pointsOf('word')).toEqual([20, 120, 50, 150])

    store.select(['card', 'left', 'far'])
    distributeSelection(store, 'x')
    const x = (store.get('card') as BoxElement).data.x
    expect(pointsOf('word')).toEqual([x + 20, 120, x + 50, 150])
  })

  it('is duplicated onto the copy of the note, where it belongs to the copy', () => {
    store.select(['card'])
    duplicateSelection(store)

    const [copy] = store.selected()
    expect(copy.type).toBe('note')
    const copied = store
      .all()
      .find(
        (element) => element.type === 'pen' && element.data.note === copy.id,
      ) as PenElement
    expect(copied.id).not.toBe('word')
    expect(copied.data.points).toEqual(
      word.data.points.map((value) => value + 24),
    )
    expect(store.selection).toEqual([copy.id])
    expect(pointsOf('word')).toEqual(word.data.points)
  })

  it('is deleted with the note and comes back with it in one undo', () => {
    store.select(['card'])
    deleteSelection(store)

    expect(store.get('card')).toBeUndefined()
    expect(store.get('word')).toBeUndefined()
    store.undo()
    expect(store.get('word')).toMatchObject({ data: { note: 'card' } })
    expect(store.get('card')).toBeDefined()
  })

  it('belongs to no note once it is moved off it on its own, and to the note it is moved onto', () => {
    store.select(['word'])
    nudgeSelection(store, 400, 0)
    expect(store.get('word')?.data).not.toHaveProperty('note')
    expect(pointsOf('word')).toEqual([520, 120, 550, 150])

    nudgeSelection(store, -400, 0)
    expect(store.get('word')).toMatchObject({ data: { note: 'card' } })
  })
})

describe('to-do lists', () => {
  function entries(id = 't') {
    const list = store.get(id)
    return list?.type === 'todo'
      ? list.data.entries.map((entry) =>
          entry.done ? `[x] ${entry.text}` : entry.text,
        )
      : []
  }

  it('change one entry at a time, each a step, and tell who sends them', () => {
    const changedTodo = vi.fn()
    store.listener = { ...listener, changedTodo }
    add(todo('t', ['Book room', 'Send invite']))
    store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    expect(entries()).toEqual(['[x] Book room', 'Send invite'])
    expect(changedTodo).toHaveBeenCalledWith('t', {
      op: 'done',
      entry: 'e1',
      done: true,
    })
    store.undo()
    expect(entries()).toEqual(['Book room', 'Send invite'])
    store.redo()
    expect(entries()).toEqual(['[x] Book room', 'Send invite'])
  })

  it("undo takes back only one's own tick", () => {
    add(todo('t', ['Book room', 'Send invite']))
    store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    // Somebody else ticks the second entry.
    const list = store.get('t')!
    store.applyRemote(
      {
        ...todo('t', ['[x] Book room', '[x] Send invite']),
        version: list.version + 5,
      },
      false,
    )
    store.undo()
    expect(entries()).toEqual(['Book room', '[x] Send invite'])
  })

  it('undoing a removal brings the entry back at its place', () => {
    add(todo('t', ['Book room', '[x] Send invite', 'Order food']))
    store.changeTodo('t', { op: 'remove', entry: 'e2' })
    expect(entries()).toEqual(['Book room', 'Order food'])
    store.undo()
    expect(entries()).toEqual(['Book room', '[x] Send invite', 'Order food'])
  })

  it('undoing a move of the list keeps the entries as they are now', () => {
    add(todo('t', ['Book room']))
    add(todo('t', ['Book room'], { x: 300 }))
    store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    store.undo()
    store.undo()
    expect(store.get('t')?.data).toMatchObject({ x: 0 })
    expect(entries()).toEqual(['Book room'])
    store.redo()
    store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    store.undo()
    store.undo()
    expect(store.get('t')?.data).toMatchObject({ x: 0 })
  })

  it('typing is one step when recorded', () => {
    add(todo('t', ['Book']))
    store.changeTodo('t', { op: 'text', entry: 'e1', text: 'Boo' }, false)
    store.changeTodo('t', { op: 'text', entry: 'e1', text: 'Book room' }, false)
    store.recordTodo(
      't',
      { op: 'text', entry: 'e1', text: 'Book room' },
      { op: 'text', entry: 'e1', text: 'Book' },
    )
    store.undo()
    expect(entries()).toEqual(['Book'])
  })

  it('are not changed by viewers', () => {
    add(todo('t', ['Book room']))
    store.setRole('viewer')
    store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    expect(entries()).toEqual(['Book room'])
  })
})

describe('the emoji search opened with a colon', () => {
  it('chooses the emoji tab, keeps what is typed, and ends with another tool', () => {
    store.setPickerTab('icon')
    store.searchEmojiFor(':')
    expect(store.tool).toBe('icon')
    expect(store.emojiChoice.tab).toBe('emoji')
    store.typeIntoEmojiSearch('ta')
    expect(store.glyphSearch?.query).toBe(':ta')
    const first = store.glyphSearch?.id
    store.searchEmojiFor(':')
    expect(store.glyphSearch?.id).not.toBe(first)
    store.setTool('select')
    expect(store.glyphSearch).toBeNull()
    store.typeIntoEmojiSearch('x')
    expect(store.glyphSearch).toBeNull()
  })

  it('does nothing for a viewer', () => {
    store.setRole('viewer')
    store.searchEmojiFor(':')
    expect(store.tool).toBe('select')
    expect(store.glyphSearch).toBeNull()
  })
})

describe('following a view', () => {
  it('shows the followed view and ends when the person moves the view or the other leaves', () => {
    store.personJoined({ id: 'g', accountId: 'grace', name: 'Grace', color: 1 })
    store.viewOf('g', {
      x: 100,
      y: 50,
      w: window.innerWidth,
      h: window.innerHeight,
    })
    store.follow('g')
    expect(store.following).toBe('g')
    expect(store.view.zoom).toBe(1)
    expect(
      store.toBoard({ x: window.innerWidth / 2, y: window.innerHeight / 2 }),
    ).toEqual({ x: 100, y: 50 })

    store.viewOf('g', {
      x: 300,
      y: 50,
      w: window.innerWidth / 2,
      h: window.innerHeight / 2,
    })
    expect(store.view.zoom).toBe(2)

    store.panBy(10, 0)
    expect(store.following).toBeNull()

    store.follow('g')
    store.personLeft('g')
    expect(store.following).toBeNull()
  })

  it('keeps the zoom of the followed view, so a smaller screen does not zoom far out (#312)', () => {
    store.personJoined({ id: 'g', accountId: 'grace', name: 'Grace', color: 1 })
    // Grace sees four times as much as fits here, at 40 %.
    store.viewOf('g', {
      x: 500,
      y: 200,
      w: window.innerWidth * 4,
      h: window.innerHeight * 4,
      zoom: 0.4,
    })
    store.follow('g')
    expect(store.view.zoom).toBe(0.4)
    expect(
      store.toBoard({ x: window.innerWidth / 2, y: window.innerHeight / 2 }),
    ).toEqual({ x: 500, y: 200 })
  })

  it('tells the others the zoom with the view', () => {
    store.setView({ x: 0, y: 0, zoom: 0.5 })
    expect(store.sharedView().zoom).toBe(0.5)
  })
})

describe('highlights', () => {
  const ADA = { id: 'c1', accountId: 'ada', name: 'Ada', color: 0 }
  const GRACE = { id: 'g', accountId: 'grace', name: 'Grace', color: 1 }

  it('are sent with what is on the board and glow here at once', () => {
    const highlight = vi.fn<(ids: readonly string[]) => void>()
    store.listener = { ...listener, highlight }
    store.setPeople(ADA, [GRACE])
    add(note('a'), note('b'))
    store.highlight(['a', 'gone', 'a', 'b'])
    expect(highlight).toHaveBeenCalledWith(['a', 'b'])
    expect(store.glows).toMatchObject([{ ids: ['a', 'b'], mine: true }])
    expect(store.highlightNotice).toBeNull()

    store.highlight(['gone'])
    expect(highlight).toHaveBeenCalledTimes(1)
    // Nothing goes into the history.
    expect(store.canUndo).toBe(true)
    store.undo()
    expect(store.get('a')).toBeUndefined()
  })

  it('sent by the assistant for this tab glow here without a notice', () => {
    store.setPeople(ADA, [GRACE])
    add(note('a'))
    store.highlightArrived(ADA.id, ['a', 'gone'])
    expect(store.glows).toMatchObject([{ ids: ['a'], mine: true }])
    expect(store.highlightNotice).toBeNull()
  })

  it('of others glow, bring a notice, and a newer one replaces it', () => {
    store.setPeople(ADA, [GRACE])
    add(note('a'), note('b'))
    store.highlightArrived('g', ['a', 'gone'])
    expect(store.glows).toMatchObject([{ ids: ['a'], name: 'Grace' }])
    const first = store.highlightNotice!
    expect(first).toMatchObject({ ids: ['a'], name: 'Grace', color: 1 })

    store.highlightArrived('g', ['b'])
    expect(store.highlightNotice?.ids).toEqual(['b'])
    store.dismissHighlight(first.key)
    expect(store.highlightNotice?.ids).toEqual(['b'])
    store.dismissHighlight(store.highlightNotice!.key)
    expect(store.highlightNotice).toBeNull()

    // Nobody known, or nothing on the board: nothing at all.
    store.highlightArrived('nobody', ['a'])
    store.highlightArrived('g', ['gone'])
    store.highlightArrived('g', 'a')
    expect(store.highlightNotice).toBeNull()

    for (const glow of store.glows) {
      store.glowDone(glow.key)
    }
    expect(store.glows).toEqual([])
  })

  it('are jumped to: the view moves, following ends and the elements glow again', () => {
    store.setPeople(ADA, [GRACE])
    add(note('a'))
    store.viewOf('g', { x: 0, y: 0, w: 800, h: 600 })
    store.follow('g')
    store.highlightArrived('g', ['a'])
    const key = store.highlightNotice!.key
    store.jumpToHighlight(key, { x: -500, y: -300, zoom: 1 }, 0)
    expect(store.view).toEqual({ x: -500, y: -300, zoom: 1 })
    expect(store.following).toBeNull()
    expect(store.highlightNotice).toBeNull()
    expect(store.glows).toHaveLength(2)
  })
})

describe("bringing people to one's view", () => {
  const ADA = { id: 'c1', accountId: 'ada', name: 'Ada', color: 0 }
  const GRACE = { id: 'g', accountId: 'grace', name: 'Grace', color: 1 }
  const GRACE_TOO = { id: 'g2', accountId: 'grace', name: 'Grace', color: 1 }
  const KIM = { id: 'k', accountId: 'kim', name: 'Kim', color: 2 }

  it('names every window of one person, or everybody', () => {
    const bring = vi.fn<(ids: readonly string[] | null) => void>()
    store.listener = { ...listener, bring }
    store.setPeople(ADA, [GRACE, GRACE_TOO, KIM])
    store.bring('grace')
    expect(bring).toHaveBeenLastCalledWith(['g', 'g2'])
    store.bring(null)
    expect(bring).toHaveBeenLastCalledWith(null)
    store.bring('nobody')
    expect(bring).toHaveBeenCalledTimes(2)

    // Viewers do not bring anybody.
    store.setRole('viewer')
    expect(store.canBring).toBe(false)
    store.bring(null)
    expect(bring).toHaveBeenCalledTimes(2)
  })

  it('follows the one who brings, and goes back to the view from before', () => {
    store.setPeople(ADA, [GRACE, KIM])
    store.setView({ x: 10, y: 20, zoom: 2 })
    store.viewOf('g', { x: 0, y: 0, w: 800, h: 600 })
    store.broughtBy('g')
    expect(store.following).toBe('g')
    expect(store.bringNotice).toMatchObject({ name: 'Grace', color: 1 })
    expect(store.view).not.toEqual({ x: 10, y: 20, zoom: 2 })

    // Brought again by someone else: going back still leads to the first view.
    store.broughtBy('k')
    expect(store.following).toBe('k')
    store.goBack(store.bringNotice!.key, 0)
    expect(store.following).toBeNull()
    expect(store.bringNotice).toBeNull()
    expect(store.view).toEqual({ x: 10, y: 20, zoom: 2 })

    // "OK" closes the notice and following goes on.
    store.broughtBy('g')
    store.dismissBring(store.bringNotice!.key)
    expect(store.bringNotice).toBeNull()
    expect(store.following).toBe('g')

    // Somebody unknown brings nobody.
    store.broughtBy('nobody')
    expect(store.bringNotice).toBeNull()
  })
})

describe('restoring an earlier state', () => {
  it('writes, removes and brings back as one step that undo takes back', () => {
    add(note('a', { text: 'now' }), note('b'))
    sent = []

    const changed = store.restoreTo([note('a', { text: 'then' }), note('c')])

    expect(changed).toBe(3)
    expect(store.all().map((element) => element.id)).toEqual(['a', 'c'])
    expect(store.get('a')).toMatchObject({ data: { text: 'then' } })
    expect(sent).toEqual(
      expect.arrayContaining([
        { id: 'b', restore: false },
        { id: 'a', restore: true },
        { id: 'c', restore: true },
      ]),
    )
    store.undo()
    expect(store.all().map((element) => element.id)).toEqual(['a', 'b'])
    expect(store.get('a')).toMatchObject({ data: { text: 'now' } })
  })

  it('leaves alone what is already as it was, and viewers cannot', () => {
    add(note('a'))
    sent = []
    expect(store.restoreTo([note('a')])).toBe(0)
    expect(sent).toEqual([])
    store.setRole('viewer')
    expect(store.restoreTo([])).toBe(0)
    expect(store.get('a')).toBeDefined()
  })
})
