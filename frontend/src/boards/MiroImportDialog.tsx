import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router'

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
import { useT } from '@/i18n/LanguageContext'
import {
  ApiError,
  fetchMiroStatus,
  MIRO_CONNECT,
  type MiroImport,
  type MiroStatus,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { focusOnClose } from '@/lib/focus'

import {
  MIRO_LINK_KEY,
  type MiroImportJob,
  type MiroOutcome,
} from './miroImport'

/**
 * Imports a Miro board: the link, access by connecting Miro or by a token,
 * the progress, and at the end what was imported and what was left out.
 */
export function MiroImportDialog({
  importer,
  outcome,
  opener,
  onClose,
}: {
  importer: MiroImportJob
  /** How connecting Miro went, when the person has just come back from Miro. */
  outcome?: MiroOutcome
  opener?: HTMLElement | null
  onClose: () => void
}) {
  const t = useT()
  const m = t.miroImport
  const navigate = useNavigate()
  const [status, setStatus] = useState<MiroStatus | null>(null)
  const [link, setLink] = useState(
    () => sessionStorage.getItem(MIRO_LINK_KEY) ?? '',
  )
  const [token, setToken] = useState('')
  const [useToken, setUseToken] = useState(outcome === 'failed')
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const { job } = importer

  useEffect(() => {
    sessionStorage.removeItem(MIRO_LINK_KEY)
    const controller = new AbortController()
    fetchMiroStatus(controller.signal)
      .then(setStatus)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [])

  function messageOf(code: string | null | undefined, failure?: unknown) {
    if (code && Object.hasOwn(m.errors, code)) {
      return m.errors[code]
    }
    return failure === undefined
      ? m.errors.miro_import_failed
      : describeError(failure)
  }

  const connected = status?.connected === true
  const tokenField = useToken || status?.oauth === false
  const canStart =
    link.trim() !== '' &&
    status !== null &&
    (tokenField ? token.trim() !== '' : connected)

  function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    setPending(true)
    importer
      .start(link.trim(), tokenField ? token.trim() : undefined)
      .then(() => setToken(''))
      .catch((failure: unknown) =>
        setError(
          messageOf(failure instanceof ApiError ? failure.code : null, failure),
        ),
      )
      .finally(() => setPending(false))
  }

  function connect() {
    sessionStorage.setItem(MIRO_LINK_KEY, link.trim())
    window.location.assign(MIRO_CONNECT)
  }

  const finished = job && job.state !== 'RUNNING' ? job : null
  const failed = finished?.state === 'FAILED' ? finished : null
  const showForm = !job || failed

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent onCloseAutoFocus={focusOnClose(opener)}>
        <DialogTitle>{m.title}</DialogTitle>
        <DialogDescription>{m.intro}</DialogDescription>

        {job?.state === 'RUNNING' && <Progress job={job} />}

        {finished?.state === 'DONE' && (
          <div className="grid gap-3" role="status">
            <p className="text-sm">
              {m.done(finished.name ?? '', finished.imported)}
            </p>
            {Object.keys(finished.skipped).length > 0 && (
              <div className="text-sm text-muted-foreground">
                <p>{m.skipped}</p>
                <ul className="list-disc pl-5">
                  {Object.entries(finished.skipped).map(([kind, count]) => (
                    <li key={kind}>
                      {(m.kinds[kind] ?? m.kinds.other) + ': ' + count}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                onClick={() => importer.reset()}
              >
                {m.again}
              </Button>
              <Button
                type="button"
                onClick={() => {
                  importer.reset()
                  navigate(`/b/${finished.board}`)
                }}
              >
                {m.open}
              </Button>
            </div>
          </div>
        )}

        {showForm && (
          <form onSubmit={submit} className="grid gap-4">
            {failed && (
              <Alert variant="destructive">{messageOf(failed.error)}</Alert>
            )}
            {error && <Alert variant="destructive">{error}</Alert>}
            {outcome === 'connected' && connected && !failed && (
              <Alert>{m.connected}</Alert>
            )}
            {outcome === 'failed' && !failed && (
              <Alert variant="destructive">{m.connectFailed}</Alert>
            )}
            {outcome === 'unavailable' && (
              <Alert variant="destructive">{m.connectUnavailable}</Alert>
            )}
            <Field
              label={m.link}
              placeholder={m.linkPlaceholder}
              value={link}
              onChange={(event) => setLink(event.target.value)}
              required
              autoFocus
              autoComplete="off"
              inputMode="url"
            />
            {status?.oauth && !useToken && (
              <div className="grid gap-2">
                <p className="text-sm font-medium">{m.access}</p>
                {connected ? (
                  <p className="text-sm text-muted-foreground">{m.connected}</p>
                ) : (
                  <div className="grid gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      className="justify-self-start"
                      onClick={connect}
                    >
                      {m.connect}
                    </Button>
                    <p className="text-xs text-muted-foreground">
                      {m.connectHint}
                    </p>
                  </div>
                )}
                <Button
                  type="button"
                  variant="link"
                  className="justify-self-start px-0"
                  onClick={() => setUseToken(true)}
                >
                  {m.orToken}
                </Button>
              </div>
            )}
            {status && tokenField && (
              <Field
                label={m.token}
                type="password"
                value={token}
                onChange={(event) => setToken(event.target.value)}
                autoComplete="off"
                spellCheck={false}
                hint={m.tokenHint}
              />
            )}
            <div className="flex items-center justify-end gap-2">
              <DialogClose asChild>
                <Button type="button" variant="ghost">
                  {t.common.cancel}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={pending || !canStart}>
                {m.start}
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Progress({ job }: { job: MiroImport }) {
  const m = useT().miroImport
  const text =
    job.phase === 'READING'
      ? m.reading(job.done, job.total)
      : job.phase === 'PICTURES'
        ? m.pictures(job.done, job.total)
        : m.saving
  return (
    <div className="grid gap-2">
      <p role="status" className="text-sm">
        {text}
      </p>
      <progress
        className="h-2 w-full"
        aria-label={text}
        max={job.phase === 'SAVING' || job.total === 0 ? undefined : job.total}
        value={job.phase === 'SAVING' || job.total === 0 ? undefined : job.done}
      />
      <p className="text-xs text-muted-foreground">{m.background}</p>
    </div>
  )
}
