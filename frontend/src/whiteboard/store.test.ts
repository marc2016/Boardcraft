import { beforeEach, describe, expect, it, vi } from 'vitest'

import { line, note, shape, text } from '@/test/elements'

import { blankCopy, connectedCopy, duplicateSelection } from './actions'
import { boundsOf, intersects } from './geometry'
import type { BoxElement, LineElement } from './model'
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
    expect(left.data.to).toEqual({ x: 350, y: 0 })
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
