import { createContext, useContext, useSyncExternalStore } from 'react'

import type { BoardStore } from './store'
import type { BoardSync } from './sync'

export interface OpenBoard {
  boardId: string
  store: BoardStore
  /** Not there in tests of single parts, which have no server to talk to. */
  sync: BoardSync | null
  /** The guest link, when the board is open as a guest (#13). */
  guestToken?: string
}

export const BoardContext = createContext<OpenBoard | null>(null)

/** The board that is open, for everything on the board screen. Renders again whenever it changes. */
export function useBoard(): OpenBoard {
  const board = useContext(BoardContext)
  if (board === null) {
    throw new Error('Only for what is shown on the board screen.')
  }
  useSyncExternalStore(board.store.subscribe, board.store.getRevision)
  return board
}
