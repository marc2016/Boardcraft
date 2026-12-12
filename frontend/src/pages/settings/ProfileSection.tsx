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

import { PictureDialog } from './PictureDialog'
import { SettingsSection } from './SettingsSection'

export function ProfileSection() {
  return (
    <SettingsSection
      title="Profile"
      description="Your picture and name as others see them, and the address you sign in with."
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
            {account.picture ? 'Change picture' : 'Choose picture'}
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
              Remove picture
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
        Shown in place of your initials, for example on boards you are on.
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
      {saved && <Alert variant="success">Your name has been saved.</Alert>}
      <Field
        label="Name"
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
        Save name
      </Button>
    </form>
  )
}

function EmailForm() {
  const { updateAccount } = useAuth()
  const account = useAccount()
  const { pending, error, run } = useAction()
  const [email, setEmail] = useState(account.email)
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
        <Alert variant="success">Your email address has been changed.</Alert>
      )}
      {result?.kind === 'sent' && (
        <Alert variant="success">
          We sent a link to <strong className="break-all">{result.to}</strong>.
          Your address changes when you open it.
        </Alert>
      )}
      <Field
        label="Email address"
        type="email"
        name="email"
        autoComplete="email"
        required
        value={email}
        onChange={(event) => setEmail(event.target.value)}
      />
      {account.hasPassword && (
        <Field
          label="Current password"
          type="password"
          name="email-current-password"
          autoComplete="current-password"
          required
          hint="Needed to change the email address."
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
        Change email address
      </Button>
    </form>
  )
}
