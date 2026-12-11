import { useEffect, useRef, useState } from 'react'
import { mdiLoading } from '@mdi/js'
import { useSearchParams } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { ApiError, confirmEmail } from '@/lib/api'
import { describeError } from '@/lib/errors'

type State =
  | { status: 'confirming' }
  | { status: 'confirmed' }
  | { status: 'failed'; message: string }

const INVALID =
  'This link is not valid any more. A link works once and for a limited time.'

/** Where the link in a confirmation email leads. */
export default function ConfirmEmailPage() {
  const auth = useAuth()
  const { refresh } = auth
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [state, setState] = useState<State>(
    token ? { status: 'confirming' } : { status: 'failed', message: INVALID },
  )
  // A link works once, so the request must not be repeated when React runs the effect again.
  const sent = useRef(false)

  useEffect(() => {
    if (!token || sent.current) {
      return
    }
    sent.current = true
    confirmEmail(token)
      .then(async () => {
        setState({ status: 'confirmed' })
        // A signed-in person may have confirmed a new address of the account.
        await refresh().catch(() => undefined)
      })
      .catch((failure: unknown) =>
        setState({
          status: 'failed',
          message:
            failure instanceof ApiError && failure.code === 'invalid_link'
              ? INVALID
              : describeError(failure),
        }),
      )
  }, [token, refresh])

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">
        Email address confirmation
      </h1>
      {state.status === 'confirming' && (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Icon path={mdiLoading} className="animate-spin" />
          Confirming…
        </p>
      )}
      {state.status === 'confirmed' && (
        <Alert variant="success">Your email address is confirmed.</Alert>
      )}
      {state.status === 'failed' && (
        <Alert variant="destructive">{state.message}</Alert>
      )}
      {state.status !== 'confirming' && (
        <p className="text-sm text-muted-foreground">
          {auth.account ? (
            <TextLink to="/">Go to Boardcraft</TextLink>
          ) : (
            <TextLink to="/sign-in">Sign in</TextLink>
          )}
        </p>
      )}
    </div>
  )
}
