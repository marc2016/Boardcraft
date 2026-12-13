import { useState, type FormEvent } from 'react'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { requestPasswordReset } from '@/lib/api'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

export default function ForgotPasswordPage() {
  const { emailDelivery } = useAuth()
  const t = useT()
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
      <h1 className="text-xl font-semibold tracking-tight">
        {t.auth.forgotPassword}
      </h1>
      {!emailDelivery ? (
        <Alert>{t.auth.noEmailDelivery}</Alert>
      ) : sent ? (
        <Alert variant="success">{t.auth.resetLinkSent}</Alert>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            {t.auth.forgotPasswordExplained}
          </p>
          {error && <Alert variant="destructive">{error}</Alert>}
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <Field
              label={t.auth.email}
              type="email"
              name="email"
              autoComplete="email"
              required
              autoFocus
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            <Button type="submit" disabled={pending}>
              {t.auth.sendLink}
            </Button>
          </form>
        </>
      )}
      <p className="text-sm text-muted-foreground">
        <TextLink to="/sign-in">{t.auth.backToSignIn}</TextLink>
      </p>
    </div>
  )
}
