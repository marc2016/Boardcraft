import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import {
  fetchBoardPage,
  type Board,
  type BoardQuery,
  type BoardView,
} from '@/lib/api'
import { describeError } from '@/lib/errors'

/** How many boards the overview asks for at a time: rows of 2, 3, 4 or 6 tiles. */
export const PAGE_SIZE = 48

/** The most boards the server answers at once. */
const MOST_AT_ONCE = 200

export type BoardPages =
  | { status: 'loading' }
  | { status: 'failed'; message: string }
  | {
      status: 'ready'
      boards: Board[]
      total: number
      /** While the next page is on its way. */
      more: boolean
      moreError: string | null
    }

/** The first `count` boards of a view, asked for in as few requests as the server allows. */
async function upTo(
  search: Omit<BoardQuery, 'offset' | 'limit'>,
  count: number,
  signal: AbortSignal,
): Promise<{ boards: Board[]; total: number }> {
  const boards: Board[] = []
  let total = 0
  do {
    const page = await fetchBoardPage(
      {
        ...search,
        offset: boards.length,
        limit: Math.min(MOST_AT_ONCE, count - boards.length),
      },
      signal,
    )
    boards.push(...page.boards)
    total = page.total
    if (page.boards.length === 0) {
      break
    }
  } while (boards.length < Math.min(count, total))
  return { boards, total }
}

/**
 * The boards of a view of the overview, a page at a time. Another view, folder
 * or search starts at the first page; a new `generation` loads as many boards
 * as are shown again, so that changes show without jumping back.
 */
export function useBoardPages(
  view: BoardView,
  folder: string | undefined,
  query: string,
  generation: number,
): BoardPages & { showMore: () => void } {
  const key = `${view}\n${folder ?? ''}\n${query}`
  // The boards with the view, folder and search they belong to.
  const [loaded, setLoaded] = useState<{ key: string; pages: BoardPages }>({
    key,
    pages: { status: 'loading' },
  })
  // Boards of another view or search are not shown, not even for the moment
  // before the effect below starts loading the new ones.
  const pages = useMemo<BoardPages>(
    () => (loaded.key === key ? loaded.pages : { status: 'loading' }),
    [loaded, key],
  )
  const setPages = useCallback(
    (next: BoardPages) => setLoaded({ key, pages: next }),
    [key],
  )
  const shown = useRef<{ key: string; count: number }>({ key, count: 0 })
  // Only the answer to the request asked last counts.
  const latest = useRef(0)

  useEffect(() => {
    const controller = new AbortController()
    const same = shown.current.key === key
    const count = same ? Math.max(PAGE_SIZE, shown.current.count) : PAGE_SIZE
    if (!same) {
      shown.current = { key, count: 0 }
    }
    const asked = ++latest.current
    upTo({ view, folder, query }, count, controller.signal).then(
      ({ boards, total }) => {
        if (asked === latest.current) {
          shown.current = { key, count: boards.length }
          setPages({
            status: 'ready',
            boards,
            total,
            more: false,
            moreError: null,
          })
        }
      },
      (failure: unknown) => {
        if (asked === latest.current && !controller.signal.aborted) {
          setPages({ status: 'failed', message: describeError(failure) })
        }
      },
    )
    return () => controller.abort()
    // `key` stands for view, folder and query.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, generation, setPages])

  const showMore = useCallback(() => {
    if (pages.status !== 'ready' || pages.more) {
      return
    }
    const asked = ++latest.current
    const offset = pages.boards.length
    setPages({ ...pages, more: true, moreError: null })
    fetchBoardPage({ view, folder, query, offset, limit: PAGE_SIZE }).then(
      (page) => {
        if (asked === latest.current) {
          const boards = [...pages.boards, ...page.boards]
          shown.current = { key, count: boards.length }
          setPages({
            status: 'ready',
            boards,
            total: page.total,
            more: false,
            moreError: null,
          })
        }
      },
      (failure: unknown) => {
        if (asked === latest.current) {
          setPages({ ...pages, more: false, moreError: describeError(failure) })
        }
      },
    )
  }, [pages, view, folder, query, key, setPages])

  return { ...pages, showMore }
}
