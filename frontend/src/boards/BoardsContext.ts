import { createContext, useContext } from 'react'

import type { FolderList } from '@/lib/api'

export type BoardsState =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; folders: FolderList }

export type Boards = {
  state: BoardsState
  /**
   * Counts the loads of the folders: the boards of the open view are asked for
   * again whenever it changes, keeping as many as were shown.
   */
  generation: number
  /** Asks the server again, keeping what is shown until the answer is there. */
  reload: () => Promise<void>
  /** Asks the server again after a failure. */
  retry: () => void
}

export const BoardsContext = createContext<Boards | null>(null)

/** The folders of the signed-in person, for the views of the overview, which load their boards themselves. */
export function useBoards(): Boards {
  const boards = useContext(BoardsContext)
  if (!boards) {
    throw new Error('useBoards needs a BoardsProvider above it')
  }
  return boards
}
