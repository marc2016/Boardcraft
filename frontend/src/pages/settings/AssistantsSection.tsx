import { useEffect, useState, type FormEvent } from 'react'
import { mdiKeyPlus, mdiRobotOutline, mdiShieldKeyOutline } from '@mdi/js'

import { CopyField } from '@/components/CopyField'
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
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Select } from '@/components/ui/select'
import {
  createAccessToken,
  disconnectApp,
  fetchAssistants,
  revokeAccessToken,
  type AccessToken,
  type Assistants,
  type ConnectedApp,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate, formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/useAction'

import { SettingsSection } from './SettingsSection'

/** What a scope lets an assistant do, in words. */
function accessName(scopes: string[] | string): string {
  const list = typeof scopes === 'string' ? scopes.split(' ') : scopes
  return list.includes('boards:write') ? 'Read and edit' : 'Read only'
}

type Ending =
  { kind: 'token'; token: AccessToken } | { kind: 'app'; app: ConnectedApp }

/**
 * AI assistants that work on boards for this person: the MCP server's address,
 * apps connected through OAuth, and personal access tokens for the others.
 */
export function AssistantsSection() {
  const [assistants, setAssistants] = useState<Assistants | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [ending, setEnding] = useState<Ending | null>(null)
  const [created, setCreated] = useState<string | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchAssistants(controller.signal)
      .then(setAssistants)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setLoadError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [])

  return (
    <SettingsSection
      title="Assistants"
      description="Let AI assistants such as Claude read and edit your boards, with your rights."
    >
      <div className="grid gap-5">
        {loadError && <Alert variant="destructive">{loadError}</Alert>}
        {assistants && !assistants.enabled && (
          <Alert>The administrator has switched assistants off.</Alert>
        )}
        {assistants && assistants.enabled && (
          <>
            <div className="grid gap-2">
              <CopyField
                label="Address of the MCP server"
                value={assistants.address}
              />
              <p className="text-sm text-muted-foreground">
                Add this address as a custom connector in Claude, or as a remote
                MCP server in another assistant. You sign in here and choose
                what it may do. For assistants that cannot sign in, create a
                token below and send it as{' '}
                <code className="text-xs">Authorization: Bearer …</code>.
              </p>
              <p className="text-sm text-muted-foreground">
                Text on a board can try to steer an assistant. Connect only
                assistants you trust, and prefer “Read only” where that is
                enough.
              </p>
            </div>
            <div className="grid gap-2">
              <p className="text-sm font-medium">Connected apps</p>
              {assistants.apps.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No app is connected.
                </p>
              ) : (
                <ul aria-label="Connected apps" className="grid gap-2">
                  {assistants.apps.map((app) => (
                    <li
                      key={app.id}
                      className="flex items-center gap-3 rounded-md border px-3 py-2.5"
                    >
                      <Icon
                        path={mdiRobotOutline}
                        className="size-5 text-muted-foreground"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {app.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {accessName(app.scopes)} · connected{' '}
                          {formatDate(app.createdAt)} · last used{' '}
                          {formatDateTime(app.lastUsedAt)}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Disconnect ${app.name}`}
                        onClick={() => setEnding({ kind: 'app', app })}
                      >
                        Disconnect
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid gap-2">
              <p className="text-sm font-medium">Access tokens</p>
              {assistants.tokens.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  You have no access tokens.
                </p>
              ) : (
                <ul aria-label="Access tokens" className="grid gap-2">
                  {assistants.tokens.map((token) => (
                    <li
                      key={token.id}
                      className="flex items-center gap-3 rounded-md border px-3 py-2.5"
                    >
                      <Icon
                        path={mdiShieldKeyOutline}
                        className="size-5 text-muted-foreground"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {token.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {accessName(token.scope)} ·{' '}
                          {token.expiresAt
                            ? `${new Date(token.expiresAt) < new Date() ? 'expired' : 'expires'} ${formatDate(token.expiresAt)}`
                            : 'does not expire'}
                          {token.lastUsedAt
                            ? ` · last used ${formatDateTime(token.lastUsedAt)}`
                            : ' · never used'}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Revoke ${token.name}`}
                        onClick={() => setEnding({ kind: 'token', token })}
                      >
                        Revoke
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <NewTokenForm
                onCreated={(token, tokens) => {
                  setAssistants((current) =>
                    current ? { ...current, tokens } : current,
                  )
                  setCreated(token)
                }}
              />
            </div>
          </>
        )}
      </div>
      <CreatedDialog token={created} onClose={() => setCreated(null)} />
      <EndDialog
        ending={ending}
        onClose={() => setEnding(null)}
        onEnded={(ended) =>
          setAssistants((current) =>
            current
              ? ended.kind === 'token'
                ? {
                    ...current,
                    tokens: current.tokens.filter(
                      (token) => token.id !== ended.token.id,
                    ),
                  }
                : {
                    ...current,
                    apps: current.apps.filter((app) => app.id !== ended.app.id),
                  }
              : current,
          )
        }
      />
    </SettingsSection>
  )
}

const EXPIRIES = [
  { value: '30', name: '30 days' },
  { value: '90', name: '90 days' },
  { value: '365', name: 'One year' },
  { value: 'never', name: 'Never' },
]

function NewTokenForm({
  onCreated,
}: {
  onCreated: (token: string, tokens: AccessToken[]) => void
}) {
  const { pending, error, run } = useAction()
  const [name, setName] = useState('')
  const [access, setAccess] = useState<'read' | 'write'>('read')
  const [expiry, setExpiry] = useState('90')

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const answer = await createAccessToken({
        name: name.trim(),
        access,
        days: expiry === 'never' ? null : Number(expiry),
      })
      setName('')
      onCreated(answer.token, answer.tokens)
    })
  }

  return (
    <form
      onSubmit={submit}
      className="mt-2 grid gap-3"
      noValidate
      aria-label="New access token"
    >
      {error && <Alert variant="destructive">{error}</Alert>}
      <Field
        label="Name of the new token"
        name="token-name"
        autoComplete="off"
        maxLength={60}
        hint="Where you use it, for example “Claude Code on my laptop”."
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="grid gap-2">
        <span id="token-access-label" className="text-sm font-medium">
          What it may do
        </span>
        <RadioGroup
          aria-labelledby="token-access-label"
          value={access}
          onValueChange={(value) => setAccess(value as 'read' | 'write')}
          className="flex flex-wrap gap-2"
        >
          {(
            [
              ['read', 'Read only'],
              ['write', 'Read and edit'],
            ] as const
          ).map(([value, label]) => (
            <RadioGroupItem
              key={value}
              value={value}
              className="h-9 border border-border px-3 text-sm data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
            >
              {label}
            </RadioGroupItem>
          ))}
        </RadioGroup>
      </div>
      <div className="grid gap-1.5">
        <label htmlFor="token-expiry" className="text-sm font-medium">
          Expires after
        </label>
        <Select
          id="token-expiry"
          value={expiry}
          onChange={(event) => setExpiry(event.target.value)}
          className="max-w-48"
        >
          {EXPIRIES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.name}
            </option>
          ))}
        </Select>
      </div>
      <Button
        type="submit"
        variant="outline"
        className="justify-self-start"
        disabled={pending || name.trim() === ''}
      >
        <Icon path={mdiKeyPlus} />
        Create token
      </Button>
    </form>
  )
}

function CreatedDialog({
  token,
  onClose,
}: {
  token: string | null
  onClose: () => void
}) {
  return (
    <Dialog
      open={token !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose()
        }
      }}
    >
      {token && (
        <DialogContent>
          <DialogTitle>Copy your new token</DialogTitle>
          <DialogDescription>
            This is the only time it is shown. Keep it like a password: whoever
            has it can work on your boards.
          </DialogDescription>
          <CopyField label="New access token" value={token} />
          <div className="flex justify-end">
            <DialogClose asChild>
              <Button>Done</Button>
            </DialogClose>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}

function EndDialog({
  ending,
  onClose,
  onEnded,
}: {
  ending: Ending | null
  onClose: () => void
  onEnded: (ended: Ending) => void
}) {
  const { pending, error, setError, run } = useAction()

  function end(target: Ending) {
    void run(async () => {
      if (target.kind === 'token') {
        await revokeAccessToken(target.token.id)
      } else {
        await disconnectApp(target.app.id)
      }
      onEnded(target)
      onClose()
    })
  }

  const name =
    ending?.kind === 'token' ? ending.token.name : (ending?.app.name ?? '')

  return (
    <Dialog
      open={ending !== null}
      onOpenChange={(open) => {
        if (!open) {
          setError(null)
          onClose()
        }
      }}
    >
      {ending && (
        <DialogContent>
          <DialogTitle>
            {ending.kind === 'token'
              ? 'Revoke this token?'
              : `Disconnect ${name}?`}
          </DialogTitle>
          <DialogDescription>
            “{name}” can no longer reach your boards, starting now.
          </DialogDescription>
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">Cancel</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => end(ending)}
            >
              {ending.kind === 'token' ? 'Revoke token' : 'Disconnect'}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
