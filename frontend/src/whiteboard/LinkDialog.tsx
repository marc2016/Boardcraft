import { useT } from '@/i18n/LanguageContext'
import { useState, type FormEvent } from 'react'

import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { describeError } from '@/lib/errors'
import { focusOnClose } from '@/lib/focus'

import { webAddress } from './links'

/** Asks for the address of a web page, for a new link card or to change one (#390). */
export function LinkDialog({
  initial = '',
  editing = false,
  onSubmit,
  onClose,
  opener,
}: {
  /** The address the field starts with. */
  initial?: string
  /** Changes a card instead of adding one. */
  editing?: boolean
  /** Places or changes the card; rejects with the server's reason. */
  onSubmit: (url: string) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [url, setUrl] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    const address = webAddress(url)
    if (address === null) {
      setError(t.board.link.onlyWeb)
      return
    }
    setPending(true)
    try {
      await onSubmit(address)
      onClose()
    } catch (failure) {
      setError(describeError(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        onCloseAutoFocus={focusOnClose(opener)}
        data-slot="link-dialog"
      >
        <DialogTitle>
          {editing ? t.board.link.editTitle : t.board.tools.link}
        </DialogTitle>
        <DialogDescription>{t.board.link.dialogDescription}</DialogDescription>
        <form
          onSubmit={(event) => void submit(event)}
          className="grid gap-4"
          noValidate
        >
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="grid gap-1.5">
            <Label htmlFor="link-address">{t.board.link.address}</Label>
            <Input
              id="link-address"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://…"
              value={url}
              autoFocus
              onChange={(event) => {
                setUrl(event.target.value)
                setError(null)
              }}
            />
          </div>
          {pending && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {t.board.link.reading}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || url.trim() === ''}>
              {editing ? t.common.save : t.board.link.add}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
