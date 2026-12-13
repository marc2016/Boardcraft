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
import { VideoFileError } from './videos'

/** Puts a video on the board from a link to YouTube or Vimeo, or from a file of the person's own. */
export function VideoDialog({
  onPlace,
  onPlaceFile,
  uploadLimit = 0,
  onClose,
  opener,
}: {
  /** Places the video; rejects with the server's reason. */
  onPlace: (url: string) => Promise<void>
  /** Uploads and places a video file, telling the share sent; rejects with the reason. */
  onPlaceFile?: (
    file: File,
    onProgress: (share: number) => void,
  ) => Promise<void>
  /** The largest file the instance takes, in bytes; 0 offers no upload. */
  uploadLimit?: number
  onClose: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [url, setUrl] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [progress, setProgress] = useState<number | null>(null)
  const files = onPlaceFile !== undefined && uploadLimit > 0

  async function upload() {
    if (file === null || onPlaceFile === undefined) {
      return
    }
    setPending(true)
    setError(null)
    setProgress(0)
    try {
      await onPlaceFile(file, setProgress)
      onClose()
    } catch (failure) {
      setError(
        failure instanceof VideoFileError
          ? failure.message
          : describeError(failure),
      )
      setProgress(null)
    } finally {
      setPending(false)
    }
  }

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
        <DialogDescription>
          {files
            ? t.board.video.dialogDescriptionWithFiles
            : t.board.video.dialogDescription}
        </DialogDescription>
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
        {files && (
          <div className="grid gap-3 border-t pt-4" data-slot="video-file">
            <div className="grid gap-1.5">
              <Label htmlFor="video-file">{t.board.video.orFile}</Label>
              <Input
                id="video-file"
                type="file"
                accept="video/mp4,video/webm,.mp4,.m4v,.webm"
                aria-describedby="video-file-hint"
                disabled={pending}
                onChange={(event) => {
                  setFile(event.target.files?.[0] ?? null)
                  setError(null)
                }}
              />
              <p id="video-file-hint" className="text-sm text-muted-foreground">
                {t.board.video.fileHint(
                  Math.floor(uploadLimit / (1024 * 1024)),
                )}
              </p>
            </div>
            {progress !== null && (
              <div className="grid gap-1">
                <div
                  role="progressbar"
                  aria-label={t.board.video.uploadProgress}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full bg-primary transition-[width]"
                    style={{ width: `${Math.round(progress * 100)}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {t.board.video.uploading(Math.round(progress * 100))}
                </p>
              </div>
            )}
            <div className="flex justify-end">
              <Button
                type="button"
                disabled={pending || file === null}
                onClick={() => void upload()}
              >
                {t.board.video.upload}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
