import { describe, expect, it } from 'vitest'

import { BoardStore } from './store'
import {
  badge,
  chatParts,
  continues,
  isMine,
  mergeMessages,
  readMark,
  storeReadMark,
  type ChatMessage,
} from './chat'

function message(
  id: string,
  at: number,
  writer = 'ada',
  name = 'Ada',
): ChatMessage {
  return { id, writer, name, guest: false, text: id, at }
}

describe('chat messages', () => {
  it('merges by id in the order of time', () => {
    const merged = mergeMessages(
      [message('b', 2), message('a', 1)],
      [message('c', 3), { ...message('a', 1), text: 'new' }],
    )
    expect(merged.map((each) => each.id)).toEqual(['a', 'b', 'c'])
    expect(merged[0].text).toBe('new')
  })

  it('groups messages of one writer within a few minutes', () => {
    expect(continues(message('b', 60_000), message('a', 0))).toBe(true)
    expect(continues(message('b', 6 * 60_000), message('a', 0))).toBe(false)
    expect(continues(message('b', 1, 'grace', 'Grace'), message('a', 0))).toBe(
      false,
    )
    expect(continues(message('a', 0), undefined)).toBe(false)
  })

  it('makes links of web addresses only', () => {
    expect(chatParts('See https://example.com/a?b=1, then ask.')).toEqual([
      { text: 'See ' },
      { text: 'https://example.com/a?b=1', href: 'https://example.com/a?b=1' },
      { text: ', then ask.' },
    ])
    expect(chatParts('javascript:alert(1) and ftp://x')).toEqual([
      { text: 'javascript:alert(1) and ftp://x' },
    ])
    expect(chatParts('(http://example.com)')).toEqual([
      { text: '(' },
      { text: 'http://example.com', href: 'http://example.com' },
      { text: ')' },
    ])
  })

  it('knows the person’s own messages, as member and as guest', () => {
    expect(isMine(message('a', 0, 'ada'), { accountId: 'ada' })).toBe(true)
    expect(isMine(message('a', 0, 'kim'), { accountId: 'guest:kim' })).toBe(
      true,
    )
    expect(isMine(message('a', 0, 'ada'), { accountId: 'grace' })).toBe(false)
    expect(
      isMine({ ...message('a', 0), writer: null }, { accountId: 'ada' }),
    ).toBe(false)
  })

  it('shows at most 99 in the badge', () => {
    expect(badge(3)).toBe('3')
    expect(badge(99)).toBe('99')
    expect(badge(100)).toBe('99+')
  })

  it('remembers until when a chat was read, only forward', () => {
    localStorage.clear()
    expect(readMark('board')).toBeNull()
    storeReadMark('board', 200)
    storeReadMark('board', 100)
    expect(readMark('board')).toBe(200)
  })
})

describe('chat in the store', () => {
  function store() {
    const board = new BoardStore()
    board.me = {
      id: 'tab',
      accountId: 'ada',
      name: 'Ada',
      color: 0,
      picture: null,
    }
    return board
  }

  it('counts messages of others while the chat is closed and clears on opening', () => {
    const board = store()
    board.applyChat([message('a', 1, 'grace', 'Grace')])
    board.applyChat([message('b', 2, 'ada', 'Ada')])
    board.applyChat([message('a', 1, 'grace', 'Grace')])
    expect(board.chatUnread).toBe(1)
    expect(board.announcement).toBe('New chat message from Grace')
    board.showChat(true)
    expect(board.chatUnread).toBe(0)
    board.applyChat([message('c', 3, 'grace', 'Grace')])
    expect(board.chatUnread).toBe(0)
    expect(board.chatMessages.map((each) => each.id)).toEqual(['a', 'b', 'c'])
  })

  it('opens one panel at a time', () => {
    const board = store()
    board.showComments('note')
    board.showChat(true)
    expect(board.commentsOf).toBeNull()
    board.showComments('note')
    expect(board.chatOpen).toBe(false)
  })

  it('replaces the newest page and keeps what came after it', () => {
    const board = store()
    board.applyChat([message('gone', 1), message('late', 9)])
    board.applyChatPage(null, [message('x', 2), message('y', 3)], true)
    expect(board.chatMessages.map((each) => each.id)).toEqual([
      'x',
      'y',
      'late',
    ])
    expect(board.chatMore).toBe(true)
    board.applyChatPage('x', [message('w', 1)], false)
    expect(board.chatMessages.map((each) => each.id)).toEqual([
      'w',
      'x',
      'y',
      'late',
    ])
    expect(board.chatMore).toBe(false)
    board.removeChat('y')
    expect(board.chatMessages.map((each) => each.id)).toEqual([
      'w',
      'x',
      'late',
    ])
  })
})
