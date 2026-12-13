import { useState } from 'react'
import { useSearchParams } from 'react-router'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { disconnectOidc, startConnectingOidc } from '@/lib/api'
import { messageForCode } from '@/lib/errors'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

import { SettingsSection } from './SettingsSection'

/** Connects the account to the OIDC provider of this instance, or disconnects it. */
export function OidcSection({ provider }: { provider: { name: string } }) {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const t = useT()
  const { pending, error, run } = useAction()
  const [searchParams, setSearchParams] = useSearchParams()
  // The way back from the provider carries the outcome in the address.
  const [outcome] = useState(() => searchParams.get('oidc'))
  const [disconnected, setDisconnected] = useState(false)

  function forgetOutcome() {
    if (searchParams.has('oidc')) {
      setSearchParams({}, { replace: true })
    }
  }

  function connect() {
    forgetOutcome()
    void run(async () => {
      const { location } = await startConnectingOidc()
      window.location.assign(location)
    })
  }

  function disconnect() {
    forgetOutcome()
    void run(async () => {
      updateAccount(await disconnectOidc())
      setDisconnected(true)
    })
  }

  return (
    <SettingsSection
      title={provider.name}
      description={t.settings.oidc.description(provider.name)}
    >
      <div className="grid gap-3">
        {error ? (
          <Alert variant="destructive">{error}</Alert>
        ) : disconnected ? (
          <Alert variant="success">
            {t.settings.oidc.disconnected(provider.name)}
          </Alert>
        ) : outcome === 'connected' ? (
          <Alert variant="success">
            {t.settings.oidc.connected(provider.name)}
          </Alert>
        ) : outcome ? (
          <Alert variant="destructive">{messageForCode(outcome)}</Alert>
        ) : null}
        <div className="flex items-center justify-between gap-6">
          <p className="text-sm">
            {account.oidcConnected
              ? t.settings.oidc.isConnected
              : t.settings.oidc.isNotConnected}
          </p>
          {account.oidcConnected ? (
            <Button variant="outline" disabled={pending} onClick={disconnect}>
              {t.settings.oidc.disconnect}
            </Button>
          ) : (
            <Button variant="outline" disabled={pending} onClick={connect}>
              {t.settings.oidc.connect}
            </Button>
          )}
        </div>
      </div>
    </SettingsSection>
  )
}
