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

import { SettingsSection } from './SettingsSection'

/** The last section of the settings: leaving Boardcraft for good. */
export function DeleteAccountSection() {
  const [open, setOpen] = useState(false)
  return (
    <SettingsSection
      title="Delete account"
      description="Delete your account and leave this instance for good."
    >
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Delete account…
      </Button>
      {open && <DeleteOwnAccountDialog onClose={() => setOpen(false)} />}
    </SettingsSection>
  )
}

function boards(count: number) {
  return count === 1 ? '1 board' : `${count} boards`
}

/** Says what happens to the own boards and asks for the email address before deleting. */
function DeleteOwnAccountDialog({ onClose }: { onClose: () => void }) {
  const account = useAccount()
  const { accountGone } = useAuth()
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
        <DialogTitle>Delete your account?</DialogTitle>
        <DialogDescription>
          You can no longer sign in, and you are removed from every board. What
          you put on other people&apos;s boards stays there. This cannot be
          undone.
        </DialogDescription>
        {previewError && <Alert variant="destructive">{previewError}</Alert>}
        {preview === null && previewError === null && (
          <p role="status" className="text-sm text-muted-foreground">
            Looking at your boards…
          </p>
        )}
        {preview?.lastAdministrator && (
          <Alert variant="destructive">
            You are the last administrator of this instance. Make someone else
            an administrator first, so that the instance keeps one.
          </Alert>
        )}
        {preview !== null && !preview.lastAdministrator && (
          <form onSubmit={submit} className="grid gap-4" noValidate>
            <ul id={outcome} className="grid list-disc gap-1 pl-5 text-sm">
              {preview.handedOver > 0 && (
                <li>
                  {boards(preview.handedOver)} you own with other people{' '}
                  {preview.handedOver === 1 ? 'goes' : 'go'} to one of their
                  members: an editor if there is one, otherwise a viewer.
                </li>
              )}
              {preview.deleted > 0 && (
                <li>
                  {boards(preview.deleted)} that only you use or that{' '}
                  {preview.deleted === 1 ? 'is' : 'are'} in your trash{' '}
                  {preview.deleted === 1 ? 'is' : 'are'} deleted for good.
                </li>
              )}
              {preview.handedOver === 0 && preview.deleted === 0 && (
                <li>You own no boards.</li>
              )}
            </ul>
            {error && <Alert variant="destructive">{error}</Alert>}
            <Field
              label={`Type ${account.email} to confirm`}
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
                  Cancel
                </Button>
              </DialogClose>
              <Button
                type="submit"
                variant="destructive"
                disabled={pending || !matches}
              >
                Delete my account
              </Button>
            </div>
          </form>
        )}
        {preview?.lastAdministrator && (
          <div className="flex justify-end">
            <DialogClose asChild>
              <Button variant="ghost">Close</Button>
            </DialogClose>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
