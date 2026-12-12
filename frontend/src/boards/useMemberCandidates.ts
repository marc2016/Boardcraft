import { useEffect, useState } from 'react'

import {
  fetchMemberCandidates,
  MIN_MEMBER_SEARCH,
  type MemberCandidate,
} from '@/lib/api'

/** How long typing has to pause before the server is asked. */
const PAUSE = 200

/**
 * Registered people that match what the owner typed, asked from the server once
 * typing pauses; none for a search shorter than the server answers. While a new
 * answer is on its way, the last one stays, so that the list does not flicker.
 */
export function useMemberCandidates(
  boardId: string,
  query: string,
): MemberCandidate[] {
  const [found, setFound] = useState<{
    query: string
    candidates: MemberCandidate[]
  }>({ query: '', candidates: [] })
  const search = query.trim()

  useEffect(() => {
    if (search.length < MIN_MEMBER_SEARCH) {
      return
    }
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      fetchMemberCandidates(boardId, search, controller.signal).then(
        (candidates) => setFound({ query: search, candidates }),
        () => setFound({ query: search, candidates: [] }),
      )
    }, PAUSE)
    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [boardId, search])

  return search.length >= MIN_MEMBER_SEARCH && found.query !== ''
    ? found.candidates
    : []
}
