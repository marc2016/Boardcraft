import { mdiFingerprint } from '@mdi/js'
import { useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  fetchPasskeyRegistrationOptions,
  register,
  registerWithPasskey,
  type Account,
} from '@/lib/api'
import { defaultPasskeyName } from '@/lib/passkeyName'
import {
  createPasskey,
  passkeyCancelled,
  passkeysSupported,
} from '@/lib/passkeys'
import { useAction } from '@/lib/useAction'

export default function RegisterPage() {
  const auth = useAuth()
  const location = useLocation()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  /** Whether the account gets a password; with passkey support the passkey comes first. */
  const [withPassword, setWithPassword] = useState(() => !passkeysSupported())
  /** Set when the person closed the browser's passkey dialog. */
  const [cancelled, setCancelled] = useState(false)
  /** The address a confirmation link was sent to, once that has happened. */
  const [sentTo, setSentTo] = useState<string | null>(null)

  function registered(
    {
      account,
      confirmationRequired,
    }: { account: Account | null; confirmationRequired: boolean },
    offerPasskey: boolean,
  ) {
    if (confirmationRequired || !account) {
      setSentTo(email)
    } else {
      auth.signedIn(account, { offerPasskey })
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setCancelled(false)
    if (withPassword) {
      void run(async () => {
        registered(
          await register({ email, name, password }),
          passkeysSupported(),
        )
      })
      return
    }
    void run(async () => {
      const options = await fetchPasskeyRegistrationOptions({ email, name })
      let credential: unknown
      try {
        credential = await createPasskey(options)
      } catch (failure) {
        if (passkeyCancelled(failure)) {
          setCancelled(true)
          return
        }
        throw failure
      }
      registered(
        await registerWithPasskey(defaultPasskeyName(), credential),
        false,
      )
    })
  }

  function choosePassword(chosen: boolean) {
    setCancelled(false)
    setWithPassword(chosen)
  }

  if (sentTo !== null) {
    return (
      <div className="grid gap-4">
        <h1 className="text-xl font-semibold tracking-tight">
          Confirm your email address
        </h1>
        <Alert variant="success">
          We sent a link to <strong className="break-all">{sentTo}</strong>.
          Open it to finish registering.
        </Alert>
        <p className="text-sm text-muted-foreground">
          <TextLink to="/sign-in" state={location.state}>
            Back to sign in
          </TextLink>
        </p>
      </div>
    )
  }

  if (!auth.registrationOpen) {
    return (
      <div className="grid gap-4">
        <h1 className="text-xl font-semibold tracking-tight">Register</h1>
        <Alert>Registration is closed on this instance.</Alert>
        <p className="text-sm text-muted-foreground">
          <TextLink to="/sign-in" state={location.state}>
            Back to sign in
          </TextLink>
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-5">
      <h1 className="text-xl font-semibold tracking-tight">Register</h1>
      {error && <Alert variant="destructive">{error}</Alert>}
      {cancelled && (
        <Alert>
          No account was created. Try again, or use a password instead.
        </Alert>
      )}
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field
          label="Email address"
          type="email"
          name="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Name"
          name="name"
          autoComplete="name"
          required
          maxLength={80}
          hint="Shown to the people you work with."
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        {withPassword && (
          <Field
            label="Password"
            type="password"
            name="password"
            autoComplete="new-password"
            required
            autoFocus={passkeysSupported()}
            hint="At least 10 characters."
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
        {withPassword ? (
          <Button type="submit" disabled={pending}>
            Create account
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            <Icon path={mdiFingerprint} />
            Create account with a passkey
          </Button>
        )}
        {passkeysSupported() && (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => choosePassword(!withPassword)}
          >
            {withPassword ? 'Use a passkey instead' : 'Use a password instead'}
          </Button>
        )}
      </form>
      {!withPassword && (
        <p className="text-sm text-muted-foreground">
          You sign in with your fingerprint, your face or your device's PIN. No
          password needed.
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        Already have an account?{' '}
        <TextLink to="/sign-in" state={location.state}>
          Sign in
        </TextLink>
      </p>
    </div>
  )
}
