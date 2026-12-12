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

export default function SignInPage() {
  const auth = useAuth()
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
    auth.accountDeleted ? 'Your account has been deleted.' : null,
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
      setNotice(
        'If this address is waiting to be confirmed, we sent a new link.',
      )
    } catch (failure) {
      fail(failure)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="grid gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Sign in</h1>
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
              Send the link again
            </button>
          )}
        </Alert>
      )}
      {notice && <Alert>{notice}</Alert>}
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field
          label="Email address"
          type="email"
          name="email"
          autoComplete="username webauthn"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          aside={
            <TextLink to="/forgot-password" className="text-xs">
              Forgot password?
            </TextLink>
          }
        />
        <Button type="submit" disabled={pending}>
          Sign in
        </Button>
      </form>
      {(passkeysSupported() || auth.oidc) && (
        <div className="grid gap-2">
          <p className="flex items-center gap-3 text-xs text-muted-foreground before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or
          </p>
          {passkeysSupported() && (
            <Button
              type="button"
              variant="outline"
              disabled={pending}
              onClick={signInWithAPasskey}
            >
              <Icon path={mdiFingerprint} />
              Sign in with a passkey
            </Button>
          )}
          {auth.oidc && (
            <Button asChild variant="outline">
              <a href={OIDC_START}>
                <Icon path={mdiLogin} />
                Sign in with {auth.oidc.name}
              </a>
            </Button>
          )}
        </div>
      )}
      {auth.registrationOpen && (
        <p className="text-sm text-muted-foreground">
          No account yet?{' '}
          <TextLink to="/register" state={location.state}>
            Register
          </TextLink>
        </p>
      )}
    </div>
  )
}
