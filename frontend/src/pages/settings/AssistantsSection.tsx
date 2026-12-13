import { useEffect, useState, type FormEvent } from 'react'
import { mdiKeyPlus, mdiRobotOutline, mdiShieldKeyOutline } from '@mdi/js'

import { CopyField } from '@/components/CopyField'
import { Field } from '@/components/Field'
import type { Messages } from '@/i18n'
import { useT } from '@/i18n/LanguageContext'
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
function accessName(t: Messages, scopes: string[] | string): string {
  const list = typeof scopes === 'string' ? scopes.split(' ') : scopes
  return list.includes('boards:write')
    ? t.settings.assistants.readWrite
    : t.settings.assistants.readOnly
}

type Ending =
  { kind: 'token'; token: AccessToken } | { kind: 'app'; app: ConnectedApp }

/**
 * AI assistants that work on boards for this person: the MCP server's address,
 * apps connected through OAuth, and personal access tokens for the others.
 */
export function AssistantsSection() {
  const t = useT()
  const a = t.settings.assistants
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
    <SettingsSection title={a.title} description={a.description}>
      <div className="grid gap-5">
        {loadError && <Alert variant="destructive">{loadError}</Alert>}
        {assistants && !assistants.enabled && <Alert>{a.off}</Alert>}
        {assistants && assistants.enabled && (
          <>
            <div className="grid gap-2">
              <CopyField label={a.address} value={assistants.address} />
              <p className="text-sm text-muted-foreground">
                {a.howTo}{' '}
                <code className="text-xs">Authorization: Bearer …</code>.
              </p>
              <p className="text-sm text-muted-foreground">{a.warning}</p>
            </div>
            <div className="grid gap-2">
              <p className="text-sm font-medium">{a.apps}</p>
              {assistants.apps.length === 0 ? (
                <p className="text-sm text-muted-foreground">{a.noApps}</p>
              ) : (
                <ul aria-label={a.apps} className="grid gap-2">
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
                          {a.appLine(
                            accessName(t, app.scopes),
                            formatDate(app.createdAt),
                            formatDateTime(app.lastUsedAt),
                          )}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={a.disconnectNamed(app.name)}
                        onClick={() => setEnding({ kind: 'app', app })}
                      >
                        {a.disconnect}
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className="grid gap-2">
              <p className="text-sm font-medium">{a.tokens}</p>
              {assistants.tokens.length === 0 ? (
                <p className="text-sm text-muted-foreground">{a.noTokens}</p>
              ) : (
                <ul aria-label={a.tokens} className="grid gap-2">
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
                          {[
                            accessName(t, token.scope),
                            token.expiresAt
                              ? new Date(token.expiresAt) < new Date()
                                ? a.expired(formatDate(token.expiresAt))
                                : a.expires(formatDate(token.expiresAt))
                              : a.neverExpires,
                            token.lastUsedAt
                              ? a.lastUsed(formatDateTime(token.lastUsedAt))
                              : a.neverUsed,
                          ].join(' · ')}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={a.revokeNamed(token.name)}
                        onClick={() => setEnding({ kind: 'token', token })}
                      >
                        {a.revoke}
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

function NewTokenForm({
  onCreated,
}: {
  onCreated: (token: string, tokens: AccessToken[]) => void
}) {
  const a = useT().settings.assistants
  const expiries = [
    { value: '30', name: a.days30 },
    { value: '90', name: a.days90 },
    { value: '365', name: a.year },
    { value: 'never', name: a.never },
  ]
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
      aria-label={a.newToken}
    >
      {error && <Alert variant="destructive">{error}</Alert>}
      <Field
        label={a.name}
        name="token-name"
        autoComplete="off"
        maxLength={60}
        hint={a.nameHint}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <div className="grid gap-2">
        <span id="token-access-label" className="text-sm font-medium">
          {a.access}
        </span>
        <RadioGroup
          aria-labelledby="token-access-label"
          value={access}
          onValueChange={(value) => setAccess(value as 'read' | 'write')}
          className="flex flex-wrap gap-2"
        >
          {(
            [
              ['read', a.readOnly],
              ['write', a.readWrite],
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
          {a.expiry}
        </label>
        <Select
          id="token-expiry"
          value={expiry}
          onChange={(event) => setExpiry(event.target.value)}
          className="max-w-48"
        >
          {expiries.map((option) => (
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
        {a.create}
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
  const a = useT().settings.assistants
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
          <DialogTitle>{a.createdTitle}</DialogTitle>
          <DialogDescription>{a.createdText}</DialogDescription>
          <CopyField label={a.newToken} value={token} />
          <div className="flex justify-end">
            <DialogClose asChild>
              <Button>{a.done}</Button>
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
  const t = useT()
  const a = t.settings.assistants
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
            {ending.kind === 'token' ? a.revokeTitle : a.disconnectTitle(name)}
          </DialogTitle>
          <DialogDescription>{a.endText(name)}</DialogDescription>
          {error && <Alert variant="destructive">{error}</Alert>}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="ghost">{t.common.cancel}</Button>
            </DialogClose>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() => end(ending)}
            >
              {ending.kind === 'token' ? a.revokeToken : a.disconnect}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  )
}
