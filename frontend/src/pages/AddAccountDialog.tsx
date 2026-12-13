import { useState, type FormEvent } from 'react'
import { mdiCheck, mdiContentCopy } from '@mdi/js'

import { Field } from '@/components/Field'
import { Icon } from '@/components/Icon'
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
import { Select } from '@/components/ui/select'
import { LANGUAGES } from '@/i18n'
import { useLanguage } from '@/i18n/LanguageContext'
import { createAccount, type CreatedAccount } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/useAction'

/**
 * Creates an account for somebody, also while registration is closed. Its owner
 * chooses a password through a link: emailed when this instance sends email,
 * otherwise shown here once to be handed over.
 */
export function AddAccountDialog({
  onCreated,
  onClose,
}: {
  onCreated: () => Promise<void>
  onClose: () => void
}) {
  const { language: shown, t } = useLanguage()
  const { pending, error, setError, run } = useAction()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [language, setLanguage] = useState<string>(shown)
  const [created, setCreated] = useState<CreatedAccount | null>(null)
  const [copied, setCopied] = useState(false)
  const words = t.admin.create

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      setCreated(await createAccount(email, name, language))
      await onCreated()
    })
  }

  function copy(url: string) {
    navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => setError(t.common.copyFailed),
    )
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>{words.title}</DialogTitle>
        {error && <Alert variant="destructive">{error}</Alert>}
        {created === null && (
          <>
            <DialogDescription>{words.explained}</DialogDescription>
            <form onSubmit={submit} className="grid gap-4" noValidate>
              <Field
                label={t.auth.name}
                name="name"
                required
                autoFocus
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
              <Field
                label={t.auth.email}
                type="email"
                name="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
              <div className="grid gap-1.5">
                <Label htmlFor="new-account-language">{words.language}</Label>
                <Select
                  id="new-account-language"
                  value={language}
                  onChange={(event) => setLanguage(event.target.value)}
                >
                  {LANGUAGES.map((option) => (
                    <option key={option.code} value={option.code}>
                      {option.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="flex justify-end gap-2">
                <DialogClose asChild>
                  <Button type="button" variant="ghost">
                    {t.common.cancel}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={pending}>
                  {words.submit}
                </Button>
              </div>
            </form>
          </>
        )}
        {created !== null && created.emailed && (
          <>
            <Alert variant="success">
              {words.emailed(created.account.name, created.account.email)}
            </Alert>
            <div className="flex justify-end">
              <DialogClose asChild>
                <Button>{t.common.close}</Button>
              </DialogClose>
            </div>
          </>
        )}
        {created !== null && created.link !== null && (
          <>
            <DialogDescription>
              {words.passOn(
                created.account.name,
                formatDateTime(created.link.expiresAt),
              )}
            </DialogDescription>
            <div className="flex gap-2">
              <Input
                readOnly
                aria-label={words.link}
                value={created.link.url}
                onFocus={(event) => event.target.select()}
                className="font-mono text-xs"
              />
              <Button variant="outline" onClick={() => copy(created.link!.url)}>
                <Icon path={copied ? mdiCheck : mdiContentCopy} />
                {copied ? t.common.copied : t.common.copy}
              </Button>
            </div>
            <div className="flex justify-end">
              <DialogClose asChild>
                <Button>{t.common.close}</Button>
              </DialogClose>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
