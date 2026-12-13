import { useState, type FormEvent } from 'react'
import { mdiFingerprint, mdiLogin } from '@mdi/js'
import { useLocation, useSearchParams } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  ApiError,
  OIDC_START,
  fetchPasskeySignInOptions,
  requestEmailConfirmation,
  signIn,
  signInWithPasskey,
} from '@/lib/api'
import { describeError, messageForCode } from '@/lib/errors'
import { getPasskey, passkeyCancelled, passkeysSupported } from '@/lib/passkeys'
import { useT } from '@/i18n/LanguageContext'

export default function SignInPage() {
  const auth = useAuth()
  const t = useT()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pending, setPending] = useState(false)
  // A reason in the address comes from a sign-in at the OIDC provider that did not work out.
  const [error, setError] = useState<string | null>(() => {
    const code = searchParams.get('error')
    return code ? messageForCode(code) : null
  })
  const [unconfirmed, setUnconfirmed] = useState(false)
  const [notice, setNotice] = useState<string | null>(() =>
    auth.accountDeleted ? t.auth.accountDeleted : null,
  )

  function begin() {
    setPending(true)
    setError(null)
    setNotice(null)
    setUnconfirmed(false)
    if (searchParams.has('error')) {
      setSearchParams({}, { replace: true, state: location.state })
    }
  }

  function fail(failure: unknown) {
    setUnconfirmed(
      failure instanceof ApiError && failure.code === 'email_unconfirmed',
    )
    setError(describeError(failure))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    begin()
    try {
      const { account } = await signIn({ email, password })
      auth.signedIn(account)
    } catch (failure) {
      fail(failure)
    } finally {
      setPending(false)
    }
  }

  async function signInWithAPasskey() {
    begin()
    try {
      const options = await fetchPasskeySignInOptions()
      const credential = await getPasskey(options)
      const { account } = await signInWithPasskey(credential)
      auth.signedIn(account)
    } catch (failure) {
      if (!passkeyCancelled(failure)) {
        fail(failure)
      }
    } finally {
      setPending(false)
    }
  }

  async function sendConfirmationAgain() {
    begin()
    try {
      await requestEmailConfirmation(email)
      setNotice(t.auth.confirmationSentAgain)
    } catch (failure) {
      fail(failure)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="grid gap-5">
      <h1 className="text-xl font-semibold tracking-tight">{t.auth.signIn}</h1>
      {error && (
        <Alert variant="destructive">
          <p>{error}</p>
          {unconfirmed && auth.emailDelivery && (
            <button
              type="button"
              onClick={sendConfirmationAgain}
              disabled={pending}
              className="mt-1 rounded-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-ring"
            >
              {t.auth.sendLinkAgain}
            </button>
          )}
        </Alert>
      )}
      {notice && <Alert>{notice}</Alert>}
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field
          label={t.auth.email}
          type="email"
          name="email"
          autoComplete="username webauthn"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label={t.auth.password}
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aside={
            <TextLink to="/forgot-password" className="text-xs">
              {t.auth.forgotPasswordLink}
            </TextLink>
          }
        />
        <Button type="submit" disabled={pending}>
          {t.auth.signIn}
        </Button>
      </form>
      {(passkeysSupported() || auth.oidc) && (
        <div className="grid gap-2">
          <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            {t.auth.or}
          </p>
          {passkeysSupported() && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={signInWithAPasskey}
            >
              <Icon path={mdiFingerprint} />
              {t.auth.signInWithPasskey}
            </Button>
          )}
          {auth.oidc && (
            <Button asChild variant="outline">
              <a href={OIDC_START}>
                <Icon path={mdiLogin} />
                {t.auth.signInWith(auth.oidc.name)}
              </a>
            </Button>
          )}
        </div>
      )}
      {auth.registrationOpen && (
        <p className="text-sm text-muted-foreground">
          {t.auth.noAccountYet}{' '}
          <TextLink to="/register" state={location.state}>
            {t.auth.register}
          </TextLink>
        </p>
      )}
    </div>
  )
}
