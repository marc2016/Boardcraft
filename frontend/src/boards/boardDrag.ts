/**
 * Dragging board tiles onto folders, and out of them onto "All boards". The
 * dragged data has its own type, so that only these targets take it; to other
 * apps the tile is still a link.
 */

import { currentMessages } from '@/i18n'
import { useState, type DragEvent } from 'react'

import { fileBoard, type Board } from '@/lib/api'

export const BOARD_DRAG_TYPE = 'application/x-boardcraft-board'

/** Sent on the window after a board was filed by dragging: the overview reloads. */
export const BOARDS_CHANGED = 'boardcraft:boards-changed'

export interface DraggedBoard {
  id: string
  name: string
  folderId: string | null
}

/** Reads what a tile put into a drag, or null for anything else. */
export function readDraggedBoard(text: string): DraggedBoard | null {
  try {
    const value: unknown = JSON.parse(text)
    if (typeof value !== 'object' || value === null) {
      return null
    }
    const { id, name, folderId } = value as Record<string, unknown>
    if (
      typeof id === 'string' &&
      typeof name === 'string' &&
      (folderId === null || typeof folderId === 'string')
    ) {
      return { id, name, folderId }
    }
  } catch {
    // Not ours.
  }
  return null
}

/** What makes a board's tile draggable onto folders. A board that comes with a shared folder stays where it is. */
export function boardDragProps(board: Board) {
  if (board.viaFolder) {
    return {}
  }
  return {
    draggable: true,
    onDragStart(event: DragEvent) {
      const dragged: DraggedBoard = {
        id: board.id,
        name: board.name,
        folderId: board.folderId,
      }
      event.dataTransfer.setData(BOARD_DRAG_TYPE, JSON.stringify(dragged))
      event.dataTransfer.effectAllowed = 'linkMove'
    },
  }
}

/** Says something to screen readers, from anywhere in the app. */
function announce(text: string) {
  let region = document.getElementById('board-drag-status')
  if (region === null) {
    region = document.createElement('div')
    region.id = 'board-drag-status'
    region.setAttribute('role', 'status')
    region.className = 'sr-only'
    document.body.append(region)
  }
  region.textContent = text
}

function carriesBoard(event: DragEvent) {
  return event.dataTransfer.types.includes(BOARD_DRAG_TYPE)
}

/**
 * A place a board can be dropped on: a folder (its id and name) or the top
 * level (null). `over` is true while a board is held over it.
 */
export function useBoardDrop(
  target: { id: string; name: string; owner?: unknown } | null,
) {
  const [over, setOver] = useState(false)
  // A folder somebody else shared takes no boards: only its owner files into it.
  if (target?.owner) {
    return { over: false, props: {} }
  }
  const props = {
    onDragOver(event: DragEvent) {
      if (!carriesBoard(event)) {
        return
      }
      event.preventDefault()
      event.dataTransfer.dropEffect = 'move'
      if (!over) {
        setOver(true)
      }
    },
    onDragLeave(event: DragEvent) {
      // Moving onto a child of the target is not leaving it.
      if (
        event.relatedTarget instanceof Node &&
        event.currentTarget.contains(event.relatedTarget)
      ) {
        return
      }
      setOver(false)
    },
    onDrop(event: DragEvent) {
      setOver(false)
      const board = readDraggedBoard(
        event.dataTransfer.getData(BOARD_DRAG_TYPE),
      )
      if (board === null) {
        return
      }
      event.preventDefault()
      const folderId = target?.id ?? null
      if (board.folderId === folderId) {
        return
      }
      void fileBoard(board.id, folderId).then(
        () => {
          announce(
            currentMessages().boards.moved(board.name, target?.name ?? null),
          )
          window.dispatchEvent(new Event(BOARDS_CHANGED))
        },
        () => {
          announce(`“${board.name}” could not be moved.`)
          window.dispatchEvent(new Event(BOARDS_CHANGED))
        },
      )
    },
  }
  return { over, props }
}
