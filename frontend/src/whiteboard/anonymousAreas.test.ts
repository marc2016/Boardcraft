import { describe, expect, it } from 'vitest'

import { anonymousArea, note } from '@/test/elements'

import {
  anonymousAreas,
  inAnonymousArea,
  liesInAnonymousArea,
  newAnonymousArea,
} from './anonymousAreas'
import { roomName } from './roomLayout'
import { newRoom, roomsOnBoard } from './rooms'
import { BoardStore } from './store'

describe('anonymous areas', () => {
  const area = anonymousArea('area', { x: 0, y: 0, w: 400, h: 300 })

  it('hold the points inside their frame', () => {
    expect(inAnonymousArea({ x: 10, y: 10 }, [area])).toBe(true)
    expect(inAnonymousArea({ x: 400, y: 300 }, [area])).toBe(true)
    expect(inAnonymousArea({ x: 401, y: 10 }, [area])).toBe(false)
    expect(inAnonymousArea({ x: 10, y: 10 }, [])).toBe(false)
  })

  it('hold the elements whose middle lies in them', () => {
    const scene = () => undefined
    expect(
      liesInAnonymousArea(note('a', { x: 300, y: 10 }), [area], scene),
    ).toBe(true)
    expect(
      liesInAnonymousArea(note('b', { x: 360, y: 10 }), [area], scene),
    ).toBe(false)
  })

  it('are never smaller than a room, and show their own name when blank', () => {
    const drawn = newAnonymousArea({ x: 5, y: 6, w: 100, h: 100 }, 3)
    expect(drawn.data).toMatchObject({
      x: 5,
      y: 6,
      w: 400,
      h: 300,
      label: '',
      anonymous: true,
    })
    expect(roomName(drawn)).toBe('Anonymous area')
  })

  it('are no rooms of a breakout', () => {
    const store = new BoardStore()
    store.setRole('editor')
    const room = newRoom({ x: 1000, y: 0 }, 1, 'Room 1')
    store.run(() => {
      store.set(area)
      store.set(room)
    })
    expect(roomsOnBoard(store).map((element) => element.id)).toEqual([room.id])
    expect(anonymousAreas(store.all()).map((element) => element.id)).toEqual([
      'area',
    ])
  })
})
