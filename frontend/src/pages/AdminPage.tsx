import { useEffect, useState } from 'react'
import { mdiCheck, mdiContentCopy } from '@mdi/js'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import {
  createPasswordResetLink,
  fetchAccounts,
  fetchInstanceSettings,
  updateInstanceSettings,
  type AccountRow,
  type ResetLink,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/useAction'

import NotFoundPage from './NotFoundPage'
import { SettingsSection } from './settings/SettingsSection'

/** For administrators. Everybody else sees the same page as for an unknown address. */
export default function AdminPage() {
  const account = useAccount()

  if (!account.admin) {
    return <NotFoundPage />
  }
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-1 py-4 md:px-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Administration</h1>
      <RegistrationSection />
      <AccountsSection />
    </div>
  )
}

function RegistrationSection() {
  const { refresh, registrationOpen } = useAuth()
  const { pending, error, setError, run } = useAction()
  // What this browser learned when it started, until the server has answered.
  const [open, setOpen] = useState(registrationOpen)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setOpen(settings.registrationOpen))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(registrationOpen: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ registrationOpen })
      setOpen(settings.registrationOpen)
      // The sign-in page of this browser offers registration accordingly.
      await refresh().catch(() => undefined)
    })
  }

  return (
    <SettingsSection
      title="Registration"
      description="Who can create an account on this instance."
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="registration-open" className="text-sm font-medium">
              Open registration
            </label>
            <p
              id="registration-open-description"
              className="text-sm text-muted-foreground"
            >
              Anyone who reaches this instance can register. While it is off,
              new accounts only come from the first sign-in at a configured
              sign-in provider.
            </p>
          </div>
          <Switch
            id="registration-open"
            checked={open}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="registration-open-description"
          />
        </div>
      </div>
    </SettingsSection>
  )
}

function AccountsSection() {
  const { oidc } = useAuth()
  const [accounts, setAccounts] = useState<AccountRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [resetFor, setResetFor] = useState<AccountRow | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchAccounts(controller.signal)
      .then(setAccounts)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <SettingsSection
      title="Accounts"
      description="Everyone who has an account on this instance."
    >
      {error && <Alert variant="destructive">{error}</Alert>}
      {accounts !== null && (
        <div className="-mx-2 overflow-x-auto">
          <table className="w-full min-w-[44rem] border-separate border-spacing-0 text-left text-sm">
            <thead>
              <tr className="text-xs text-muted-foreground [&>th]:border-b [&>th]:px-2 [&>th]:py-2 [&>th]:font-medium">
                <th scope="col">Name</th>
                <th scope="col">Sign-in</th>
                <th scope="col">Email confirmed</th>
                <th scope="col">Created</th>
                <th scope="col">Last sign-in</th>
                <th scope="col">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((row) => (
                <tr
                  key={row.id}
                  className="[&>*]:border-b [&>*]:px-2 [&>*]:py-2.5 [&>*]:align-top last:[&>*]:border-b-0"
                >
                  <th scope="row" className="font-normal">
                    <span className="flex flex-wrap items-center gap-x-2">
                      <span className="font-medium">{row.name}</span>
                      {row.admin && <Badge>Administrator</Badge>}
                    </span>
                    <span className="block break-all text-muted-foreground">
                      {row.email}
                    </span>
                  </th>
                  <td>{signInWays(row, oidc?.name).join(', ') || 'None'}</td>
                  <td>{row.emailConfirmed ? 'Yes' : 'No'}</td>
                  <td className="whitespace-nowrap">
                    {formatDateTime(row.createdAt)}
                  </td>
                  <td className="whitespace-nowrap">
                    {row.lastSignInAt
                      ? formatDateTime(row.lastSignInAt)
                      : 'Never'}
                  </td>
                  <td className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      aria-label={`Password reset link for ${row.name}`}
                      onClick={() => setResetFor(row)}
                    >
                      Reset link
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <ResetLinkDialog account={resetFor} onClose={() => setResetFor(null)} />
    </SettingsSection>
  )
}

function Badge({ children }: { children: string }) {
  return (
    <span className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
      {children}
    </span>
  )
}

function signInWays(row: AccountRow, providerName?: string): string[] {
  const ways: string[] = []
  if (row.hasPassword) {
    ways.push('Password')
  }
  if (row.passkeys > 0) {
    ways.push(row.passkeys === 1 ? '1 passkey' : `${row.passkeys} passkeys`)
  }
  if (row.oidcConnected) {
    ways.push(providerName ?? 'Sign-in provider')
  }
  return ways
}

/**
 * Asks before generating, because a new link replaces an earlier one, and then
 * shows the link once: it is gone when the dialog closes.
 */
function ResetLinkDialog({
  account,
  onClose,
}: {
  account: AccountRow | null
  onClose: () => void
}) {
  const { pending, error, setError, run } = useAction()
  const [link, setLink] = useState<ResetLink | null>(null)
  const [copied, setCopied] = useState(false)

  function generate(target: AccountRow) {
    void run(async () => {
      setLink(await createPasswordResetLink(target.id))
    })
  }

  function copy(url: string) {
    navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => setError('Copying did not work. Select the link and copy it.'),
    )
  }

  return (
    <Dialog
      open={account !== null}
      onOpenChange={(open) => {
        if (!open) {
          setLink(null)
          setCopied(false)
          setError(null)
          onClose()
        }
      }}
    >
      {account && (
        <DialogContent>
          <DialogTitle>Password reset link for {account.name}</DialogTitle>
          {error && <Alert variant="destructive">{error}</Alert>}
          {link === null ? (
            <>
              <DialogDescription>
                Whoever opens the link can set a new password for this account.
                It works once and for 24 hours. The current password stays valid
                until then.
              </DialogDescription>
              <div className="flex justify-end">
                <Button disabled={pending} onClick={() => generate(account)}>
                  Generate link
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogDescription>
                Pass this link on to {account.name}. It is valid until{' '}
                {formatDateTime(link.expiresAt)} and is not shown again.
              </DialogDescription>
              <div className="flex gap-2">
                <Input
                  readOnly
                  aria-label="Password reset link"
                  value={link.url}
                  onFocus={(event) => event.target.select()}
                  className="font-mono text-xs"
                />
                <Button variant="outline" onClick={() => copy(link.url)}>
                  <Icon path={copied ? mdiCheck : mdiContentCopy} />
                  {copied ? 'Copied' : 'Copy'}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      )}
    </Dialog>
  )
}
