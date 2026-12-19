import { useEffect, useMemo, useState } from 'react'

import {
  AssistantKeySettings,
  AssistantLimit,
} from '@/boards/AssistantKeySettings'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { useT } from '@/i18n/LanguageContext'
import {
  changeServerAssistantSettings,
  fetchServerAssistantSettings,
  serverAssistantKey,
  type ServerAssistantSettings,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatNumber } from '@/lib/format'
import { useAction } from '@/lib/useAction'

import { AdminSpeechService } from './AdminSpeechService'
import { SettingsSection } from './settings/SettingsSection'

/**
 * The AI assistant on boards (#143), for the whole server: whether it is
 * offered, whether boards may store keys of their own, and the server's key
 * with its limit and what it was used for this month.
 */
export function AdminAssistantSection() {
  const t = useT()
  const s = t.assistant.admin
  const { pending, error, setError, run } = useAction()
  const [settings, setSettings] = useState<ServerAssistantSettings | null>(null)
  /** Whether switching keeping off waits for its yes. */
  const [askingOff, setAskingOff] = useState(false)
  const calls = useMemo(() => serverAssistantKey(), [])

  useEffect(() => {
    const controller = new AbortController()
    fetchServerAssistantSettings(controller.signal)
      .then(setSettings)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(values: Parameters<typeof changeServerAssistantSettings>[0]) {
    void run(async () =>
      setSettings(await changeServerAssistantSettings(values)),
    )
  }

  const switches = [
    { id: 'enabled', label: s.enabled, hint: s.enabledHint },
    { id: 'boardKeys', label: s.boardKeys, hint: s.boardKeysHint },
    { id: 'forAllBoards', label: s.forAllBoards, hint: s.forAllBoardsHint },
    { id: 'readsImages', label: s.readsImages, hint: s.readsImagesHint },
    {
      id: 'keepConversations',
      label: s.keepConversations,
      hint: s.keepConversationsHint,
    },
  ] as const

  return (
    <SettingsSection title={s.title} description={s.description}>
      <div className="grid gap-4" data-slot="admin-assistant">
        {error && <Alert variant="destructive">{error}</Alert>}
        {settings !== null && (
          <>
            {switches
              .filter(({ id }) => id === 'enabled' || settings.enabled)
              // Only a server of one's own needs to be told whether its model sees.
              .filter(
                ({ id }) =>
                  id !== 'readsImages' || settings.key?.provider === 'custom',
              )
              .map(({ id, label, hint }) => (
                <div
                  key={id}
                  className="flex items-start justify-between gap-6"
                >
                  <div className="grid gap-1">
                    <label
                      htmlFor={`assistant-${id}`}
                      className="text-sm font-medium"
                    >
                      {label}
                    </label>
                    <p
                      id={`assistant-${id}-description`}
                      className="text-sm text-muted-foreground"
                    >
                      {hint}
                    </p>
                  </div>
                  <Switch
                    id={`assistant-${id}`}
                    checked={settings[id]}
                    disabled={pending}
                    onCheckedChange={(on) => {
                      if (id === 'keepConversations' && !on) {
                        // Switching off deletes what is kept, so it asks first.
                        setAskingOff(true)
                      } else {
                        setAskingOff(false)
                        change({ [id]: on })
                      }
                    }}
                    aria-describedby={`assistant-${id}-description`}
                  />
                </div>
              ))}
            {askingOff && settings.enabled && (
              <div
                role="group"
                data-slot="admin-assistant-keep-off"
                className="grid gap-2 rounded-md border border-border p-3"
              >
                <p className="text-sm">{s.keepConversationsOff}</p>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive"
                    disabled={pending}
                    onClick={() => {
                      setAskingOff(false)
                      change({ keepConversations: false })
                    }}
                  >
                    {s.keepConversationsOffYes}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setAskingOff(false)}
                  >
                    {t.common.cancel}
                  </Button>
                </div>
              </div>
            )}
            {settings.enabled && (
              <>
                <h3 className="text-sm font-semibold">{s.serverKey}</h3>
                {settings.encryption ? (
                  <AssistantKeySettings
                    stored={settings.key}
                    calls={calls}
                    ownServer
                    onChanged={setSettings}
                  />
                ) : (
                  <Alert>{t.assistant.key.noEncryption}</Alert>
                )}
                {settings.encryption && settings.speech !== undefined && (
                  <AdminSpeechService
                    stored={settings.speech}
                    onChanged={setSettings}
                  />
                )}
                {settings.key !== null && (
                  <>
                    <AssistantLimit
                      label={s.dailyLimit}
                      hint={s.dailyLimitHint}
                      value={settings.dailyLimit}
                      disabled={pending}
                      onSave={(dailyLimit) => change({ dailyLimit })}
                    />
                    <p className="text-sm text-muted-foreground">
                      {s.month(
                        formatNumber(settings.month.requests),
                        formatNumber(settings.month.inputTokens),
                        formatNumber(settings.month.outputTokens),
                      )}
                    </p>
                  </>
                )}
              </>
            )}
          </>
        )}
      </div>
    </SettingsSection>
  )
}
