import { createContext, useContext } from 'react'

import type { Overview } from '@/lib/api'

export type BoardsState =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; overview: Overview }

export type Boards = {
  state: BoardsState
  /** Asks the server again, keeping what is shown until the answer is there. */
  reload: () => Promise<void>
  /** Asks the server again after a failure. */
  retry: () => void
}

export const BoardsContext = createContext<Boards | null>(null)

/** The boards and folders of the signed-in person, for the views of the overview. */
export function useBoards(): Boards {
  const boards = useContext(BoardsContext)
  if (!boards) {
    throw new Error('useBoards needs a BoardsProvider above it')
  }
  return boards
}
