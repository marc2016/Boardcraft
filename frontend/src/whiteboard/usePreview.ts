import { useEffect } from 'react'

import { announcePreviewStored } from '@/boards/previewStored'
import { uploadBoardPreview } from '@/lib/api'

import { previewOf } from './picture'
import type { BoardStore } from './store'

/** How long after the person's last change the preview is made. */
export const PREVIEW_DELAY = 5_000

/**
 * Keeps the preview picture of the board up to date: a while after the
 * person's last change, and when they leave the board. Nothing depends on it,
 * so a picture that cannot be made or stored is simply left out.
 */
export function useBoardPreview(
  store: BoardStore,
  boardId: string,
  /** Off for guests, who cannot store a picture. */
  on = true,
) {
  useEffect(() => {
    if (!on) {
      return
    }
    let stored = store.changes
    let seen = store.changes
    let timer: ReturnType<typeof setTimeout> | undefined

    const save = async () => {
      timer = undefined
      const upTo = store.changes
      if (upTo === stored || !store.canEdit) {
        return
      }
      try {
        const image = await previewOf(store)
        if (image !== null) {
          await uploadBoardPreview(boardId, image)
          stored = upTo
          announcePreviewStored()
        }
      } catch {
        // The tile keeps the picture it has.
      }
    }

    const unsubscribe = store.subscribe(() => {
      if (store.changes !== seen) {
        seen = store.changes
        clearTimeout(timer)
        timer = setTimeout(() => void save(), PREVIEW_DELAY)
      }
    })
    return () => {
      unsubscribe()
      clearTimeout(timer)
      void save()
    }
  }, [store, boardId, on])
}
