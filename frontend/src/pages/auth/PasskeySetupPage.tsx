import { mdiFingerprint } from '@mdi/js'
import { useNavigate } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { useRequestedAddress } from '@/auth/requestedAddress'
import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { addPasskey, fetchPasskeyCreationOptions } from '@/lib/api'
import { defaultPasskeyName } from '@/lib/passkeyName'
import { createPasskey, passkeyCancelled } from '@/lib/passkeys'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

/** The offer right after registering: a passkey makes the next sign-in quicker. */
export default function PasskeySetupPage() {
  const auth = useAuth()
  const t = useT()
  const navigate = useNavigate()
  const requested = useRequestedAddress()
  const { pending, error, run } = useAction()

  function goOn() {
    auth.passkeyOffered()
    void navigate(requested, { replace: true })
  }

  function setUp() {
    void run(async () => {
      try {
        const options = await fetchPasskeyCreationOptions()
        const credential = await createPasskey(options)
        await addPasskey(defaultPasskeyName(t), credential)
      } catch (failure) {
        if (passkeyCancelled(failure)) {
          return
        }
        throw failure
      }
      goOn()
    })
  }

  return (
    <div className="grid gap-4">
      <h1 className="text-xl font-semibold tracking-tight">
        {t.auth.signInFaster}
      </h1>
      <p className="text-sm text-muted-foreground">
        {t.auth.signInFasterExplained}
      </p>
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="grid gap-2">
        <Button onClick={setUp} disabled={pending}>
          <Icon path={mdiFingerprint} />
          {t.auth.setUpPasskey}
        </Button>
        <Button variant="ghost" onClick={goOn} disabled={pending}>
          {t.auth.notNow}
        </Button>
      </div>
    </div>
  )
}
