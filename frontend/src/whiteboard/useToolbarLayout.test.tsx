import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'
import { beforeEach, describe, expect, it } from 'vitest'

import { server } from '@/test/server'

import { BoardContext } from './BoardContext'
import { BoardStore } from './store'
import { forgetToolbarLayout, useToolbarLayout } from './useToolbarLayout'

const LAYOUT = { order: ['note', 'pen'], hidden: ['shape'] }

function asGuest({ children }: { children: ReactNode }) {
  return (
    <BoardContext.Provider
      value={{
        boardId: 'b-sprint',
        store: new BoardStore(),
        sync: null,
        guestToken: 'token',
      }}
    >
      {children}
    </BoardContext.Provider>
  )
}

beforeEach(() => {
  forgetToolbarLayout()
  localStorage.clear()
})

describe('the toolbar layout of a guest (#294)', () => {
  it('is neither asked for nor saved on the server, only kept on the device', async () => {
    const { result } = renderHook(() => useToolbarLayout(), {
      wrapper: asGuest,
    })
    await act(() => result.current.save(LAYOUT))

    expect(result.current.layout).toEqual(LAYOUT)
    expect(server.requests('GET', '/api/account/toolbar')).toHaveLength(0)
    expect(server.requests('PUT', '/api/account/toolbar')).toHaveLength(0)

    await act(() => result.current.reset())
    expect(result.current.layout).toBeNull()
    expect(server.requests('DELETE', '/api/account/toolbar')).toHaveLength(0)
  })
})
