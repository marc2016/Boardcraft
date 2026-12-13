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
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './SettingsSection'

export function PasswordSection() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const t = useT()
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
      title={t.settings.password.title}
      description={
        account.hasPassword
          ? t.settings.password.descriptionWith
          : t.settings.password.descriptionWithout
      }
    >
      <form onSubmit={submit} className="grid gap-3" noValidate>
        {error && <Alert variant="destructive">{error}</Alert>}
        {saved === 'changed' && (
          <Alert variant="success">{t.settings.password.changed}</Alert>
        )}
        {saved === 'removed' && (
          <Alert variant="success">{t.settings.password.removed}</Alert>
        )}
        {account.hasPassword && (
          <Field
            label={t.settings.password.current}
            type="password"
            name="current-password"
            autoComplete="current-password"
            required
            value={currentPassword}
            onChange={(event) => setCurrentPassword(event.target.value)}
          />
        )}
        <Field
          label={t.auth.newPassword}
          type="password"
          name="new-password"
          autoComplete="new-password"
          required
          hint={t.auth.passwordHint}
          value={newPassword}
          onChange={(event) => setNewPassword(event.target.value)}
        />
        <Button
          type="submit"
          variant="outline"
          className="justify-self-start"
          disabled={pending || newPassword === ''}
        >
          {account.hasPassword
            ? t.settings.password.change
            : t.auth.setPassword}
        </Button>
      </form>
      {account.hasPassword && (
        <div className="mt-4 grid gap-2 border-t pt-4">
          <p className="text-sm text-muted-foreground">
            {t.settings.password.removeHint}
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
            {t.settings.password.remove}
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
  const t = useT()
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
          <DialogTitle>{t.settings.password.removeTitle}</DialogTitle>
          <DialogDescription>
            {t.settings.password.removeExplained}
          </DialogDescription>
          <form onSubmit={submit} className="grid gap-4" noValidate>
            {error && <Alert variant="destructive">{error}</Alert>}
            <Field
              label={t.settings.password.current}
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
                  {t.common.cancel}
                </Button>
              </DialogClose>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || currentPassword === ''}
              >
                {t.settings.password.remove}
              </Button>
            </div>
          </form>
        </DialogContent>
      )}
    </Dialog>
  )
}
