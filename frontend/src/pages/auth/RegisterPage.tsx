import { useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { register } from '@/lib/api'
import { passkeysSupported } from '@/lib/passkeys'
import { useAction } from '@/lib/useAction'

export default function RegisterPage() {
  const auth = useAuth()
  const location = useLocation()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  /** The address a confirmation link was sent to, once that has happened. */
  const [sentTo, setSentTo] = useState<string | null>(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const { account, confirmationRequired } = await register({
        email,
        name,
        password,
      })
      if (confirmationRequired || !account) {
        setSentTo(email)
      } else {
        auth.signedIn(account, { offerPasskey: passkeysSupported() })
      }
    })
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
        <Field
          label="Password"
          type="password"
          name="password"
          autoComplete="new-password"
          required
          hint="At least 10 characters."
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Button type="submit" disabled={pending}>
          Create account
        </Button>
      </form>
      <p className="text-sm text-muted-foreground">
        Already have an account?{' '}
        <TextLink to="/sign-in" state={location.state}>
          Sign in
        </TextLink>
      </p>
    </div>
  )
}
