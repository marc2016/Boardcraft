import { useState } from 'react'

import { describeError } from './errors'

/**
 * Runs one request at a time for a form or a button and keeps what the person
 * has to see about it: that it is running, and what went wrong.
 */
export function useAction() {
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setPending(true)
    setError(null)
    try {
      await action()
    } catch (failure) {
      setError(describeError(failure))
    } finally {
      setPending(false)
    }
  }

  return { pending, error, setError, run }
}
