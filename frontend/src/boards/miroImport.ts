import { useEffect, useRef, useState } from 'react'

import { fetchMiroImport, startMiroImport, type MiroImport } from '@/lib/api'

/** Where the link waits while the person is in Miro to allow access. */
export const MIRO_LINK_KEY = 'boardcraft.miro.link'

/** How often a running import is asked about, in milliseconds. */
const POLL = 1000

/** How connecting Miro went, as the overview learns it from the address it is sent back to. */
export type MiroOutcome = 'connected' | 'failed' | 'unavailable'

/**
 * An import from Miro that keeps running when its dialog is closed: it asks
 * the server until the import has ended, and then has the overview reload.
 */
export function useMiroImport(onDone: () => void) {
  const [job, setJob] = useState<MiroImport | null>(null)
  const done = useRef(onDone)
  useEffect(() => {
    done.current = onDone
  })
  const running = job?.state === 'RUNNING' ? job.id : null

  useEffect(() => {
    if (!running) {
      return
    }
    const controller = new AbortController()
    let timer: ReturnType<typeof setTimeout>
    const ask = () => {
      timer = setTimeout(() => {
        fetchMiroImport(running, controller.signal)
          .then((next) => {
            setJob(next)
            if (next.state === 'DONE') {
              done.current()
            } else if (next.state === 'RUNNING') {
              ask()
            }
          })
          .catch(() => {
            if (!controller.signal.aborted) {
              ask()
            }
          })
      }, POLL)
    }
    ask()
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [running])

  return {
    job,
    async start(link: string, token?: string) {
      setJob(await startMiroImport(link, token))
    },
    reset() {
      setJob(null)
    },
  }
}

export type MiroImportJob = ReturnType<typeof useMiroImport>
