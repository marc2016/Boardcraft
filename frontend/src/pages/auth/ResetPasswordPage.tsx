import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError, resetPassword } from '@/lib/api'
import { describeError } from '@/lib/errors'

type State =
  | { status: 'form'; error: string | null; pending: boolean }
  | { status: 'done' }
  | { status: 'invalid' }

/** Where a link to reset the password leads: the person sets a new one. */
export default function ResetPasswordPage() {
  const auth = useAuth()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  const [password, setPassword] = useState('')
  const [state, setState] = useState<State>(
    token
      ? { status: 'form', error: null, pending: false }
      : { status: 'invalid' },
  )

  async function submit(event: FormEvent) {
    event.preventDefault()
    setState({ status: 'form', error: null, pending: true })
    try {
      await resetPassword(token ?? '', password)
      setState({ status: 'done' })
      // The new password ended every session of the account, possibly this one.
      await auth.refresh().catch(() => undefined)
    } catch (failure) {
      setState(
        failure instanceof ApiError && failure.code === 'invalid_link'
          ? { status: 'invalid' }
          : { status: 'form', error: describeError(failure), pending: false },
      )
    }
  }

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">
        Set a new password
      </h1>
      {state.status === 'invalid' && (
        <>
          <Alert variant="destructive">
            This link is not valid any more. A link works once and for a limited
            time.
          </Alert>
          <p className="text-sm text-muted-foreground">
            <TextLink to="/forgot-password">Ask for a new link</TextLink>
          </p>
        </>
      )}
      {state.status === 'done' && (
        <>
          <Alert variant="success">
            Your password has been changed. Sign in with the new one.
          </Alert>
          <p className="text-sm text-muted-foreground">
            <TextLink to="/sign-in">Sign in</TextLink>
          </p>
        </>
      )}
      {state.status === 'form' && (
        <>
          {state.error && <Alert variant="destructive">{state.error}</Alert>}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <Field
              label="New password"
              type="password"
              name="password"
              autoComplete="new-password"
              required
              autoFocus
              hint="At least 10 characters."
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Button type="submit" disabled={state.pending}>
              Set password
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
