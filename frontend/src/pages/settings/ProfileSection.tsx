import { useRef, useState, type FormEvent } from 'react'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { AvatarPicture } from '@/components/AvatarPicture'
import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  changeEmail,
  removeProfilePicture,
  renameAccount,
  setProfilePicture,
} from '@/lib/api'
import { initials } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { useT } from '@/i18n/LanguageContext'

import { PictureDialog } from './PictureDialog'
import { SettingsSection } from './SettingsSection'

export function ProfileSection() {
  const t = useT()
  return (
    <SettingsSection
      title={t.settings.profile.title}
      description={t.settings.profile.description}
    >
      <div className="grid gap-6">
        <PictureForm />
        <NameForm />
        <EmailForm />
      </div>
    </SettingsSection>
  )
}

function PictureForm() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const input = useRef<HTMLInputElement>(null)
  const t = useT()
  const [file, setFile] = useState<File | null>(null)
  // The button that chose the file gets the focus back when the dialog closes.
  const [opener, setOpener] = useState<HTMLElement | null>(null)

  return (
    <div className="grid gap-3">
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="flex flex-wrap items-center gap-4">
        <span
          aria-hidden="true"
          data-slot="profile-avatar"
          className="relative flex size-16 shrink-0 items-center justify-center rounded-full bg-primary text-lg font-semibold text-primary-foreground"
        >
          {initials(account.name)}
          <AvatarPicture src={account.picture} />
        </span>
        <div className="flex flex-wrap gap-2">
          <Button
            data-slot="picture-chooser"
            type="button"
            variant="outline"
            onClick={(event) => {
              setOpener(event.currentTarget)
              input.current?.click()
            }}
          >
            {account.picture
              ? t.settings.profile.changePicture
              : t.settings.profile.choosePicture}
          </Button>
          {account.picture && (
            <Button
              type="button"
              variant="ghost"
              disabled={pending}
              onClick={() =>
                void run(async () =>
                  updateAccount(await removeProfilePicture()),
                )
              }
            >
              {t.settings.profile.removePicture}
            </Button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp"
          hidden
          data-slot="picture-input"
          onChange={(event) => {
            const chosen = event.currentTarget.files?.[0] ?? null
            event.currentTarget.value = ''
            setFile(chosen)
          }}
        />
      </div>
      <p className="text-sm text-muted-foreground">
        {t.settings.profile.pictureHint}
      </p>
      {file && (
        <PictureDialog
          file={file}
          opener={opener}
          onClose={() => setFile(null)}
          onSave={async (picture) =>
            updateAccount(await setProfilePicture(picture))
          }
        />
      )}
    </div>
  )
}

function NameForm() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [name, setName] = useState(account.name)
  const t = useT()
  const [saved, setSaved] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    setSaved(false)
    void run(async () => {
      const changed = await renameAccount(name)
      updateAccount(changed)
      setName(changed.name)
      setSaved(true)
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {error && <Alert variant="destructive">{error}</Alert>}
      {saved && <Alert variant="success">{t.settings.profile.nameSaved}</Alert>}
      <Field
        label={t.auth.name}
        name="name"
        autoComplete="name"
        required
        maxLength={80}
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
      <Button
        type="submit"
        variant="outline"
        className="justify-self-start"
        disabled={pending || name.trim() === account.name}
      >
        {t.settings.profile.saveName}
      </Button>
    </form>
  )
}

function EmailForm() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState(account.email)
  const t = useT()
  const [currentPassword, setCurrentPassword] = useState('')
  const [result, setResult] = useState<
    { kind: 'saved' } | { kind: 'sent'; to: string } | null
  >(null)

  function submit(event: FormEvent) {
    event.preventDefault()
    setResult(null)
    void run(async () => {
      const answer = await changeEmail(email, currentPassword)
      updateAccount(answer.account)
      setCurrentPassword('')
      if (answer.confirmationRequired) {
        setResult({ kind: 'sent', to: email.trim() })
        setEmail(answer.account.email)
      } else {
        setResult({ kind: 'saved' })
        setEmail(answer.account.email)
      }
    })
  }

  return (
    <form onSubmit={submit} className="grid gap-3" noValidate>
      {error && <Alert variant="destructive">{error}</Alert>}
      {result?.kind === 'saved' && (
        <Alert variant="success">{t.settings.profile.emailChanged}</Alert>
      )}
      {result?.kind === 'sent' && (
        <Alert variant="success">
          {t.settings.profile.emailLinkSent[0]}
          <strong className="break-all">{result.to}</strong>
          {t.settings.profile.emailLinkSent[1]}
        </Alert>
      )}
      <Field
        label={t.auth.email}
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {account.hasPassword && (
        <Field
          label={t.settings.password.current}
          type="password"
          name="email-current-password"
          autoComplete="current-password"
          required
          hint={t.settings.profile.passwordNeeded}
          value={currentPassword}
          onChange={(event) => setCurrentPassword(event.target.value)}
        />
      )}
      <Button
        type="submit"
        variant="outline"
        className="justify-self-start"
        disabled={pending || email.trim() === account.email}
      >
        {t.settings.profile.changeEmail}
      </Button>
    </form>
  )
}
