import { useCallback, useEffect, useMemo, useState } from 'react'
import { Outlet } from 'react-router'

import { fetchFolders } from '@/lib/api'
import { describeError } from '@/lib/errors'

import { BoardsContext, type BoardsState } from './BoardsContext'
import { BOARDS_CHANGED } from './boardDrag'
import { onPreviewStored } from './previewStored'

/** What the server says about the person's folders, as the state to show. */
async function load(signal?: AbortSignal): Promise<BoardsState> {
  try {
    return { status: 'ready', folders: await fetchFolders(signal) }
  } catch (failure) {
    return { status: 'failed', message: describeError(failure) }
  }
}

/**
 * Around the views of the overview: loads the person's folders once and keeps
 * them while the person moves between the views. The views load their boards a
 * page at a time and load them again when `generation` changes.
 */
export function BoardsProvider() {
  const [state, setState] = useState<BoardsState>({ status: 'loading' })
  const [generation, setGeneration] = useState(0)

  const show = useCallback((next: BoardsState) => {
    setState(next)
    setGeneration((current) => current + 1)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(controller.signal).then((next) => {
      if (!controller.signal.aborted) {
        show(next)
      }
    })
    return () => controller.abort()
  }, [show])

  // The picture of a board that was just left arrives after the list was loaded;
  // a board dragged into or out of a folder, also onto the sidebar, moves it.
  useEffect(() => {
    const reload = () => {
      void load().then((next) => {
        if (next.status === 'ready') {
          show(next)
        }
      })
    }
    const stopPreviews = onPreviewStored(reload)
    window.addEventListener(BOARDS_CHANGED, reload)
    return () => {
      stopPreviews()
      window.removeEventListener(BOARDS_CHANGED, reload)
    }
  }, [show])

  const boards = useMemo(
    () => ({
      state,
      generation,
      reload: async () => show(await load()),
      retry: () => {
        setState({ status: 'loading' })
        void load().then(show)
      },
    }),
    [state, generation, show],
  )

  return (
    <BoardsContext.Provider value={boards}>
      <Outlet />
    </BoardsContext.Provider>
  )
}
