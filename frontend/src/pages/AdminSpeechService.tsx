import { useId, useState, type FormEvent } from 'react'

import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Select } from '@/components/ui/select'
import { useT } from '@/i18n/LanguageContext'
import {
  removeServerSpeech,
  storeServerSpeech,
  type AssistantKey,
  type AssistantProvider,
  type ServerAssistantSettings,
} from '@/lib/api'
import { useAction } from '@/lib/useAction'

/** The providers that write down speech, with the model that is suggested for each. */
const SPEECH_MODELS = {
  openai: 'gpt-4o-mini-transcribe',
  mistral: 'voxtral-mini-latest',
  gemini: '',
  custom: 'whisper-1',
} as const satisfies Partial<Record<AssistantProvider, string>>

type SpeechProvider = keyof typeof SPEECH_MODELS

/**
 * The speech service of the server (#329): who writes down spoken requests on
 * boards whose own provider takes no speech. The server tries a service before
 * it stores it; its key is never shown again.
 */
export function AdminSpeechService({
  stored,
  onChanged,
}: {
  stored: AssistantKey | null
  onChanged: (settings: ServerAssistantSettings) => void
}) {
  const t = useT()
  const k = t.assistant.key
  const s = t.assistant.admin
  const { pending, error, run } = useAction()
  const [replacing, setReplacing] = useState(false)
  const [provider, setProvider] = useState<SpeechProvider>('openai')
  const [address, setAddress] = useState('')
  const [key, setKey] = useState('')
  const [model, setModel] = useState<string>(SPEECH_MODELS.openai)
  const providerId = useId()

  function store(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      onChanged(
        await storeServerSpeech({
          provider,
          key,
          address: provider === 'custom' ? address : undefined,
          model: model.trim(),
        }),
      )
      setReplacing(false)
      setKey('')
    })
  }

  return (
    <div className="grid gap-3" data-slot="admin-speech">
      <div className="grid gap-1">
        <h3 className="text-sm font-semibold">{s.speech}</h3>
        <p className="text-sm text-muted-foreground">{s.speechHint}</p>
      </div>
      {error && <Alert variant="destructive">{error}</Alert>}
      {stored !== null && !replacing ? (
        <>
          <p className="text-sm" data-slot="admin-speech-stored">
            {s.speechStored(
              stored.provider === 'custom'
                ? (stored.address ?? '')
                : k.providers[stored.provider],
              stored.model,
            )}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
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
                void run(async () => onChanged(await removeServerSpeech()))
              }
            >
              {s.speechRemove}
            </Button>
          </div>
        </>
      ) : (
        <form className="grid gap-3" onSubmit={store}>
          <div className="grid gap-1.5">
            <Label htmlFor={providerId}>{k.provider}</Label>
            <Select
              id={providerId}
              value={provider}
              onChange={(event) => {
                const chosen = event.target.value as SpeechProvider
                setProvider(chosen)
                setModel(SPEECH_MODELS[chosen])
              }}
            >
              {(Object.keys(SPEECH_MODELS) as SpeechProvider[]).map((name) => (
                <option key={name} value={name}>
                  {k.providers[name]}
                </option>
              ))}
            </Select>
          </div>
          {provider === 'custom' && (
            <Field
              label={k.address}
              type="url"
              required
              value={address}
              placeholder="http://whisper:8000/v1"
              onChange={(event) => setAddress(event.target.value)}
            />
          )}
          <Field
            label={k.key}
            hint={provider === 'custom' ? k.keyOptional : k.keyHint}
            type="password"
            autoComplete="off"
            required={provider !== 'custom'}
            value={key}
            onChange={(event) => setKey(event.target.value)}
          />
          <Field
            label={k.model}
            hint={s.speechModelHint}
            required
            value={model}
            onChange={(event) => setModel(event.target.value)}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={pending}>
              {s.speechStore}
            </Button>
            {stored !== null && (
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => setReplacing(false)}
              >
                {t.common.cancel}
              </Button>
            )}
          </div>
        </form>
      )}
    </div>
  )
}
