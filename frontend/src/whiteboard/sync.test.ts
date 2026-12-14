import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { FakeBoardServer } from '@/test/boardServer'
import { note, parking, timer, todo, topic } from '@/test/elements'

import { deleteSelection, duplicateSelection } from './actions'
import { BoardStore } from './store'
import { BoardSync, type SyncOptions } from './sync'

let server: FakeBoardServer

beforeEach(() => {
  vi.useFakeTimers()
  server = new FakeBoardServer()
})

afterEach(() => {
  vi.useRealTimers()
})

/** Somebody opens the board. */
function join(
  name = 'Ada',
  options: Partial<SyncOptions> = {},
): { store: BoardStore; sync: BoardSync } {
  server.next = { accountId: name.toLowerCase(), name }
  const store = new BoardStore()
  const sync = new BoardSync(store, {
    url: 'ws://test/ws/boards/b-sprint',
    createSocket: server.connect,
    ...options,
  })
  sync.start()
  server.accept()
  return { store, sync }
}

function picture(store: BoardStore) {
  return store.all().map(({ id, version, data }) => ({ id, version, data }))
}

describe('opening a board', () => {
  it('shows what the server has', () => {
    server.has(note('a'), note('b'))
    server.rename('Retro', 'plain')
    const { store } = join()
    expect(store.status).toBe('connected')
    expect(store.loaded).toBe(true)
    expect(store.size).toBe(2)
    expect(store.name).toBe('Retro')
    expect(store.background).toBe('plain')
    expect(store.role).toBe('editor')
    expect(store.me?.name).toBe('Ada')
    expect(store.people).toHaveLength(1)
  })

  it('takes topics of a mind map as they are', () => {
    const child = topic('food', {
      parent: 'trip',
      side: 'left',
      order: 2,
      folded: true,
      color: 'teal',
    })
    server.has(topic('trip'), child)
    const { store } = join()
    expect(store.get('food')).toEqual(child)
  })

  it('learns who comes and goes', () => {
    const ada = join('Ada')
    const grace = join('Grace')
    expect(ada.store.people.map((person) => person.name)).toEqual([
      'Ada',
      'Grace',
    ])
    grace.sync.stop()
    expect(ada.store.people.map((person) => person.name)).toEqual(['Ada'])
  })

  it('follows the name, the background and the role', () => {
    const { store } = join()
    server.rename('Retro', 'plain')
    expect(store.name).toBe('Retro')
    expect(store.background).toBe('plain')
    server.setRole(server.last, 'viewer')
    expect(store.role).toBe('viewer')
    expect(store.canEdit).toBe(false)
  })
})

describe('changes', () => {
  it('go out at once when a step is complete and get their version back', () => {
    const { store, sync } = join()
    store.run(() => store.set({ ...note('a'), version: 0 }))
    expect(server.last.sentOf('put')).toHaveLength(1)
    expect(server.last.sentOf('put')[0]).toMatchObject({
      seq: 1,
      elements: [{ id: 'a', type: 'note', z: 1 }],
    })
    expect(store.get('a')?.version).toBe(1)
    expect(sync.settled).toBe(true)
  })

  it('go out at most twenty times a second while a step is open', () => {
    const { store } = join()
    store.begin()
    for (let x = 0; x < 10; x++) {
      store.set({ ...note('a', { x }), version: 0 })
    }
    expect(server.last.sentOf('put')).toHaveLength(0)
    vi.advanceTimersByTime(50)
    expect(server.last.sentOf('put')).toHaveLength(1)
    expect(server.last.sentOf('put')[0].elements).toMatchObject([
      { data: { x: 9 } },
    ])
    store.set(note('a', { x: 20 }))
    store.commit()
    expect(server.last.sentOf('put')).toHaveLength(2)
  })

  it('reach everybody else', () => {
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.run(() => ada.store.set({ ...note('a'), version: 0 }))
    expect(grace.store.get('a')).toMatchObject({ version: 1 })
    grace.store.run(() => grace.store.set(note('a', { text: 'Hi' })))
    expect(ada.store.get('a')).toMatchObject({
      version: 2,
      data: { text: 'Hi' },
    })
    ada.store.run(() => ada.store.remove('a'))
    expect(grace.store.get('a')).toBeUndefined()
  })

  it('are split into messages the server accepts', () => {
    const { store, sync } = join()
    store.run(() => {
      for (let i = 0; i < 450; i++) {
        store.set({ ...note(`n${i}`), version: 0 })
      }
    })
    const puts = server.last.sentOf('put')
    expect(puts.map((put) => (put.elements as unknown[]).length)).toEqual([
      200, 200, 50,
    ])
    store.run(() => store.all().forEach((element) => store.remove(element.id)))
    const deletes = server.last.sentOf('delete')
    expect(deletes.map((message) => (message.ids as unknown[]).length)).toEqual(
      [200, 200, 50],
    )
    expect(server.live()).toHaveLength(0)
    expect(sync.settled).toBe(true)
  })

  it('of a viewer are never sent', () => {
    server.has(note('a'))
    server.role = 'viewer'
    const { store } = join()
    store.run(() => store.set(note('a', { x: 5 })))
    expect(server.last.sentOf('put')).toHaveLength(0)
  })
})

describe('a gesture', () => {
  it('is passed on as moves and stored once when it ends', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const socket = server.last
    const grace = join('Grace')
    ada.store.begin()
    for (let x = 1; x <= 20; x++) {
      ada.store.set(note('a', { x }))
      vi.advanceTimersByTime(50)
    }
    expect(socket.sentOf('put')).toHaveLength(0)
    expect(socket.sentOf('move').length).toBeGreaterThanOrEqual(19)
    expect(socket.sentOf('move').at(-1)?.elements).toEqual([
      { id: 'a', type: 'note', z: 1, data: note('a', { x: 20 }).data },
    ])
    // Grace sees the drag, at the version that is stored.
    expect(grace.store.get('a')).toMatchObject({ version: 1, data: { x: 20 } })
    expect(server.live()[0]).toMatchObject({ version: 1, data: { x: 0 } })
    expect(ada.sync.settled).toBe(false)

    ada.store.set(note('a', { x: 30 }))
    ada.store.commit()
    expect(socket.sentOf('put')).toHaveLength(1)
    expect(server.live()[0]).toMatchObject({ version: 2, data: { x: 30 } })
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(ada.sync.settled).toBe(true)
  })

  it('that goes on is stored every two seconds, also while it holds still', () => {
    server.has(note('a'))
    const { store } = join()
    const socket = server.last
    store.begin()
    for (let x = 1; x <= 50; x++) {
      store.set(note('a', { x }))
      vi.advanceTimersByTime(50)
    }
    // 2.5 seconds of dragging: stored once in between.
    expect(socket.sentOf('put')).toHaveLength(1)
    store.set(note('a', { x: 99 }))
    vi.advanceTimersByTime(50)
    vi.advanceTimersByTime(3_000)
    expect(socket.sentOf('put')).toHaveLength(2)
    expect(server.live()[0]).toMatchObject({ data: { x: 99 } })
    store.commit()
    expect(socket.sentOf('put')).toHaveLength(2)
  })

  it('stores what it creates at once and moves it afterwards', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const socket = server.last
    const grace = join('Grace')
    ada.store.begin()
    ada.store.set({ ...note('b', { x: 10 }), version: 0 })
    ada.store.set({ ...note('c', { x: 20 }), version: 0 })
    vi.advanceTimersByTime(0)
    expect(socket.sentOf('put')).toHaveLength(1)
    expect(socket.sentOf('put')[0].elements).toHaveLength(2)
    expect(grace.store.get('b')).toMatchObject({ data: { x: 10 } })
    ada.store.set(note('b', { x: 15 }))
    vi.advanceTimersByTime(50)
    expect(socket.sentOf('move')).toHaveLength(1)
    expect(grace.store.get('b')).toMatchObject({ data: { x: 15 } })
    // Taking the gesture back deletes them for everybody.
    ada.store.cancel()
    expect(grace.store.get('b')).toBeUndefined()
    expect(grace.store.get('c')).toBeUndefined()
    expect(server.live()).toHaveLength(1)
  })

  it('taken back puts everything back for everybody', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.begin()
    ada.store.set(note('a', { x: 40 }))
    vi.advanceTimersByTime(50)
    expect(grace.store.get('a')?.data).toMatchObject({ x: 40 })
    ada.store.cancel()
    expect(grace.store.get('a')?.data).toMatchObject({ x: 0 })
    expect(picture(ada.store)).toEqual(picture(grace.store))
  })

  it('of somebody who leaves before it is stored leaves the stored board behind', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.begin()
    ada.store.set(note('a', { x: 40 }))
    vi.advanceTimersByTime(50)
    expect(grace.store.get('a')?.data).toMatchObject({ x: 40 })
    // Ada's tab is closed without a word.
    server.drop(server.sockets[0])
    expect(grace.store.get('a')).toMatchObject({ version: 1, data: { x: 0 } })
  })

  it("does not disturb one's own gesture or own change on its way", () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    grace.store.begin()
    grace.store.set(note('a', { x: 7 }))
    ada.store.begin()
    ada.store.set(note('a', { x: 40 }))
    vi.advanceTimersByTime(50)
    expect(grace.store.get('a')?.data).toMatchObject({ x: 7 })
    grace.store.commit()
    ada.store.commit()
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(grace.store.get('a')?.data).toMatchObject({ x: 40 })
  })

  it('of a viewer sends nothing', () => {
    server.has(note('a'))
    server.role = 'viewer'
    const { store } = join()
    store.begin()
    store.set(note('a', { x: 5 }))
    vi.advanceTimersByTime(50)
    store.commit()
    expect(server.last.sentOf('move')).toHaveLength(0)
  })
})

describe('two people at the same element', () => {
  it('the one who writes last wins, and both see the same', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    ada.store.run(() => ada.store.set(note('a', { x: 10 })))
    grace.store.run(() => grace.store.set(note('a', { x: 20 })))
    // Each still sees their own change.
    expect(ada.store.get('a')?.data).toMatchObject({ x: 10 })
    expect(grace.store.get('a')?.data).toMatchObject({ x: 20 })
    server.release()
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(ada.store.get('a')).toMatchObject({ version: 3, data: { x: 20 } })
  })

  it('a gesture is not disturbed by what the other one does meanwhile', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.begin()
    ada.store.set(note('a', { x: 10 }))
    vi.advanceTimersByTime(50)
    grace.store.run(() => grace.store.set(note('a', { x: 500 })))
    // Ada is still dragging: her note stays under her pointer.
    expect(ada.store.get('a')?.data).toMatchObject({ x: 10 })
    ada.store.set(note('a', { x: 30 }))
    ada.store.commit()
    expect(ada.store.get('a')?.data).toMatchObject({ x: 30 })
    expect(picture(ada.store)).toEqual(picture(grace.store))
  })

  it('text both type at the same time keeps what each typed', () => {
    server.has(note('a', { text: 'Plan the trip' }))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    ada.store.run(() =>
      ada.store.set(note('a', { text: 'Plan the long trip' })),
    )
    grace.store.run(() =>
      grace.store.set(note('a', { text: 'Plan the trip!' })),
    )
    server.release()
    vi.advanceTimersByTime(1000)
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(ada.store.get('a')?.data).toMatchObject({
      text: 'Plan the long trip!',
    })
  })

  it('text typed while the other one types elsewhere ends the same for both', () => {
    server.has(note('a', { text: 'one two' }))
    const ada = join('Ada')
    const grace = join('Grace')
    for (let i = 0; i < 3; i++) {
      server.hold()
      const adas = ada.store.get('a')!.data as { text: string }
      const graces = grace.store.get('a')!.data as { text: string }
      ada.store.run(() => ada.store.set(note('a', { text: `${adas.text}a` })))
      grace.store.run(() =>
        grace.store.set(note('a', { text: `g${graces.text}` })),
      )
      server.release()
      vi.advanceTimersByTime(1000)
    }
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(ada.store.get('a')?.data).toMatchObject({ text: 'gggone twoaaa' })
  })

  it("different elements do not get in each other's way", () => {
    server.has(note('a'), note('b'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    ada.store.run(() => ada.store.set(note('a', { x: 10 })))
    grace.store.run(() => grace.store.set(note('b', { x: 20 })))
    server.release()
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(ada.store.get('a')?.data).toMatchObject({ x: 10 })
    expect(ada.store.get('b')?.data).toMatchObject({ x: 20 })
  })

  it('an old version that arrives late changes nothing', () => {
    server.has({ ...note('a', { x: 5 }), version: 4 })
    const { store } = join()
    server.send(server.last, {
      type: 'elements',
      by: 'somebody',
      elements: [{ ...note('a', { x: 99 }), version: 3 }],
    })
    expect(store.get('a')?.data).toMatchObject({ x: 5 })
  })
})

describe('deleting', () => {
  it('wins over a change that is on its way', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    grace.store.run(() => grace.store.remove('a'))
    ada.store.run(() => ada.store.set(note('a', { x: 10 })))
    server.release()
    expect(ada.store.get('a')).toBeUndefined()
    expect(grace.store.get('a')).toBeUndefined()
    expect(server.live()).toHaveLength(0)
    expect(ada.sync.settled).toBe(true)
  })

  it('ends a gesture on the element without bringing it back', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.begin()
    ada.store.set(note('a', { x: 10 }))
    grace.store.run(() => grace.store.remove('a'))
    ada.store.set(note('a', { x: 20 }))
    ada.store.commit()
    expect(ada.store.get('a')).toBeUndefined()
    expect(ada.store.canUndo).toBe(false)
    expect(server.live()).toHaveLength(0)
  })

  it('can be taken back by the one who deleted', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.run(() => ada.store.remove('a'))
    expect(grace.store.get('a')).toBeUndefined()
    ada.store.undo()
    expect(server.last.sent).not.toContainEqual(
      expect.objectContaining({ type: 'put' }),
    )
    const put = server.sockets[0].sentOf('put')[0]
    expect(put.elements).toMatchObject([{ id: 'a', restore: true }])
    expect(grace.store.get('a')).toMatchObject({ version: 3 })
    expect(picture(ada.store)).toEqual(picture(grace.store))
  })

  it('taken back before the server answered leaves the element there', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    ada.store.run(() => ada.store.remove('a'))
    ada.store.undo()
    server.release()
    expect(ada.store.get('a')).toMatchObject({ version: 3 })
    expect(picture(ada.store)).toEqual(picture(grace.store))
  })

  it('does not come back when a step that only changed the element is undone', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.run(() => ada.store.set(note('a', { x: 10 })))
    grace.store.run(() => grace.store.remove('a'))
    ada.store.undo()
    expect(ada.store.get('a')).toBeUndefined()
    expect(server.live()).toHaveLength(0)
  })
})

describe('a lost connection', () => {
  it('is opened again after a pause that grows', () => {
    const { store } = join()
    server.cut()
    expect(store.status).toBe('reconnecting')
    vi.advanceTimersByTime(499)
    expect(server.opened).toBe(1)
    vi.advanceTimersByTime(1)
    expect(server.opened).toBe(2)
    // The server is still away.
    server.refuseWith = 1006
    server.accept()
    server.refuseWith = null
    vi.advanceTimersByTime(999)
    expect(server.opened).toBe(2)
    vi.advanceTimersByTime(1)
    expect(server.opened).toBe(3)
    server.accept()
    expect(store.status).toBe('connected')
    // After a connection that worked, the pauses start short again.
    server.cut()
    vi.advanceTimersByTime(500)
    expect(server.opened).toBe(4)
  })

  it('brings the board up to date and keeps what was done meanwhile', () => {
    server.has(note('a'), note('b'), note('c'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.cut(server.sockets[0])
    // Offline, Ada moves one note, adds one and deletes one.
    ada.store.run(() => {
      ada.store.set(note('a', { x: 10 }))
      ada.store.set({ ...note('new'), version: 0 })
      ada.store.remove('c')
    })
    expect(ada.sync.settled).toBe(false)
    // Meanwhile Grace changes another note and adds one, too.
    grace.store.run(() => {
      grace.store.set(note('b', { text: 'Hi' }))
      grace.store.set({ ...note('hers'), version: 0 })
    })
    vi.advanceTimersByTime(500)
    server.accept()
    expect(ada.sync.settled).toBe(true)
    expect(picture(ada.store)).toEqual(picture(grace.store))
    expect(
      ada.store
        .all()
        .map((element) => element.id)
        .sort(),
    ).toEqual(['a', 'b', 'hers', 'new'])
    expect(ada.store.get('a')?.data).toMatchObject({ x: 10 })
    expect(ada.store.get('b')?.data).toMatchObject({ text: 'Hi' })
  })

  it('sends again what the server never answered', () => {
    server.has(note('a'))
    const { store, sync } = join()
    server.hold()
    store.run(() => store.set(note('a', { x: 10 })))
    // The server stored the change, but its answer is lost with the connection.
    server.cut()
    server.release()
    expect(sync.settled).toBe(false)
    vi.advanceTimersByTime(500)
    server.accept()
    expect(sync.settled).toBe(true)
    expect(server.last.sentOf('put')).toHaveLength(1)
    expect(store.get('a')).toMatchObject({ version: 3, data: { x: 10 } })
  })

  it('takes over what was deleted meanwhile', () => {
    server.has(note('a'), note('b'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.select(['a', 'b'])
    server.cut(server.sockets[0])
    grace.store.run(() => grace.store.remove('a'))
    vi.advanceTimersByTime(500)
    server.accept()
    expect(ada.store.get('a')).toBeUndefined()
    expect(ada.store.selection).toEqual(['b'])
  })

  it('ends for good when the board is gone or the session is over', () => {
    const ada = join('Ada')
    server.cut(server.last, 4404)
    expect(ada.store.status).toBe('gone')
    vi.advanceTimersByTime(60_000)
    server.accept()
    expect(server.sockets).toHaveLength(0)

    const grace = join('Grace')
    server.cut(server.last, 4401)
    expect(grace.store.status).toBe('signed-out')
  })

  it('asks why when the connection could not be opened at all', async () => {
    server.refuseWith = 1006
    const probe = vi.fn().mockResolvedValue('gone')
    const { store } = join('Ada', { probe })
    await vi.advanceTimersByTimeAsync(0)
    expect(probe).toHaveBeenCalledTimes(1)
    expect(store.status).toBe('gone')
    expect(store.loaded).toBe(false)
  })

  it('tries again when the board is still there', async () => {
    server.refuseWith = 1006
    const probe = vi.fn().mockResolvedValue('ok')
    const { store } = join('Ada', { probe })
    await vi.advanceTimersByTimeAsync(0)
    expect(store.status).toBe('connecting')
    server.refuseWith = null
    await vi.advanceTimersByTimeAsync(500)
    server.accept()
    expect(store.status).toBe('connected')
  })
})

describe('a change the server refuses', () => {
  it('is dropped, and the board is taken from the server again', () => {
    server.has(note('a'))
    const { store, sync } = join()
    // The role was lowered, but the news has not arrived yet.
    server.last.role = 'viewer'
    store.run(() => store.set(note('a', { x: 10 })))
    expect(store.status).toBe('reconnecting')
    server.role = 'viewer'
    vi.advanceTimersByTime(500)
    server.accept()
    expect(store.status).toBe('connected')
    expect(store.get('a')?.data).toMatchObject({ x: 0 })
    expect(store.role).toBe('viewer')
    expect(sync.settled).toBe(true)
    expect(server.last.sentOf('put')).toHaveLength(0)
  })
})

describe('presence', () => {
  it('passes the pointer on at most twenty times a second', () => {
    const ada = join('Ada')
    const grace = join('Grace')
    vi.setSystemTime(1_000_000)
    ada.sync.pointerAt({ x: 1, y: 1 })
    ada.sync.pointerAt({ x: 2, y: 2 })
    ada.sync.pointerAt({ x: 3, y: 3 })
    expect(server.sockets[0].sentOf('cursor')).toHaveLength(1)
    vi.advanceTimersByTime(50)
    expect(server.sockets[0].sentOf('cursor')).toEqual([
      { type: 'cursor', x: 1, y: 1 },
      { type: 'cursor', x: 3, y: 3 },
    ])
    const cursor = grace.store.cursors.get(ada.store.me!.id)
    expect(cursor).toMatchObject({ x: 3, y: 3 })
  })

  it('passes the selection on, and again after connecting anew', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.select(['a'])
    expect(grace.store.remoteSelections.get(ada.store.me!.id)).toEqual(['a'])
    server.cut(server.sockets[0])
    expect(grace.store.remoteSelections.size).toBe(0)
    vi.advanceTimersByTime(500)
    server.accept()
    expect(grace.store.remoteSelections.get(ada.store.me!.id)).toEqual(['a'])
  })

  it('keeps the connection alive', () => {
    join()
    vi.advanceTimersByTime(60_000)
    // One at once, to measure the server's clock, then every 25 seconds.
    expect(server.last.sentOf('ping')).toHaveLength(3)
  })
})

describe('leaving the board', () => {
  it('sends what is waiting and closes the connection for good', () => {
    const { store, sync } = join()
    const socket = server.last
    store.begin()
    store.set({ ...note('a'), version: 0 })
    sync.stop()
    expect(socket.sentOf('put')).toHaveLength(1)
    expect(socket.closed).toBe(true)
    vi.advanceTimersByTime(60_000)
    server.accept()
    expect(server.sockets).toHaveLength(0)
    expect(store.listener).toBeNull()
  })
})

describe('reactions', () => {
  it('reach everybody and are kept when the board is opened again', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.react('a', 'thumbs-up', true)
    expect(server.last.sentOf('react')).toHaveLength(0)
    expect(server.sockets[0].sentOf('react')[0]).toMatchObject({
      element: 'a',
      emoji: 'thumbs-up',
      on: true,
    })
    expect(grace.store.reactionsOf('a')[0].people).toEqual([
      { accountId: 'ada', name: 'Ada' },
    ])
    expect(ada.sync.settled).toBe(true)
    const later = join('Linus')
    expect(later.store.reactionsOf('a')[0].people).toHaveLength(1)
  })

  it('show the own reaction at once and keep it while the answer is on its way', () => {
    server.has(note('a'))
    const ada = join('Ada')
    server.hold()
    ada.store.react('a', 'heart', true)
    expect(ada.store.hasReacted('a', 'heart')).toBe(true)
    // Somebody else's reaction arrives first and does not hide the own one.
    server.release()
    server.react('a', 'heart', { accountId: 'grace', name: 'Grace' })
    expect(ada.store.reactionsOf('a')[0].people).toHaveLength(2)
  })

  it('of a guest are marked as their own and named for everybody', () => {
    server.has(note('a'))
    const ada = join('Ada')
    server.next = { accountId: 'guest:g1', name: 'Kim' }
    const kim = new BoardStore()
    const kimsSync = new BoardSync(kim, {
      url: 'ws://test/ws/guest/t',
      createSocket: server.connect,
    })
    kimsSync.start()
    server.accept()
    expect(kim.isGuest).toBe(true)

    kim.react('a', 'heart', true)
    expect(kim.hasReacted('a', 'heart')).toBe(true)
    expect(kim.reactionsOf('a')[0].people).toEqual([
      { accountId: 'guest:g1', name: 'Kim' },
    ])
    expect(kimsSync.settled).toBe(true)
    expect(ada.store.reactionsOf('a')[0]).toMatchObject({
      mine: false,
      people: [{ accountId: 'guest:g1', name: 'Kim' }],
    })

    // Another guest's reaction is not the guest's own.
    server.react('a', 'heart', { accountId: 'guest:g2', name: 'Lou' })
    expect(kim.reactionsOf('a')[0].people).toHaveLength(2)
    expect(kim.hasReacted('a', 'heart')).toBe(true)
    kim.react('a', 'heart', false)
    expect(ada.store.reactionsOf('a')[0].people).toEqual([
      { accountId: 'guest:g2', name: 'Lou' },
    ])
  })

  it('are sent again after a lost connection', () => {
    server.has(note('a'))
    const ada = join('Ada')
    server.cut()
    ada.store.react('a', 'party', true)
    expect(ada.sync.settled).toBe(false)
    vi.advanceTimersByTime(1_000)
    server.accept()
    expect(ada.store.hasReacted('a', 'party')).toBe(true)
    expect(ada.sync.settled).toBe(true)
    expect(server.reactionsOf(['a'])).toHaveLength(1)
  })

  it('follow a duplicated note', () => {
    server.has(note('a'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.react('a', 'laugh', { accountId: 'linus', name: 'Linus' })
    ada.store.select(['a'])
    duplicateSelection(ada.store)
    const copy = ada.store.selection[0]
    expect(server.sockets[0].sentOf('put')[0]).toMatchObject({
      elements: [{ id: copy, copyOf: 'a' }],
    })
    expect(grace.store.reactionsOf(copy)[0].people).toEqual([
      { accountId: 'linus', name: 'Linus' },
    ])
  })
})

describe('the board timer', () => {
  it('arrives with the board and follows every change', () => {
    const ada = join('Ada')
    const grace = join('Grace')

    ada.sync.timer({ action: 'start', seconds: 300 })

    for (const { store } of [ada, grace]) {
      expect(store.timer).toMatchObject({
        state: 'running',
        durationMs: 300_000,
        startedBy: { name: 'Ada' },
      })
    }
    const run = grace.store.timer!.run
    grace.sync.timer({ action: 'pause', run })
    expect(ada.store.timer?.state).toBe('paused')
    expect(join('Linus').store.timer?.state).toBe('paused')
    ada.sync.timer({ action: 'stop', run })
    expect(grace.store.timer).toBeNull()
  })

  it('tells of a refused start without reconnecting', () => {
    const ada = join('Ada')
    const grace = join('Grace')
    ada.sync.timer({ action: 'start', seconds: 60 })
    const opened = server.opened

    grace.sync.timer({ action: 'start', seconds: 180 })

    expect(grace.store.timerNotice).toBe('A timer is already running.')
    expect(grace.store.timer?.durationMs).toBe(60_000)
    expect(server.opened).toBe(opened)
    expect(grace.store.status).toBe('connected')
  })

  it('tells a viewer that only editors control the timer', () => {
    server.role = 'viewer'
    const { store, sync } = join()

    sync.timer({ action: 'start', seconds: 60 })

    expect(store.timerNotice).toBe('Only editors can control the timer.')
    expect(store.status).toBe('connected')
  })

  it('does not keep a command made while reconnecting', () => {
    const { store, sync } = join()
    server.cut()

    sync.timer({ action: 'start', seconds: 60 })
    vi.advanceTimersByTime(500)
    server.accept()

    expect(server.last.sentOf('timer')).toHaveLength(0)
    expect(store.timer).toBeNull()
    expect(store.timerNotice).toMatch(/when the board is connected/)
  })

  it('counts against the server clock, not the computer clock', () => {
    // The computer is two minutes ahead of the server.
    server.now = () => Date.now() - 120_000
    const { store } = join()

    expect(Math.abs(store.clock.now() - server.now())).toBeLessThan(50)
  })

  it('hears the end from the server once, also in a tab in the background', () => {
    const { store } = join()
    const play = vi.fn(() => true)
    store.sound = { play }
    store.timerSound = true
    server.setTimer({
      run: 'r1',
      state: 'running',
      durationMs: 60_000,
      endsAt: server.now() + 60_000,
      remainingMs: 60_000,
      startedBy: { accountId: 'grace', name: 'Grace' },
    })

    server.endTimer()
    store.timerEnded('r1')

    expect(store.timer?.state).toBe('ended')
    expect(play).toHaveBeenCalledTimes(1)
  })
})

describe('timer elements', () => {
  it('arrive with the board and follow every command', () => {
    server.has(timer('t', { seconds: 120 }))
    const ada = join('Ada')
    const grace = join('Grace')

    ada.sync.elementTimer({ element: 't', action: 'start', run: null })

    for (const { store } of [ada, grace]) {
      expect(store.elementTimerOf('t')).toMatchObject({
        mode: 'countdown',
        state: 'running',
        durationMs: 120_000,
      })
    }
    const run = grace.store.elementTimerOf('t')!.run
    grace.sync.elementTimer({ element: 't', action: 'pause', run })
    expect(ada.store.elementTimerOf('t')?.state).toBe('paused')
    expect(join('Linus').store.elementTimerOf('t')?.state).toBe('paused')
    ada.sync.elementTimer({ element: 't', action: 'reset', run })
    expect(grace.store.elementTimerOf('t')).toBeNull()
  })

  it('run apart from each other and from the board timer', () => {
    server.has(timer('a'), timer('b', { mode: 'stopwatch' }))
    const { store, sync } = join()

    sync.timer({ action: 'start', seconds: 600 })
    sync.elementTimer({ element: 'a', action: 'start', run: null })
    sync.elementTimer({ element: 'b', action: 'start', run: null })

    expect(store.elementTimerOf('a')?.mode).toBe('countdown')
    expect(store.elementTimerOf('b')?.mode).toBe('stopwatch')
    expect(store.timer?.durationMs).toBe(600_000)
  })

  it('are reset when the set time changes, and the change is undone like any other', () => {
    server.has(timer('t'))
    const { store, sync } = join()
    sync.elementTimer({ element: 't', action: 'start', run: null })

    store.run(() => store.set(timer('t', { x: 50 })))
    vi.advanceTimersByTime(50)
    expect(store.elementTimerOf('t')?.state).toBe('running')

    store.run(() => store.set(timer('t', { x: 50, seconds: 600 })))
    vi.advanceTimersByTime(50)
    expect(store.elementTimerOf('t')).toBeNull()
    expect(store.get('t')).toMatchObject({ data: { seconds: 600 } })
    sync.elementTimer({ element: 't', action: 'start', run: null })

    // Undoing the new time goes back to the old one, which resets the timer again.
    store.undo()
    vi.advanceTimersByTime(50)
    expect(store.get('t')).toMatchObject({ data: { seconds: 300 } })
    expect(store.elementTimerOf('t')).toBeNull()
  })

  it('are forgotten with their element', () => {
    server.has(timer('t'))
    const { store, sync } = join()
    sync.elementTimer({ element: 't', action: 'start', run: null })

    store.select(['t'])
    deleteSelection(store)
    store.undo()

    expect(store.get('t')).toBeDefined()
    expect(store.elementTimerOf('t')).toBeNull()
  })

  it('tell a viewer that only editors control timers', () => {
    server.has(timer('t'))
    server.role = 'viewer'
    const { store, sync } = join()

    sync.elementTimer({ element: 't', action: 'start', run: null })

    expect(store.timerNotice).toBe('Only editors can control the timer.')
    expect(store.elementTimerOf('t')).toBeNull()
    expect(store.status).toBe('connected')
  })

  it('do not keep a command made while reconnecting', () => {
    server.has(timer('t'))
    const { store, sync } = join()
    server.cut()

    sync.elementTimer({ element: 't', action: 'start', run: null })
    vi.advanceTimersByTime(500)
    server.accept()

    expect(server.last.sentOf('timer')).toHaveLength(0)
    expect(store.elementTimerOf('t')).toBeNull()
    expect(store.timerNotice).toMatch(/when the board is connected/)
  })

  it('sound their end once per run, whoever tells it first', () => {
    server.has(timer('a', { label: 'Station 1' }), timer('b'))
    const { store, sync } = join()
    const play = vi.fn(() => true)
    store.sound = { play }
    store.timerSound = true
    sync.elementTimer({ element: 'a', action: 'start', run: null })
    sync.elementTimer({ element: 'b', action: 'start', run: null })
    const a = store.elementTimerOf('a')!.run

    // The server first for one, the own count first for the other.
    server.endElementTimer('a')
    store.elementTimerEnded('a', a)
    store.elementTimerEnded('b', store.elementTimerOf('b')!.run)
    server.endElementTimer('b')

    expect(play).toHaveBeenCalledTimes(2)
    expect(store.elementTimerOf('a')?.state).toBe('ended')
  })

  it('make no sound for who joins after the end', () => {
    server.has(timer('t'))
    const ada = join('Ada')
    ada.sync.elementTimer({ element: 't', action: 'start', run: null })
    server.endElementTimer('t')
    const { store } = join('Grace')
    const play = vi.fn(() => true)
    store.sound = { play }

    store.elementTimerEnded('t', store.elementTimerOf('t')!.run)

    expect(store.elementTimerOf('t')?.state).toBe('ended')
    expect(play).not.toHaveBeenCalled()
  })
})

describe('parking lots', () => {
  const ADA = { accountId: 'ada', name: 'Ada' }

  it('reach everybody, move between lots and are kept when the board is opened again', () => {
    server.has(parking('p'), parking('q'))
    const ada = join('Ada')
    const grace = join('Grace')
    ada.store.park('p', true)
    expect(server.sockets[0].sentOf('park')[0]).toMatchObject({
      element: 'p',
      on: true,
    })
    expect(grace.store.parkedIn('p')).toEqual([ADA])
    ada.store.park('q', true)
    expect(grace.store.parkedIn('p')).toEqual([])
    expect(grace.store.parkedIn('q')).toEqual([ADA])
    expect(grace.store.lotCount('q')).toEqual({ done: 1, total: 2 })
    expect(ada.sync.settled).toBe(true)
    const later = join('Linus')
    expect(later.store.parkedIn('q')).toEqual([ADA])
  })

  it('show the own parking at once and keep it while the answer is on its way', () => {
    server.has(parking('p'))
    const ada = join('Ada')
    server.hold()
    ada.store.park('p', true)
    expect(ada.store.myLot).toBe('p')
    // Somebody else parks first and does not take the own cursor out.
    server.release()
    server.park('p', { accountId: 'grace', name: 'Grace' })
    expect(ada.store.parkedIn('p')).toHaveLength(2)
    expect(ada.store.myLot).toBe('p')
  })

  it('are sent again after a lost connection', () => {
    server.has(parking('p'))
    const ada = join('Ada')
    server.cut()
    ada.store.park('p', true)
    expect(ada.sync.settled).toBe(false)
    vi.advanceTimersByTime(1_000)
    server.accept()
    expect(ada.store.myLot).toBe('p')
    expect(ada.sync.settled).toBe(true)
    expect(server.parkings.get('p')).toEqual([ADA])
  })

  it('are emptied by an editor for everybody', () => {
    server.has(parking('p'))
    const ada = join('Ada')
    const grace = join('Grace')
    server.park('p', { accountId: 'linus', name: 'Linus' })
    grace.store.park('p', true)
    ada.store.unparkAll('p')
    expect(server.sockets[0].sentOf('unpark-all')).toHaveLength(1)
    expect(grace.store.parkedIn('p')).toEqual([])
    expect(grace.store.myLot).toBeNull()
  })

  it('follow the full list the server sends when members change', () => {
    server.has(parking('p'))
    const ada = join('Ada')
    server.park('p', { accountId: 'grace', name: 'Grace' })
    server.broadcast({ type: 'parkings', parkings: [] })
    expect(ada.store.parkedIn('p')).toEqual([])
  })
})

describe('to-do lists', () => {
  function entries(store: BoardStore) {
    const list = store.get('t')
    return list?.type === 'todo'
      ? list.data.entries.map((entry) =>
          entry.done ? `[x] ${entry.text}` : entry.text,
        )
      : []
  }

  it('send a change of one entry and get the list back', () => {
    server.has(todo('t', ['Book room', 'Send invite']))
    const ada = join('Ada')
    ada.store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    expect(server.last.sentOf('todo')).toEqual([
      {
        type: 'todo',
        seq: expect.any(Number),
        element: 't',
        op: { op: 'done', entry: 'e1', done: true },
      },
    ])
    expect(ada.sync.settled).toBe(true)
    expect(ada.store.get('t')?.version).toBe(2)
  })

  it('ticks of two people at the same time both take effect', () => {
    server.has(todo('t', ['Book room', 'Send invite']))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    ada.store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    grace.store.changeTodo('t', { op: 'done', entry: 'e2', done: true })
    server.release()
    expect(entries(ada.store)).toEqual(['[x] Book room', '[x] Send invite'])
    expect(entries(grace.store)).toEqual(['[x] Book room', '[x] Send invite'])
  })

  it('a move of the list does not take back a tick of somebody else', () => {
    server.has(todo('t', ['Book room']))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    grace.store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    ada.store.run(() => ada.store.set(todo('t', ['Book room'], { x: 300 })))
    server.release()
    for (const store of [ada.store, grace.store]) {
      expect(store.get('t')?.data).toMatchObject({ x: 300 })
      expect(entries(store)).toEqual(['[x] Book room'])
    }
  })

  it('typing goes out a moment later with the text it has by then', () => {
    server.has(todo('t', ['B']))
    const ada = join('Ada')
    ada.store.changeTodo('t', { op: 'text', entry: 'e1', text: 'Bo' }, false)
    ada.store.changeTodo('t', { op: 'text', entry: 'e1', text: 'Book' }, false)
    expect(server.last.sentOf('todo')).toEqual([])
    expect(ada.sync.settled).toBe(false)
    vi.advanceTimersByTime(300)
    expect(server.last.sentOf('todo').map((message) => message.op)).toEqual([
      { op: 'text', entry: 'e1', text: 'Book' },
    ])
    expect(ada.sync.settled).toBe(true)
  })

  it('a change of an entry that somebody removed meanwhile ends as the server has it', () => {
    server.has(todo('t', ['Book room', 'Send invite']))
    const ada = join('Ada')
    const grace = join('Grace')
    server.hold()
    grace.store.changeTodo('t', { op: 'remove', entry: 'e1' })
    ada.store.changeTodo('t', { op: 'done', entry: 'e1', done: true })
    server.release()
    expect(entries(ada.store)).toEqual(['Send invite'])
    expect(entries(grace.store)).toEqual(['Send invite'])
  })
})
