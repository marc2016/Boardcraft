import { useEffect, useId, useState, type FormEvent } from 'react'

import { Input } from '@/components/ui/input'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useT } from '@/i18n/LanguageContext'
import type {
  AssistantKey,
  AssistantKeyCalls,
  AssistantModels,
  AssistantProvider,
} from '@/lib/api'
import { useAction } from '@/lib/useAction'

/** The providers in the order they are offered; a server of one's own is for administrators only. */
const PROVIDERS: AssistantProvider[] = [
  'anthropic',
  'gemini',
  'openai',
  'mistral',
  'openrouter',
  'custom',
]

/**
 * The API key of the assistant, for a board or for the server: which provider
 * and model it uses, and the form that stores another one. A key is proven at
 * its provider before it is stored, which also gives the models to choose from.
 * The key itself is never shown again, only its last four characters.
 */
export function AssistantKeySettings<T>({
  stored,
  calls,
  ownServer,
  onChanged,
}: {
  stored: AssistantKey | null
  /** The same object as long as the place is the same. */
  calls: AssistantKeyCalls<T>
  /** Whether the address of a server of one's own may be given. */
  ownServer: boolean
  onChanged: (settings: T) => void
}) {
  const t = useT()
  const k = t.assistant.key
  const { pending, error, run } = useAction()
  const [replacing, setReplacing] = useState(false)
  const [provider, setProvider] = useState<AssistantProvider>('anthropic')
  const [key, setKey] = useState('')
  const [address, setAddress] = useState('')
  /** The models the provider offers for the key that was typed, once it is proven. */
  const [proven, setProven] = useState<AssistantModels | null>(null)
  const [model, setModel] = useState('')
  /** The models for the stored key, to choose another one. */
  const [offered, setOffered] = useState<string[] | null>(null)
  const providerId = useId()
  const modelId = useId()
  const storedModelId = useId()

  /** Which key is stored: its models are asked again when it changes. */
  const storedKey =
    stored === null
      ? null
      : `${stored.provider} ${stored.address ?? ''} ${stored.lastFour}`
  useEffect(() => {
    if (storedKey === null) {
      return
    }
    const controller = new AbortController()
    calls
      .models(controller.signal)
      .then((models) => setOffered(models.models))
      // The provider does not answer now: the stored model stays, without a choice.
      .catch(() => undefined)
    return () => controller.abort()
  }, [calls, storedKey])

  const typed = () => ({
    provider,
    key,
    address: provider === 'custom' ? address : undefined,
  })

  function prove(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      const models = await calls.check(typed())
      setProven(models)
      setModel(models.suggested ?? models.models[0] ?? '')
    })
  }

  function store() {
    void run(async () => {
      onChanged(await calls.store({ ...typed(), model }))
      setReplacing(false)
      setProven(null)
      setKey('')
      setOffered(null)
    })
  }

  function edited() {
    setProven(null)
  }

  const form = (
    <form
      className="grid gap-3"
      onSubmit={prove}
      data-slot="assistant-key-form"
    >
      <div className="grid gap-1.5">
        <Label htmlFor={providerId}>{k.provider}</Label>
        <Select
          id={providerId}
          value={provider}
          onChange={(event) => {
            setProvider(event.target.value as AssistantProvider)
            edited()
          }}
        >
          {PROVIDERS.filter((name) => ownServer || name !== 'custom').map(
            (name) => (
              <option key={name} value={name}>
                {k.providers[name]}
              </option>
            ),
          )}
        </Select>
      </div>
      {provider === 'custom' && (
        <Field
          label={k.address}
          hint={k.addressHint}
          type="url"
          required
          value={address}
          placeholder="http://ollama:11434/v1"
          onChange={(event) => {
            setAddress(event.target.value)
            edited()
          }}
        />
      )}
      <Field
        label={k.key}
        hint={provider === 'custom' ? k.keyOptional : k.keyHint}
        type="password"
        autoComplete="off"
        required={provider !== 'custom'}
        value={key}
        onChange={(event) => {
          setKey(event.target.value)
          edited()
        }}
      />
      {proven !== null &&
        (proven.models.length > 0 ? (
          <div className="grid gap-1.5">
            <Label htmlFor={modelId}>{k.model}</Label>
            <Select
              id={modelId}
              value={model}
              onChange={(event) => setModel(event.target.value)}
            >
              {proven.models.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
        ) : (
          // A server that lists no models: the name is typed.
          <Field
            label={k.model}
            hint={k.noModels}
            value={model}
            onChange={(event) => setModel(event.target.value.trim())}
          />
        ))}
      <div className="flex flex-wrap gap-2">
        {proven === null ? (
          <Button type="submit" size="sm" disabled={pending}>
            {k.check}
          </Button>
        ) : (
          <Button
            type="button"
            size="sm"
            disabled={pending || model === ''}
            onClick={store}
          >
            {k.store}
          </Button>
        )}
        {stored !== null && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={pending}
            onClick={() => setReplacing(false)}
          >
            {t.common.cancel}
          </Button>
        )}
      </div>
    </form>
  )

  return (
    <div className="grid gap-3" data-slot="assistant-key">
      {error && <Alert variant="destructive">{error}</Alert>}
      {stored === null ? (
        form
      ) : (
        <>
          <p className="text-sm">
            {k.stored(
              stored.provider === 'custom'
                ? (stored.address ?? '')
                : k.providers[stored.provider],
              stored.lastFour,
            )}
          </p>
          <div className="grid gap-1.5">
            <Label htmlFor={storedModelId}>{k.model}</Label>
            <Select
              id={storedModelId}
              value={stored.model}
              disabled={pending || offered === null}
              onChange={(event) =>
                void run(async () =>
                  onChanged(await calls.setModel(event.target.value)),
                )
              }
            >
              {[...new Set([stored.model, ...(offered ?? [])])].map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
          </div>
          {replacing ? (
            form
          ) : (
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() => setReplacing(true)}
              >
                {k.replace}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={pending}
                onClick={() =>
                  void run(async () => onChanged(await calls.remove()))
                }
              >
                {k.remove}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

/** A limit of requests per day: a number that is stored with its own button. */
export function AssistantLimit({
  label,
  hint,
  value,
  disabled,
  onSave,
}: {
  label: string
  hint?: string
  value: number
  disabled?: boolean
  onSave: (value: number) => void
}) {
  const t = useT()
  const id = useId()
  const [typed, setTyped] = useState(String(value))
  const [shown, setShown] = useState(value)
  if (shown !== value) {
    setShown(value)
    setTyped(String(value))
  }
  const number = Number(typed)
  const valid =
    typed !== '' &&
    Number.isInteger(number) &&
    number >= 0 &&
    number <= ASSISTANT_LIMIT_MAX

  return (
    <form
      className="grid gap-1.5"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && number !== value) {
          onSave(number)
        }
      }}
    >
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={ASSISTANT_LIMIT_MAX}
          value={typed}
          disabled={disabled}
          aria-invalid={!valid}
          aria-describedby={hint ? `${id}-hint` : undefined}
          className="w-28"
          onChange={(event) => setTyped(event.currentTarget.value)}
        />
        <Button
          type="submit"
          size="sm"
          variant="outline"
          disabled={disabled || !valid || number === value}
        >
          {t.common.save}
        </Button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          {hint}
        </p>
      )}
    </form>
  )
}

/** The largest limit the server takes. */
const ASSISTANT_LIMIT_MAX = 100_000
