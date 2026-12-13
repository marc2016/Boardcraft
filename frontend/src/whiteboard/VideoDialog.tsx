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

import { parseVideoLink } from './videoLinks'

/** Puts a video on the board from a link to YouTube or Vimeo. */
export function VideoDialog({
  onPlace,
  onClose,
  opener,
}: {
  /** Places the video; rejects with the server's reason. */
  onPlace: (url: string) => Promise<void>
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (parseVideoLink(url) === null) {
      setError(t.board.video.onlyProviders)
      return
    }
    setPending(true)
    try {
      await onPlace(url)
      onClose()
    } catch (failure) {
      setError(describeError(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>{t.board.tools.video}</DialogTitle>
        <DialogDescription>{t.board.video.dialogDescription}</DialogDescription>
        <form
          onSubmit={(event) => void submit(event)}
          className="grid gap-4"
          noValidate
        >
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="grid gap-1.5">
            <Label htmlFor="video-link">{t.board.video.link}</Label>
            <Input
              id="video-link"
              type="url"
              inputMode="url"
              autoComplete="off"
              placeholder="https://www.youtube.com/watch?v=…"
              value={url}
              autoFocus
              onChange={(event) => {
                setUrl(event.target.value)
                setError(null)
              }}
            />
          </div>
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t.common.cancel}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={pending || url.trim() === ''}>
              {t.board.video.add}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
