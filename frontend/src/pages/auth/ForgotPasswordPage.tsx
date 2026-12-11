import { useState, type FormEvent } from 'react'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { requestPasswordReset } from '@/lib/api'
import { useAction } from '@/lib/useAction'

export default function ForgotPasswordPage() {
  const { emailDelivery } = useAuth()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await requestPasswordReset(email)
      setSent(true)
    })
  }

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">Forgot password</h1>
      {!emailDelivery ? (
        <Alert>
          This instance does not send email. Ask an administrator of this
          instance for a link to set a new password.
        </Alert>
      ) : sent ? (
        <Alert variant="success">
          If an account with this address exists, we sent a link to set a new
          password. It is valid for one hour.
        </Alert>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Enter the email address of your account. We send you a link to set a
            new password.
          </p>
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
            <Button type="submit" disabled={pending}>
              Send link
            </Button>
          </form>
        </>
      )}
      <p className="text-sm text-muted-foreground">
        <TextLink to="/sign-in">Back to sign in</TextLink>
      </p>
    </div>
  )
}
