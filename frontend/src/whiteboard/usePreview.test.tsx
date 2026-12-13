import { act, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { onPreviewStored } from '@/boards/previewStored'
import { note } from '@/test/elements'
import { server } from '@/test/server'

import { previewOf } from './picture'
import { BoardStore } from './store'
import { PREVIEW_DELAY, useBoardPreview } from './usePreview'

// A browser is needed to turn a board into a picture; here any picture will do.
vi.mock('./picture', () => ({ previewOf: vi.fn() }))

const PICTURE = new Blob(['png'], { type: 'image/png' })
const uploads = () => server.requests('PUT', '/api/boards/b-sprint/preview')

function boardOf(role: 'editor' | 'viewer' = 'editor') {
  const store = new BoardStore()
  store.setRole(role)
  store.applyRemote(note('n1'), false)
  return store
}

beforeEach(() => {
  vi.useFakeTimers()
  vi.mocked(previewOf).mockResolvedValue(PICTURE)
  server.on('PUT', '/api/boards/b-sprint/preview', () => undefined)
})

afterEach(() => {
  vi.useRealTimers()
})

describe('the preview picture of a board', () => {
  it('is stored a while after the last change, once for several changes in a row', async () => {
    const store = boardOf()
    renderHook(() => useBoardPreview(store, 'b-sprint'))

    act(() => store.run(() => store.set(note('n1', { x: 10 }))))
    await act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY - 1_000))
    act(() => store.run(() => store.set(note('n1', { x: 20 }))))
    await act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY - 1_000))
    expect(uploads()).toHaveLength(0)

    await act(() => vi.advanceTimersByTimeAsync(1_000))

    expect(uploads()).toHaveLength(1)
    expect(uploads()[0].body).toBe(PICTURE)
  })

  it('is stored when the board is left with changes, and the overview hears of it', async () => {
    const store = boardOf()
    const heard = vi.fn<() => void>()
    const stop = onPreviewStored(heard)
    const { unmount } = renderHook(() => useBoardPreview(store, 'b-sprint'))
    act(() => store.run(() => store.set(note('n1', { x: 10 }))))

    unmount()
    await act(() => vi.advanceTimersByTimeAsync(0))

    expect(uploads()).toHaveLength(1)
    expect(heard).toHaveBeenCalledOnce()
    stop()
  })

  it('is left as it is when nothing was changed or somebody else changed the board', async () => {
    const store = boardOf()
    const { unmount } = renderHook(() => useBoardPreview(store, 'b-sprint'))

    act(() => store.applyRemote(note('n2', { x: 300 }), false))
    await act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY))
    unmount()
    await act(() => vi.advanceTimersByTimeAsync(0))

    expect(uploads()).toHaveLength(0)
  })

  it('keeps the old picture when a new one cannot be made', async () => {
    vi.mocked(previewOf).mockRejectedValue(new Error('no canvas'))
    const store = boardOf()
    const heard = vi.fn<() => void>()
    const stop = onPreviewStored(heard)
    renderHook(() => useBoardPreview(store, 'b-sprint'))

    act(() => store.run(() => store.set(note('n1', { x: 10 }))))
    await act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY))

    expect(uploads()).toHaveLength(0)
    expect(heard).not.toHaveBeenCalled()
    stop()
  })

  describe('of a board that has none yet', () => {
    const loaded = (
      role: 'editor' | 'viewer',
      ...elements: ReturnType<typeof note>[]
    ) => {
      const store = new BoardStore()
      store.setRole(role)
      return { store, load: () => store.reset(elements, new Set(), new Set()) }
    }

    it('is made once the board has loaded, without a change', async () => {
      const { store, load } = loaded('editor', note('n1'))
      renderHook(() => useBoardPreview(store, 'b-sprint', true, true))
      act(load)

      await act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY))

      expect(uploads()).toHaveLength(1)
    })

    it('is made when the board is left before that', async () => {
      const { store, load } = loaded('editor', note('n1'))
      const { unmount } = renderHook(() =>
        useBoardPreview(store, 'b-sprint', true, true),
      )
      act(load)

      unmount()
      await act(() => vi.advanceTimersByTimeAsync(0))

      expect(uploads()).toHaveLength(1)
    })

    it('is not made for an empty board, for a viewer, or when the board has one', async () => {
      for (const [role, missing, elements] of [
        ['editor', true, []],
        ['viewer', true, [note('n1')]],
        ['editor', false, [note('n1')]],
      ] as const) {
        const { store, load } = loaded(role, ...elements)
        const { unmount } = renderHook(() =>
          useBoardPreview(store, 'b-sprint', true, missing),
        )
        act(load)
        await act(() => vi.advanceTimersByTimeAsync(PREVIEW_DELAY))
        unmount()
        await act(() => vi.advanceTimersByTimeAsync(0))
      }

      expect(uploads()).toHaveLength(0)
    })
  })
})
