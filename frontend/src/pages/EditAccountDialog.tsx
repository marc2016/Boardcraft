import { useEffect, useState, type FormEvent } from 'react'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Switch } from '@/components/ui/switch'
import {
  disconnectAccountOidc,
  editAccount,
  fetchAccountPasskeys,
  removeAccountPasskey,
  type AccountRow,
  type Passkey,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

/**
 * Lets an administrator fix another account: its name and email address, the
 * confirmation of the address, its passkeys and its single sign-on (#179).
 */
export function EditAccountDialog({
  account,
  onChanged,
  onClose,
}: {
  account: AccountRow
  /** Something was saved: the list behind shows the account anew. */
  onChanged: () => Promise<void>
  onClose: () => void
}) {
  const [shown, setShown] = useState(account)
  const t = useT()
  const [name, setName] = useState(account.name)
  const [email, setEmail] = useState(account.email)
  const [confirmed, setConfirmed] = useState(account.emailConfirmed)
  const [passkeys, setPasskeys] = useState<Passkey[] | null>(null)
  const details = useAction()
  const ways = useAction()
  const { setError } = ways

  useEffect(() => {
    const controller = new AbortController()
    fetchAccountPasskeys(account.id, controller.signal)
      .then(setPasskeys)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [account.id, setError])

  const newAddress = email.trim() !== shown.email
  // A new address starts unconfirmed unless the administrator says otherwise.
  const confirming = confirmed && (newAddress || !shown.emailConfirmed)
  const unchanged = name.trim() === shown.name && !newAddress && !confirming

  function save(event: FormEvent) {
    event.preventDefault()
    void details.run(async () => {
      const saved = await editAccount(account.id, {
        ...(name.trim() !== shown.name ? { name: name.trim() } : {}),
        ...(newAddress ? { email: email.trim() } : {}),
        ...(confirming ? { emailConfirmed: true } : {}),
      })
      setShown(saved)
      setName(saved.name)
      setEmail(saved.email)
      setConfirmed(saved.emailConfirmed)
      await onChanged()
    })
  }

  function removePasskey(passkey: Passkey) {
    void ways.run(async () => {
      setShown(await removeAccountPasskey(account.id, passkey.id))
      setPasskeys(await fetchAccountPasskeys(account.id))
      await onChanged()
    })
  }

  function disconnect() {
    void ways.run(async () => {
      setShown(await disconnectAccountOidc(account.id))
      await onChanged()
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[calc(100svh-2rem)] max-w-lg gap-6 overflow-y-auto">
        <div className="grid gap-2">
          <DialogTitle>{t.admin.edit.title(shown.name)}</DialogTitle>
          <DialogDescription>
            {t.admin.edit.description}
          </DialogDescription>
        </div>
        <form onSubmit={save} className="grid gap-4">
          {details.error && (
            <Alert variant="destructive">{details.error}</Alert>
          )}
          <Field
            label={t.auth.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            autoComplete="off"
          />
          <Field
            label={t.auth.email}
            type="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setConfirmed(
                event.target.value.trim() === shown.email &&
                  shown.emailConfirmed,
              )
            }}
            required
            autoComplete="off"
          />
          <div className="flex items-start justify-between gap-6">
            <div className="grid gap-1">
              <label
                htmlFor="account-email-confirmed"
                className="text-sm font-medium"
              >
                {t.admin.edit.confirmed}
              </label>
              <p
                id="account-email-confirmed-description"
                className="text-sm text-muted-foreground"
              >
                {t.admin.edit.confirmedHint}
              </p>
            </div>
            <Switch
              id="account-email-confirmed"
              checked={confirmed}
              // A confirmation is not taken away here.
              disabled={
                details.pending || (shown.emailConfirmed && !newAddress)
              }
              onCheckedChange={setConfirmed}
              aria-describedby="account-email-confirmed-description"
            />
          </div>
          <div className="flex justify-end">
            <Button type="submit" disabled={details.pending || unchanged}>
              {t.common.save}
            </Button>
          </div>
        </form>
        <section className="grid gap-3" aria-labelledby="account-ways">
          <h3 id="account-ways" className="text-sm font-semibold">
            {t.admin.edit.ways}
          </h3>
          {ways.error && <Alert variant="destructive">{ways.error}</Alert>}
          <p className="text-sm text-muted-foreground">
            {shown.hasPassword
              ? t.admin.edit.hasPassword
              : t.admin.edit.hasNoPassword}{' '}
            {t.admin.edit.lastWay}
          </p>
          {passkeys === null ? (
            <p role="status" className="text-sm text-muted-foreground">
              {t.admin.edit.loadingPasskeys}
            </p>
          ) : passkeys.length === 0 ? (
            <p className="text-sm">{t.admin.edit.noPasskeys}</p>
          ) : (
            <ul aria-label={t.settings.passkeys.title} className="grid gap-1">
              {passkeys.map((passkey) => (
                <li
                  key={passkey.id}
                  className="flex items-center justify-between gap-3 py-1"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium">
                      {passkey.name}
                    </span>
                    <span className="block text-xs text-muted-foreground">
                      {t.settings.passkeys.added(formatDate(passkey.createdAt))}
                    </span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={ways.pending}
                    aria-label={t.admin.edit.removePasskey(passkey.name)}
                    onClick={() => removePasskey(passkey)}
                  >
                    {t.common.remove}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {shown.oidcConnected && (
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">{t.admin.edit.oidc}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={ways.pending}
                onClick={disconnect}
              >
                {t.settings.oidc.disconnect}
              </Button>
            </div>
          )}
        </section>
      </DialogContent>
    </Dialog>
  )
}
