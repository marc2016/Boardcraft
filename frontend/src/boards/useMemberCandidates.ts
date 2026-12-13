import { useEffect, useState } from 'react'

import {
  fetchMemberCandidates,
  MIN_MEMBER_SEARCH,
  type MemberCandidate,
  type MemberTarget,
} from '@/lib/api'

/** How long typing has to pause before the server is asked. */
const PAUSE = 200

/**
 * Registered people that match what the owner typed, asked from the server once
 * typing pauses; none for a search shorter than the server answers. While a new
 * answer is on its way, the last one stays, so that the list does not flicker.
 */
export function useMemberCandidates(
  target: string | MemberTarget,
  query: string,
): MemberCandidate[] {
  const [found, setFound] = useState<{
    query: string
    candidates: MemberCandidate[]
  }>({ query: '', candidates: [] })
  const search = query.trim()
  // Plain values, so that a new object for the same target does not ask again.
  const board =
    typeof target === 'string'
      ? target
      : 'board' in target
        ? target.board
        : null
  const folder =
    typeof target !== 'string' && 'folder' in target ? target.folder : null

  useEffect(() => {
    if (search.length < MIN_MEMBER_SEARCH) {
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetchMemberCandidates(
        board !== null ? { board } : { folder: folder! },
        search,
        controller.signal,
      ).then(
        (candidates) => setFound({ query: search, candidates }),
        () => setFound({ query: search, candidates: [] }),
      )
    }, PAUSE)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [board, folder, search])

  return search.length >= MIN_MEMBER_SEARCH && found.query !== ''
    ? found.candidates
    : []
}
