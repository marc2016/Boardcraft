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

/** The offer right after registering: a passkey makes the next sign-in quicker. */
export default function PasskeySetupPage() {
  const auth = useAuth()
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
        await addPasskey(defaultPasskeyName(), credential)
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
        Sign in faster next time
      </h1>
      <p className="text-sm text-muted-foreground">
        With a passkey you sign in with your fingerprint, your face or your
        device's PIN instead of the password. You can also do this later in the
        settings.
      </p>
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="grid gap-2">
        <Button onClick={setUp} disabled={pending}>
          <Icon path={mdiFingerprint} />
          Set up a passkey
        </Button>
        <Button variant="ghost" onClick={goOn} disabled={pending}>
          Not now
        </Button>
      </div>
    </div>
  )
}
