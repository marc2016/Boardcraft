import { mdiFingerprint } from '@mdi/js'
import { useState, type FormEvent } from 'react'
import { useLocation } from 'react-router'

import { useAuth } from '@/auth/AuthContext'
import { Field } from '@/components/Field'
import { Icon } from '@/components/Icon'
import { TextLink } from '@/components/TextLink'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  fetchPasskeyRegistrationOptions,
  register,
  registerWithPasskey,
  type Account,
} from '@/lib/api'
import { defaultPasskeyName } from '@/lib/passkeyName'
import {
  createPasskey,
  passkeyCancelled,
  passkeysSupported,
} from '@/lib/passkeys'
import { useAction } from '@/lib/useAction'
import { useLanguage, useT } from '@/i18n/LanguageContext'

export default function RegisterPage() {
  const auth = useAuth()
  const t = useT()
  const language = useLanguage().language
  const location = useLocation()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState('')
  const [name, setName] = useState('')
  const [password, setPassword] = useState('')
  /** Whether the account gets a password; with passkey support the passkey comes first. */
  const [withPassword, setWithPassword] = useState(() => !passkeysSupported())
  /** Set when the person closed the browser's passkey dialog. */
  const [cancelled, setCancelled] = useState(false)
  /** The address a confirmation link was sent to, once that has happened. */
  const [sentTo, setSentTo] = useState<string | null>(null)

  function registered(
    {
      account,
      confirmationRequired,
    }: { account: Account | null; confirmationRequired: boolean },
    offerPasskey: boolean,
  ) {
    if (confirmationRequired || !account) {
      setSentTo(email)
    } else {
      auth.signedIn(account, { offerPasskey })
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    setCancelled(false)
    if (withPassword) {
      void run(async () => {
        registered(
          await register({ email, name, password, language }),
          passkeysSupported(),
        )
      })
      return
    }
    void run(async () => {
      const options = await fetchPasskeyRegistrationOptions({
        email,
        name,
        language,
      })
      let credential: unknown
      try {
        credential = await createPasskey(options)
      } catch (failure) {
        if (passkeyCancelled(failure)) {
          setCancelled(true)
          return
        }
        throw failure
      }
      registered(
        await registerWithPasskey(defaultPasskeyName(t), credential),
        false,
      )
    })
  }

  function choosePassword(chosen: boolean) {
    setCancelled(false)
    setWithPassword(chosen)
  }

  if (sentTo !== null) {
    return (
      <div className="grid gap-4">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.auth.confirmYourEmail}
        </h1>
        <Alert variant="success">
          {t.auth.linkSentTo[0]}
          <strong className="break-all">{sentTo}</strong>
          {t.auth.linkSentTo[1]}
        </Alert>
        <p className="text-sm text-muted-foreground">
          <TextLink to="/sign-in" state={location.state}>
            {t.auth.backToSignIn}
          </TextLink>
        </p>
      </div>
    )
  }

  if (!auth.registrationOpen) {
    return (
      <div className="grid gap-4">
        <h1 className="text-xl font-semibold tracking-tight">
          {t.auth.register}
        </h1>
        <Alert>{t.errors.codes.registration_closed}</Alert>
        <p className="text-sm text-muted-foreground">
          <TextLink to="/sign-in" state={location.state}>
            {t.auth.backToSignIn}
          </TextLink>
        </p>
      </div>
    )
  }

  return (
    <div className="grid gap-5">
      <h1 className="text-xl font-semibold tracking-tight">
        {t.auth.register}
      </h1>
      {error && <Alert variant="destructive">{error}</Alert>}
      {cancelled && <Alert>{t.auth.passkeyCancelled}</Alert>}
      <form onSubmit={submit} className="grid gap-4" noValidate>
        <Field
          label={t.auth.email}
          type="email"
          name="email"
          autoComplete="email"
          required
          autoFocus
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label={t.auth.name}
          name="name"
          autoComplete="name"
          required
          maxLength={80}
          hint={t.auth.nameHint}
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        {withPassword && (
          <Field
            label={t.auth.password}
            type="password"
            name="password"
            autoComplete="new-password"
            required
            autoFocus={passkeysSupported()}
            hint={t.auth.passwordHint}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        )}
        {withPassword ? (
          <Button type="submit" disabled={pending}>
            {t.auth.createAccount}
          </Button>
        ) : (
          <Button type="submit" disabled={pending}>
            <Icon path={mdiFingerprint} />
            {t.auth.createAccountWithPasskey}
          </Button>
        )}
        {passkeysSupported() && (
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => choosePassword(!withPassword)}
          >
            {withPassword
              ? t.auth.usePasskeyInstead
              : t.auth.usePasswordInstead}
          </Button>
        )}
      </form>
      {!withPassword && (
        <p className="text-sm text-muted-foreground">
          {t.auth.passkeyExplained}
        </p>
      )}
      <p className="text-sm text-muted-foreground">
        {t.auth.haveAccount}{' '}
        <TextLink to="/sign-in" state={location.state}>
          {t.auth.signIn}
        </TextLink>
      </p>
    </div>
  )
}
