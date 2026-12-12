import { useState, type FormEvent } from 'react'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { changePassword, removePassword, type Account } from '@/lib/api'
import { useAction } from '@/lib/useAction'

import { SettingsSection } from './SettingsSection'

export function PasswordSection() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [saved, setSaved] = useState<'changed' | 'removed' | null>(null)
  const [removing, setRemoving] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved(null)
    void run(async () => {
      updateAccount(await changePassword(currentPassword, newPassword))
      setCurrentPassword('')
      setNewPassword('')
      setSaved('changed')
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
        {saved === 'changed' && (
          <Alert variant="success">Your password has been changed.</Alert>
        )}
        {saved === 'removed' && (
          <Alert variant="success">Your password has been removed.</Alert>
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
      {account.hasPassword && (
        <div className="mt-4 grid gap-2 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            With a passkey or the sign-in provider you do not need a password.
          </p>
          <Button
            type="button"
            variant="ghost"
            className="justify-self-start text-destructive"
            onClick={() => {
              setSaved(null)
              setRemoving(true)
            }}
          >
            Remove password
          </Button>
        </div>
      )}
      <RemovePasswordDialog
        open={removing}
        onClose={() => setRemoving(false)}
        onRemoved={(updated) => {
          updateAccount(updated)
          setCurrentPassword('')
          setNewPassword('')
          setSaved('removed')
        }}
      />
    </SettingsSection>
  )
}

function RemovePasswordDialog({
  open,
  onClose,
  onRemoved,
}: {
  open: boolean
  onClose: () => void
  onRemoved: (account: Account) => void
}) {
  const { pending, error, setError, run } = useAction()
  const [currentPassword, setCurrentPassword] = useState('')

  function close() {
    setError(null)
    setCurrentPassword('')
    onClose()
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onRemoved(await removePassword(currentPassword))
      close()
    })
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) {
          close()
        }
      }}
    >
      {open && (
        <DialogContent>
          <DialogTitle>Remove your password?</DialogTitle>
          <DialogDescription>
            You then sign in with a passkey or the sign-in provider only, and
            you are signed out on your other devices. You can set a password
            again at any time.
          </DialogDescription>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            {error && <Alert variant="destructive">{error}</Alert>}
            <Field
              label="Current password"
              type="password"
              name="current-password"
              autoComplete="current-password"
              required
              autoFocus
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
            <div className="flex justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || currentPassword === ''}
              >
                Remove password
              </Button>
            </div>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )
}
