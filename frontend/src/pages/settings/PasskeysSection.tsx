import { useEffect, useState, type FormEvent } from 'react'
import { mdiFingerprint, mdiKeyVariant } from '@mdi/js'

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
import {
  addPasskey,
  fetchPasskeyCreationOptions,
  fetchPasskeys,
  removePasskey,
  type Passkey,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'
import { defaultPasskeyName } from '@/lib/passkeyName'
import {
  createPasskey,
  passkeyCancelled,
  passkeysSupported,
} from '@/lib/passkeys'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './SettingsSection'

export function PasskeysSection() {
  const [passkeys, setPasskeys] = useState<Passkey[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Passkey | null>(null)
  const t = useT()

  useEffect(() => {
    const controller = new AbortController()
    fetchPasskeys(controller.signal)
      .then(setPasskeys)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <SettingsSection
      title={t.settings.passkeys.title}
      description={t.settings.passkeys.description}
    >
      <div className="grid gap-4">
        {loadError && <Alert variant="destructive">{loadError}</Alert>}
        {passkeys !== null && passkeys.length === 0 && (
          <p className="text-sm text-muted-foreground">
            {t.settings.passkeys.none}
          </p>
        )}
        {passkeys !== null && passkeys.length > 0 && (
          <ul aria-label={t.settings.passkeys.list} className="grid gap-2">
            {passkeys.map((passkey) => (
              <li
                key={passkey.id}
                className="flex items-center gap-3 rounded-md border px-3 py-2.5"
              >
                <Icon
                  path={mdiKeyVariant}
                  className="size-5 text-muted-foreground"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{passkey.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {t.settings.passkeys.added(
                      formatDateTime(passkey.createdAt),
                    )}
                    {passkey.lastUsedAt &&
                      passkey.lastUsedAt !== passkey.createdAt &&
                      ` · ${t.settings.passkeys.lastUsed(formatDateTime(passkey.lastUsedAt))}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={t.settings.passkeys.removeNamed(passkey.name)}
                  onClick={() => setRemoving(passkey)}
                >
                  {t.common.remove}
                </Button>
              </li>
            ))}
          </ul>
        )}
        {passkeysSupported() ? (
          <AddPasskeyForm
            onAdded={(passkey) =>
              setPasskeys((current) => [...(current ?? []), passkey])
            }
          />
        ) : (
          <Alert>{t.settings.passkeys.unsupported}</Alert>
        )}
      </div>
      <RemovePasskeyDialog
        passkey={removing}
        onClose={() => setRemoving(null)}
        onRemoved={(removed) =>
          setPasskeys(
            (current) =>
              current?.filter((passkey) => passkey.id !== removed.id) ?? null,
          )
        }
      />
    </SettingsSection>
  )
}

function AddPasskeyForm({ onAdded }: { onAdded: (passkey: Passkey) => void }) {
  const t = useT()
  const { pending, error, run } = useAction()
  const [name, setName] = useState(() => defaultPasskeyName(t))

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      try {
        const options = await fetchPasskeyCreationOptions()
        const credential = await createPasskey(options)
        onAdded(await addPasskey(name, credential))
      } catch (failure) {
        if (!passkeyCancelled(failure)) {
          throw failure
        }
      }
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {error && <Alert variant="destructive">{error}</Alert>}
      <Field
        label={t.settings.passkeys.newName}
        name="passkey-name"
        autoComplete="off"
        maxLength={80}
        hint={t.settings.passkeys.newNameHint}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        type="submit"
        variant="outline"
        className="justify-self-start"
        disabled={pending}
      >
        <Icon path={mdiFingerprint} />
        {t.settings.passkeys.add}
      </Button>
    </form>
  )
}

function RemovePasskeyDialog({
  passkey,
  onClose,
  onRemoved,
}: {
  passkey: Passkey | null
  onClose: () => void
  onRemoved: (passkey: Passkey) => void
}) {
  const { pending, error, setError, run } = useAction()
  const t = useT()

  function remove(target: Passkey) {
    void run(async () => {
      await removePasskey(target.id)
      onRemoved(target)
      onClose()
    })
  }

  return (
    <Dialog
      open={passkey !== null}
      onOpenChange={(open) => {
        if (!open) {
          setError(null)
          onClose()
        }
      }}
    >
      {passkey && (
        <DialogContent>
          <DialogTitle>{t.settings.passkeys.removeTitle}</DialogTitle>
          <DialogDescription>
            {t.settings.passkeys.removeExplained(passkey.name)}
          </DialogDescription>
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">{t.common.cancel}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => remove(passkey)}
            >
              {t.settings.passkeys.removeConfirm}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
