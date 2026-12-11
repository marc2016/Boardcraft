import { useState, type FormEvent } from 'react'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { changeEmail, renameAccount } from '@/lib/api'
import { useAction } from '@/lib/useAction'

import { SettingsSection } from './SettingsSection'

export function ProfileSection() {
  return (
    <SettingsSection
      title="Profile"
      description="Your name as others see it, and the address you sign in with."
    >
      <div className="grid gap-6">
        <NameForm />
        <EmailForm />
      </div>
    </SettingsSection>
  )
}

function NameForm() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [name, setName] = useState(account.name)
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    void run(async () => {
      const changed = await renameAccount(name)
      updateAccount(changed)
      setName(changed.name)
      setSaved(true)
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {error && <Alert variant="destructive">{error}</Alert>}
      {saved && <Alert variant="success">Your name has been saved.</Alert>}
      <Field
        label="Name"
        name="name"
        autoComplete="name"
        required
        maxLength={80}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        type="submit"
        variant="outline"
        className="justify-self-start"
        disabled={pending || name.trim() === account.name}
      >
        Save name
      </Button>
    </form>
  )
}

function EmailForm() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState(account.email)
  const [currentPassword, setCurrentPassword] = useState('')
  const [result, setResult] = useState<
    { kind: 'saved' } | { kind: 'sent'; to: string } | null
  >(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    setResult(null)
    void run(async () => {
      const answer = await changeEmail(email, currentPassword)
      updateAccount(answer.account)
      setCurrentPassword('')
      if (answer.confirmationRequired) {
        setResult({ kind: 'sent', to: email.trim() })
        setEmail(answer.account.email)
      } else {
        setResult({ kind: 'saved' })
        setEmail(answer.account.email)
      }
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {error && <Alert variant="destructive">{error}</Alert>}
      {result?.kind === 'saved' && (
        <Alert variant="success">Your email address has been changed.</Alert>
      )}
      {result?.kind === 'sent' && (
        <Alert variant="success">
          We sent a link to <strong className="break-all">{result.to}</strong>.
          Your address changes when you open it.
        </Alert>
      )}
      <Field
        label="Email address"
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {account.hasPassword && (
        <Field
          label="Current password"
          type="password"
          name="email-current-password"
          autoComplete="current-password"
          required
          hint="Needed to change the email address."
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      )}
      <Button
        type="submit"
        variant="outline"
        className="justify-self-start"
        disabled={pending || email.trim() === account.email}
      >
        Change email address
      </Button>
    </form>
  )
}
