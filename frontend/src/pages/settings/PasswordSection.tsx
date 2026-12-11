import { useState, type FormEvent } from 'react'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { changePassword } from '@/lib/api'
import { useAction } from '@/lib/useAction'

import { SettingsSection } from './SettingsSection'

export function PasswordSection() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    void run(async () => {
      updateAccount(await changePassword(currentPassword, newPassword))
      setCurrentPassword('')
      setNewPassword('')
      setSaved(true)
    })
  }

  return (
    <SettingsSection
      title="Password"
      description={
        account.hasPassword
          ? 'Changing the password signs you out on your other devices.'
          : 'Your account has no password yet. With one you can also sign in without the other ways.'
      }
    >
      <form onSubmit={submit} className="grid gap-3" noValidate>
        {error && <Alert variant="destructive">{error}</Alert>}
        {saved && (
          <Alert variant="success">Your password has been changed.</Alert>
        )}
        {account.hasPassword && (
          <Field
            label="Current password"
            type="password"
            name="current-password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        )}
        <Field
          label="New password"
          type="password"
          name="new-password"
          autoComplete="new-password"
          required
          hint="At least 10 characters."
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          className="justify-self-start"
          disabled={pending || newPassword === ''}
        >
          {account.hasPassword ? 'Change password' : 'Set password'}
        </Button>
      </form>
    </SettingsSection>
  )
}
