import { useEffect, useRef, useState } from 'react'
import { mdiLoading } from '@mdi/js'
import { useSearchParams } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { ApiError, confirmEmail } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { currentMessages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'

type State =
  | { status: 'confirming' }
  | { status: 'confirmed' }
  | { status: 'failed'; message: string }

/** Where the link in a confirmation email leads. */
export default function ConfirmEmailPage() {
  const auth = useAuth()
  const t = useT()
  const { refresh } = auth
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [state, setState] = useState<State>(
    token
      ? { status: 'confirming' }
      : { status: 'failed', message: t.errors.invalidLinkLong },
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
              ? currentMessages().errors.invalidLinkLong
              : describeError(failure),
        }),
      )
  }, [token, refresh])

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">
        {t.auth.confirmation}
      </h1>
      {state.status === 'confirming' && (
        <p
          role="status"
          className="flex items-center gap-2 text-sm text-muted-foreground"
        >
          <Icon path={mdiLoading} className="animate-spin" />
          {t.auth.confirming}
        </p>
      )}
      {state.status === 'confirmed' && (
        <Alert variant="success">{t.auth.confirmed}</Alert>
      )}
      {state.status === 'failed' && (
        <Alert variant="destructive">{state.message}</Alert>
      )}
      {state.status !== 'confirming' && (
        <p className="text-sm text-muted-foreground">
          {auth.account ? (
            <TextLink to="/">{t.auth.goToBoardcraft}</TextLink>
          ) : (
            <TextLink to="/sign-in">{t.auth.signIn}</TextLink>
          )}
        </p>
      )}
    </div>
  )
}
