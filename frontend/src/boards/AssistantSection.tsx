import { useEffect, useMemo, useState } from 'react'

import { Alert } from '@/components/ui/alert'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/i18n/LanguageContext'
import {
  boardAssistantKey,
  changeBoardAssistantSettings,
  fetchBoardAssistantSettings,
  type BoardAssistantSettings,
} from '@/lib/api'
import { useAction } from '@/lib/useAction'

import { AssistantKeySettings, AssistantLimit } from './AssistantKeySettings'

/**
 * The AI assistant of a board (#143) in its settings: whether the board has
 * one, its own API key and how many requests a day are allowed. Owners change
 * it; editors read how it is set. Away where the server offers no assistant.
 */
export function AssistantSection({ boardId }: { boardId: string }) {
  const t = useT()
  const s = t.assistant.settings
  const [settings, setSettings] = useState<BoardAssistantSettings | null>(null)
  const { pending, error, run } = useAction()
  const calls = useMemo(() => boardAssistantKey(boardId), [boardId])

  useEffect(() => {
    const controller = new AbortController()
    // A server without the assistant, a viewer, or no connection now: the section stays away.
    fetchBoardAssistantSettings(boardId, controller.signal)
      .then(setSettings)
      .catch(() => undefined)
    return () => controller.abort()
  }, [boardId])

  if (settings === null) {
    return null
  }
  const owner = settings.canChange

  function change(values: Parameters<typeof changeBoardAssistantSettings>[1]) {
    void run(async () =>
      setSettings(await changeBoardAssistantSettings(boardId, values)),
    )
  }

  const source =
    settings.key !== null
      ? null
      : settings.serverKey
        ? s.usesServerKey
        : s.noKey

  return (
    <section className="grid gap-3" data-slot="assistant-settings">
      <h3 className="text-sm font-semibold">{s.title}</h3>
      <p className="text-sm text-muted-foreground">{s.explained}</p>
      {error && <Alert variant="destructive">{error}</Alert>}
      {owner ? (
        <div className="flex items-start justify-between gap-6">
          <label htmlFor="board-assistant-on" className="text-sm font-medium">
            {s.enabled}
          </label>
          <Switch
            id="board-assistant-on"
            checked={settings.enabled}
            disabled={pending}
            onCheckedChange={(enabled) => change({ enabled })}
          />
        </div>
      ) : (
        <p className="text-sm">{settings.enabled ? s.on : s.off}</p>
      )}
      {settings.enabled && (
        <>
          {source !== null && <p className="text-sm">{source}</p>}
          {!owner && settings.key !== null && (
            <p className="text-sm">{s.ownKey}</p>
          )}
          {owner && !settings.encryption && (
            <Alert>{t.assistant.key.noEncryption}</Alert>
          )}
          {owner && settings.encryption && !settings.boardKeys && (
            <p className="text-sm text-muted-foreground">{s.boardKeysOff}</p>
          )}
          {owner && settings.encryption && settings.boardKeys && (
            <AssistantKeySettings
              stored={settings.key}
              calls={calls}
              ownServer={false}
              onChanged={setSettings}
            />
          )}
          {owner && settings.key !== null && (
            <>
              <AssistantLimit
                label={s.personLimit}
                value={settings.personLimit}
                disabled={pending}
                onSave={(personLimit) => change({ personLimit })}
              />
              <AssistantLimit
                label={s.boardLimit}
                hint={s.limitHint}
                value={settings.boardLimit}
                disabled={pending}
                onSave={(boardLimit) => change({ boardLimit })}
              />
            </>
          )}
          <p className="text-sm text-muted-foreground">
            {s.usedToday(settings.usedToday)}
          </p>
        </>
      )}
    </section>
  )
}
