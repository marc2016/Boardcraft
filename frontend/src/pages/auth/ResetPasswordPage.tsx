import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { ApiError, resetPassword } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useT } from '@/i18n/LanguageContext'

type State =
  | { status: 'form'; error: string | null; pending: boolean }
  | { status: 'done' }
  | { status: 'invalid' }

/** Where a link to reset the password leads: the person sets a new one. */
export default function ResetPasswordPage() {
  const auth = useAuth()
  const t = useT()
  const [searchParams] = useSearchParams()
  const token = searchParams.get('token')
  // An account an administrator created: its owner chooses the first password.
  const welcome = searchParams.get('welcome') === '1'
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
        {welcome ? t.auth.chooseFirstPassword : t.auth.setNewPassword}
      </h1>
      {state.status === 'invalid' && (
        <>
          <Alert variant="destructive">{t.errors.invalidLinkLong}</Alert>
          <p className="text-sm text-muted-foreground">
            <TextLink to="/forgot-password">{t.auth.askForNewLink}</TextLink>
          </p>
        </>
      )}
      {state.status === 'done' && (
        <>
          <Alert variant="success">{t.auth.passwordChanged}</Alert>
          <p className="text-sm text-muted-foreground">
            <TextLink to="/sign-in">{t.auth.signIn}</TextLink>
          </p>
        </>
      )}
      {state.status === 'form' && (
        <>
          {state.error && <Alert variant="destructive">{state.error}</Alert>}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <Field
              label={t.auth.newPassword}
              type="password"
              name="password"
              autoComplete="new-password"
              required
              autoFocus
              hint={t.auth.passwordHint}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Button type="submit" disabled={state.pending}>
              {t.auth.setPassword}
            </Button>
          </form>
        </>
      )}
    </div>
  )
}
