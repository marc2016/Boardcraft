import { useEffect, useMemo, useState } from 'react'
import { Outlet } from 'react-router'

import { fetchOverview } from '@/lib/api'
import { describeError } from '@/lib/errors'

import { BoardsContext, type BoardsState } from './BoardsContext'
import { BOARDS_CHANGED } from './boardDrag'
import { onPreviewStored } from './previewStored'

/** What the server says about the person's boards, as the state to show. */
async function load(signal?: AbortSignal): Promise<BoardsState> {
  try {
    return { status: 'ready', overview: await fetchOverview(signal) }
  } catch (failure) {
    return { status: 'failed', message: describeError(failure) }
  }
}

/**
 * Around the views of the overview: loads the person's boards and folders once
 * and keeps them while the person moves between the views.
 */
export function BoardsProvider() {
  const [state, setState] = useState<BoardsState>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then((next) => {
      if (!controller.signal.aborted) {
        setState(next)
      }
    })
    return () => controller.abort()
  }, [])

  // The picture of a board that was just left arrives after the list was loaded.
  useEffect(
    () =>
      onPreviewStored(() => {
        void load().then((next) => {
          if (next.status === 'ready') {
            setState(next)
          }
        })
      }),
    [],
  )

  // A board dragged into or out of a folder, also onto the sidebar.
  useEffect(() => {
    const reload = () => {
      void load().then((next) => {
        if (next.status === 'ready') {
          setState(next)
        }
      })
    }
    window.addEventListener(BOARDS_CHANGED, reload)
    return () => window.removeEventListener(BOARDS_CHANGED, reload)
  }, [])

  const boards = useMemo(
    () => ({
      state,
      reload: async () => setState(await load()),
      retry: () => {
        setState({ status: 'loading' })
        void load().then(setState)
      },
    }),
    [state],
  )

  return (
    <BoardsContext.Provider value={boards}>
      <Outlet />
    </BoardsContext.Provider>
  )
}
