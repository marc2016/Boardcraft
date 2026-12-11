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

import { SettingsSection } from './SettingsSection'

export function PasskeysSection() {
  const [passkeys, setPasskeys] = useState<Passkey[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<Passkey | null>(null)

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
      title="Passkeys"
      description="Sign in with your fingerprint, your face or your device's PIN instead of the password."
    >
      <div className="grid gap-4">
        {loadError && <Alert variant="destructive">{loadError}</Alert>}
        {passkeys !== null && passkeys.length === 0 && (
          <p className="text-sm text-muted-foreground">
            You have no passkeys yet.
          </p>
        )}
        {passkeys !== null && passkeys.length > 0 && (
          <ul aria-label="Your passkeys" className="grid gap-2">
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
                    Added {formatDateTime(passkey.createdAt)}
                    {passkey.lastUsedAt &&
                      passkey.lastUsedAt !== passkey.createdAt &&
                      ` · last used ${formatDateTime(passkey.lastUsedAt)}`}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Remove ${passkey.name}`}
                  onClick={() => setRemoving(passkey)}
                >
                  Remove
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
          <Alert>This browser does not support passkeys.</Alert>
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
  const { pending, error, run } = useAction()
  const [name, setName] = useState(defaultPasskeyName)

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
        label="Name of the new passkey"
        name="passkey-name"
        autoComplete="off"
        maxLength={80}
        hint="Helps you tell your passkeys apart, for example the device."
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
        Add a passkey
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
          <DialogTitle>Remove this passkey?</DialogTitle>
          <DialogDescription>
            “{passkey.name}” can no longer be used to sign in. The passkey stays
            on your device until you delete it there.
          </DialogDescription>
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => remove(passkey)}
            >
              Remove passkey
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
