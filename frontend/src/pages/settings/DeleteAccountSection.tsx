import { useEffect, useId, useState, type FormEvent } from 'react'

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
import { deleteOwnAccount, fetchOwnDeletion, type OwnDeletion } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './SettingsSection'

/** The last section of the settings: leaving Boardcraft for good. */
export function DeleteAccountSection() {
  const [open, setOpen] = useState(false)
  const t = useT()
  return (
    <SettingsSection
      title={t.settings.deleteAccount.title}
      description={t.settings.deleteAccount.description}
    >
      <Button variant="destructive" onClick={() => setOpen(true)}>
        {t.settings.deleteAccount.open}
      </Button>
      {open && <DeleteOwnAccountDialog onClose={() => setOpen(false)} />}
    </SettingsSection>
  )
}

/** Says what happens to the own boards and asks for the email address before deleting. */
function DeleteOwnAccountDialog({ onClose }: { onClose: () => void }) {
  const account = useAccount()
  const { accountGone } = useAuth()
  const t = useT()
  const { pending, error, run } = useAction()
  const [preview, setPreview] = useState<OwnDeletion | null>(null)
  const [previewError, setPreviewError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const outcome = useId()

  useEffect(() => {
    const controller = new AbortController()
    fetchOwnDeletion(controller.signal).then(setPreview, (failure: unknown) => {
      if (!controller.signal.aborted) {
        setPreviewError(describeError(failure))
      }
    })
    return () => controller.abort()
  }, [])

  const matches = email.trim().toLowerCase() === account.email.toLowerCase()

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await deleteOwnAccount(email)
      accountGone()
    })
  }

  return (
    <Dialog open onOpenChange={(next) => !next && onClose()}>
      <DialogContent>
        <DialogTitle>{t.settings.deleteAccount.confirmTitle}</DialogTitle>
        <DialogDescription>
          {t.settings.deleteAccount.explained}
        </DialogDescription>
        {previewError && <Alert variant="destructive">{previewError}</Alert>}
        {preview === null && previewError === null && (
          <p role="status" className="text-sm text-muted-foreground">
            {t.settings.deleteAccount.looking}
          </p>
        )}
        {preview?.lastAdministrator && (
          <Alert variant="destructive">
            {t.settings.deleteAccount.lastAdministrator}
          </Alert>
        )}
        {preview !== null && !preview.lastAdministrator && (
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <ul id={outcome} className="grid list-disc gap-1 pl-5 text-sm">
              {preview.handedOver > 0 && (
                <li>
                  {t.settings.deleteAccount.handedOver(preview.handedOver)}
                </li>
              )}
              {preview.deleted > 0 && (
                <li>{t.settings.deleteAccount.deleted(preview.deleted)}</li>
              )}
              {preview.handedOver === 0 && preview.deleted === 0 && (
                <li>{t.settings.deleteAccount.noBoards}</li>
              )}
            </ul>
            {error && <Alert variant="destructive">{error}</Alert>}
            <Field
              label={t.settings.deleteAccount.typeToConfirm(account.email)}
              name="confirm-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              aria-describedby={outcome}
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
                disabled={pending || !matches}
              >
                {t.settings.deleteAccount.confirm}
              </Button>
            </div>
          </form>
        )}
        {preview?.lastAdministrator && (
          <div className="flex justify-end">
            <DialogClose asChild>
              <Button variant="ghost">{t.common.close}</Button>
            </DialogClose>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
