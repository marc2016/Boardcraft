import { beforeEach, describe, expect, it } from 'vitest'

import { eventReader } from '@/lib/api'
import { note as element } from '@/test/elements'

import {
  historyOf,
  KEPT_TURNS,
  mergedSteps,
  privacySeen,
  readConversation,
  skippedQuestions,
  startersFor,
  storeConversation,
  storePrivacySeen,
  type AssistantTurn,
} from './assistant'
import { settleMaps } from './mindmapActions'
import type { TopicData } from './model'
import { BoardStore } from './store'

describe('the stream of a request', () => {
  it('cuts events wherever the pieces end and skips the lines that keep it open', () => {
    const events: [string, string][] = []
    const read = eventReader((name, data) => events.push([name, data]))
    read(':\n\nevent:step\ndata:{"tool":"read')
    read(
      '_board"}\n\n:\n\nevent: text\r\ndata: {"delta":"Hi"}\r\n\r\nevent:done\n',
    )
    expect(events).toEqual([
      ['step', '{"tool":"read_board"}'],
      ['text', '{"delta":"Hi"}'],
    ])
    read('data:{}\n\n')
    expect(events.at(-1)).toEqual(['done', '{}'])
  })

  it('joins the lines of one event', () => {
    const events: [string, string][] = []
    const read = eventReader((name, data) => events.push([name, data]))
    read('data:one\ndata:two\n\n')
    expect(events).toEqual([['message', 'one\ntwo']])
  })
})

const ask = (id: string, text: string): AssistantTurn => ({
  id,
  role: 'user',
  text,
})
const answer = (
  id: string,
  text: string,
  state: 'running' | 'done' = 'done',
): AssistantTurn => ({ id, role: 'assistant', text, steps: [], state })

describe('the conversation of a tab', () => {
  beforeEach(() => {
    sessionStorage.clear()
    localStorage.clear()
  })

  it('is kept per board and ends a request that was running', () => {
    storeConversation('b1', [
      ask('1', 'Make a retro'),
      answer('2', '', 'running'),
    ])
    expect(readConversation('b2')).toEqual([])
    expect(readConversation('b1')).toEqual([
      ask('1', 'Make a retro'),
      { ...answer('2', ''), state: 'stopped' },
    ])
    storeConversation('b1', [])
    expect(readConversation('b1')).toEqual([])
  })

  it('keeps the newest turns only', () => {
    const many = Array.from({ length: KEPT_TURNS + 5 }, (_, at) =>
      ask(String(at), `Turn ${at}`),
    )
    storeConversation('b1', many)
    const kept = readConversation('b1')
    expect(kept).toHaveLength(KEPT_TURNS)
    expect(kept[0].text).toBe('Turn 5')
  })

  it('survives what is not a conversation', () => {
    sessionStorage.setItem('boardcraft.assistant.b1', '{"not":"a list"}')
    expect(readConversation('b1')).toEqual([])
    sessionStorage.setItem('boardcraft.assistant.b1', 'not json')
    expect(readConversation('b1')).toEqual([])
  })

  it('remembers per board that the note on privacy was read', () => {
    expect(privacySeen('b1', false)).toBe(false)
    storePrivacySeen('b1', false)
    expect(privacySeen('b1', false)).toBe(true)
    expect(privacySeen('b2', false)).toBe(false)
    // The note says something new once conversations are kept, so it is read once more.
    expect(privacySeen('b1', true)).toBe(false)
    storePrivacySeen('b1', true)
    expect(privacySeen('b1', true)).toBe(true)
  })

  it('sends the last turns that have words', () => {
    const turns = [
      ...Array.from({ length: 12 }, (_, at) => ask(String(at), `Ask ${at}`)),
      answer('a', ''),
      answer('b', 'Done.'),
    ]
    const history = historyOf(turns)
    expect(history).toHaveLength(10)
    expect(history[0]).toEqual({ role: 'user', text: 'Ask 3' })
    expect(history.at(-1)).toEqual({ role: 'assistant', text: 'Done.' })
  })

  it('sends a question asked back with its options, and skips open ones', () => {
    const asked: AssistantTurn = {
      id: 'q',
      role: 'assistant',
      text: '',
      steps: [],
      state: 'done',
      question: {
        question: 'Which layout?',
        options: [{ label: 'Grid' }, { label: 'Mind map' }],
        multiple: false,
        state: 'open',
      },
    }
    expect(historyOf([asked])).toEqual([
      {
        role: 'assistant',
        text: '[You asked: Which layout? Options: Grid | Mind map]',
      },
    ])
    const [skipped] = skippedQuestions([asked])
    expect(skipped.role === 'assistant' && skipped.question?.state).toBe(
      'skipped',
    )
  })
})

describe('the steps of a request', () => {
  it('shows the same thing done in a row as one line', () => {
    expect(
      mergedSteps([
        { tool: 'read_board', count: 0, failed: false },
        { tool: 'create_elements', count: 3, failed: false },
        { tool: 'create_elements', count: 2, failed: false },
        { tool: 'create_elements', count: 0, failed: true },
        { tool: 'update_elements', count: 1, failed: false },
        { tool: 'create_elements', count: 1, failed: false },
      ]),
    ).toEqual([
      { tool: 'read_board', count: 0, failed: false },
      { tool: 'create_elements', count: 5, failed: false },
      { tool: 'create_elements', count: 0, failed: true },
      { tool: 'update_elements', count: 1, failed: false },
      { tool: 'create_elements', count: 1, failed: false },
    ])
  })
})

describe('what a request changes on the board', () => {
  const note = (id: string, text: string, version = 1) => ({
    ...element(id, { text }),
    version,
  })

  function board() {
    const store = new BoardStore()
    store.setRole('editor')
    store.applyRemote(note('old', 'Before'), false)
    store.applyRemote(note('gone', 'To delete'), false)
    return store
  }

  it('is one step of the history, however many messages brought it', () => {
    const store = board()
    store.followAssistant('r1')
    store.receive(() => store.applyRemote(note('new', 'Made'), false), 'r1')
    store.receive(() => {
      store.applyRemote(note('old', 'After', 2), false)
      store.applyRemoteDeletion('gone')
    }, 'r1')
    // Somebody else's change in between is not part of it.
    store.receive(() => store.applyRemote(note('other', 'Theirs'), false))
    expect(store.canUndo).toBe(false)

    expect(store.closeAssistant('r1').sort()).toEqual(['new', 'old'])
    expect(store.canUndo).toBe(true)
    store.undo()
    expect(store.get('new')).toBeUndefined()
    expect(store.get('old')?.data).toMatchObject({ text: 'Before' })
    expect(store.get('gone')?.data).toMatchObject({ text: 'To delete' })
    expect(store.get('other')).toBeDefined()
    expect(store.canUndo).toBe(false)

    store.redo()
    expect(store.get('new')).toBeDefined()
    expect(store.get('old')?.data).toMatchObject({ text: 'After' })
    expect(store.get('gone')).toBeUndefined()
  })

  it('takes in what this tab finishes, such as laying out a mind map', () => {
    const store = board()
    const topic = (id: string, parent: string | undefined, text: string) => ({
      id,
      type: 'topic' as const,
      z: 5,
      version: 1,
      data: {
        x: 0,
        y: 0,
        w: 10,
        h: 10,
        text,
        side: 'right' as const,
        order: 0,
        folded: false,
        ...(parent === undefined ? {} : { parent }),
      },
    })
    store.followAssistant('r1')
    store.receive(() => {
      store.applyRemote(topic('centre', undefined, 'Launch'), false)
      store.applyRemote(topic('child', 'centre', 'Marketing'), false)
    }, 'r1')

    store.finishAssistant('r1', (ids) => settleMaps(store, ids))

    // Measured and laid out: the child is no longer on top of the centre.
    const centre = store.get('centre')!.data as TopicData
    const child = store.get('child')!.data as TopicData
    expect(centre.w).toBeGreaterThan(10)
    expect(child.x).toBeGreaterThanOrEqual(centre.x + centre.w)
    expect(store.canUndo).toBe(false)
    expect(store.closeAssistant('r1').sort()).toEqual(['centre', 'child'])
    store.undo()
    expect(store.get('centre')).toBeUndefined()
    expect(store.get('child')).toBeUndefined()
    expect(store.canUndo).toBe(false)
  })

  it('is no step for those who did not ask, and none when nothing changed', () => {
    const store = board()
    store.receive(() => store.applyRemote(note('new', 'Made'), false), 'r1')
    expect(store.closeAssistant('r1')).toEqual([])
    store.followAssistant('r2')
    expect(store.closeAssistant('r2')).toEqual([])
    expect(store.canUndo).toBe(false)
  })

  it('shows one panel at a time', () => {
    const store = board()
    store.setAssistant({
      available: true,
      write: true,
      setUp: false,
      provider: 'Anthropic',
      address: null,
    })
    store.showChat(true)
    store.showAssistant(true)
    expect(store.chatOpen).toBe(false)
    store.showComments('old')
    expect(store.assistantOpen).toBe(false)
    store.showAssistant(true)
    expect(store.commentsOf).toBeNull()
    store.showChat(true)
    expect(store.assistantOpen).toBe(false)
    store.showAssistant(true)
    store.setAssistant(null)
    expect(store.assistantOpen).toBe(false)
  })
})

describe('startersFor', () => {
  const ids = (board: Parameters<typeof startersFor>[0]) =>
    startersFor(board).map((starter) => starter.id)

  it('builds on an empty board', () => {
    expect(ids({ elements: 0, selected: 0, write: true })).toEqual([
      'abilities',
      'retro',
      'brainstorm',
      'mindMap',
    ])
  })

  it('reads and tidies a full board', () => {
    expect(ids({ elements: 30, selected: 0, write: true })).toEqual([
      'abilities',
      'tidy',
      'summaryNote',
    ])
  })

  it('works on the selection', () => {
    expect(ids({ elements: 30, selected: 3, write: true })).toEqual([
      'abilities',
      'selectionSort',
      'selectionMindMap',
    ])
  })

  it('offers viewers only the overview', () => {
    expect(ids({ elements: 30, selected: 0, write: false })).toEqual([
      'abilities',
    ])
    expect(ids({ elements: 0, selected: 0, write: false })).toEqual([
      'abilities',
    ])
  })
})
