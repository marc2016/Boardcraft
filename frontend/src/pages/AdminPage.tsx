import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type RefObject,
} from 'react'
import { useParams } from 'react-router'
import {
  mdiAccountPlusOutline,
  mdiCheck,
  mdiContentCopy,
  mdiDotsHorizontal,
} from '@mdi/js'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  createPasswordResetLink,
  deleteAccount,
  fetchAccounts,
  fetchInstanceSettings,
  setAccountAdmin,
  setAccountDisabled,
  signOutAccount,
  updateInstanceSettings,
  type AccountPage,
  type AccountQuery,
  type AccountRow,
  type InstanceSettings,
  type OwnedBoardsChoice,
  type ResetLink,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate, formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { useDebounced } from '@/lib/useDebounced'
import { DEFAULT_NOTE_SIZE, NOTE_SIZE_RANGE } from '@/whiteboard/model'

import {
  ACCOUNT_FILTERS,
  ACCOUNT_ORDERS,
  ACCOUNTS_PER_PAGE,
  type AccountFilter,
  type AccountOrder,
} from './accountSearch'
import { signInWays } from './accountWays'
import { AccountLink, Badge } from './adminParts'
import { AddAccountDialog } from './AddAccountDialog'
import { AdminAssistantSection } from './AdminAssistantSection'
import { AdminCockpitSection } from './AdminCockpitSection'
import { AdminLogSection } from './AdminLogSection'
import { adminSectionOf } from './adminSections'
import { AdminSectionNav } from './AdminSectionNav'
import { EditAccountDialog } from './EditAccountDialog'
import NotFoundPage from './NotFoundPage'
import { SettingsSection } from './settings/SettingsSection'
import { useT } from '@/i18n/LanguageContext'
import { miroImportShown } from '@/boards/miroImport'

/**
 * For administrators: one section at a time, chosen by the address. Everybody
 * else, and an unknown section, sees the same page as for an unknown address.
 */
export default function AdminPage() {
  const account = useAccount()
  const t = useT()
  const section = adminSectionOf(useParams().section)

  if (!account.admin || section === null) {
    return <NotFoundPage />
  }
  return (
    <div className="flex w-full flex-col gap-6 px-1 py-4 md:px-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">{t.nav.admin}</h1>
      <AdminSectionNav current={section} />
      {section === 'overview' && <AdminCockpitSection />}
      {section === 'accounts' && <AccountsSection />}
      {section === 'settings' && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <RegistrationSection />
          <DisposableEmailsSection />
          <StickyNotesSection />
          <VideosSection />
          <BoardHistorySection />
        </div>
      )}
      {section === 'features' && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          <AssistantsSwitchSection />
          <PublicApiSwitchSection />
          <AdminAssistantSection />
          <GuestLinksSwitchSection />
          {miroImportShown() && <MiroImportSwitchSection />}
        </div>
      )}
      {section === 'log' && <AdminLogSection />}
    </div>
  )
}

function RegistrationSection() {
  const { refresh, registrationOpen } = useAuth()
  const t = useT()
  const { pending, error, setError, run } = useAction()
  // What this browser learned when it started, until the server has answered.
  const [open, setOpen] = useState(registrationOpen)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setOpen(settings.registrationOpen))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(registrationOpen: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ registrationOpen })
      setOpen(settings.registrationOpen)
      // The sign-in page of this browser offers registration accordingly.
      await refresh().catch(() => undefined)
    })
  }

  return (
    <SettingsSection
      title={t.admin.registration.title}
      description={t.admin.registration.description}
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="registration-open" className="text-sm font-medium">
              {t.admin.registration.open}
            </label>
            <p
              id="registration-open-description"
              className="text-sm text-muted-foreground"
            >
              {t.admin.registration.hint}
            </p>
          </div>
          <Switch
            id="registration-open"
            checked={open}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="registration-open-description"
          />
        </div>
      </div>
    </SettingsSection>
  )
}

function StickyNotesSection() {
  const t = useT()
  const { pending, error, setError, run } = useAction()
  const [stored, setStored] = useState<number | null>(null)
  const [size, setSize] = useState(String(DEFAULT_NOTE_SIZE))
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => {
        setStored(settings.noteSize)
        setSize(String(settings.noteSize))
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  const { min, max, step } = NOTE_SIZE_RANGE
  const value = Number(size)
  const valid =
    size !== '' &&
    Number.isInteger(value) &&
    value >= min &&
    value <= max &&
    value % step === 0

  function save(event: React.FormEvent) {
    event.preventDefault()
    if (!valid) {
      return
    }
    void run(async () => {
      const settings = await updateInstanceSettings({ noteSize: value })
      setStored(settings.noteSize)
      setSize(String(settings.noteSize))
      setSaved(true)
    })
  }

  return (
    <SettingsSection
      title={t.admin.notes.title}
      description={t.admin.notes.description}
    >
      <form className="grid gap-3" onSubmit={save}>
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="grid gap-1">
          <label htmlFor="note-size" className="text-sm font-medium">
            {t.admin.notes.size}
          </label>
          <p
            id="note-size-description"
            className="text-sm text-muted-foreground"
          >
            {t.admin.notes.hint(min, max, step)}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Input
            id="note-size"
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step={step}
            value={size}
            disabled={stored === null || pending}
            aria-describedby="note-size-description"
            aria-invalid={!valid}
            className="w-28"
            onChange={(event) => {
              setSize(event.currentTarget.value)
              setSaved(false)
            }}
          />
          <Button
            type="submit"
            disabled={!valid || stored === null || pending || value === stored}
          >
            {t.common.save}
          </Button>
          {saved && value === stored && (
            <span role="status" className="text-sm text-muted-foreground">
              {t.common.saved}
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

/** The domains of a text field, one per line; blank lines left out. */
function domainLines(text: string): string[] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

/** Disposable email domains that new addresses may not use, and the exceptions. */
function DisposableEmailsSection() {
  const t = useT()
  const m = t.admin.disposableEmails
  const { pending, error, setError, run } = useAction()
  // Null for a server that does not block disposable addresses.
  const [stored, setStored] = useState<{
    blocked: string
    allowed: string
  } | null>(null)
  const [listed, setListed] = useState<number | null>(null)
  const [blocked, setBlocked] = useState('')
  const [allowed, setAllowed] = useState('')
  const [saved, setSaved] = useState(false)

  const show = useCallback((settings: InstanceSettings) => {
    if (
      settings.blockedEmailDomains === undefined ||
      settings.allowedEmailDomains === undefined
    ) {
      return
    }
    const next = {
      blocked: settings.blockedEmailDomains.join('\n'),
      allowed: settings.allowedEmailDomains.join('\n'),
    }
    setStored(next)
    setBlocked(next.blocked)
    setAllowed(next.allowed)
    setListed(settings.listedEmailDomains ?? null)
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then(show)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError, show])

  if (stored === null) {
    return null
  }
  const unchanged = blocked === stored.blocked && allowed === stored.allowed

  function save(event: React.FormEvent) {
    event.preventDefault()
    void run(async () => {
      const settings = await updateInstanceSettings({
        blockedEmailDomains: domainLines(blocked),
        allowedEmailDomains: domainLines(allowed),
      })
      show(settings)
      setSaved(true)
    })
  }

  const field =
    'w-full rounded-md border border-input bg-field px-3 py-2 font-mono text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-ring disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <SettingsSection title={m.title} description={m.description}>
      <form className="grid gap-4" onSubmit={save}>
        {error && <Alert variant="destructive">{error}</Alert>}
        {listed !== null && (
          <p className="text-sm text-muted-foreground">{m.listed(listed)}</p>
        )}
        <div className="grid gap-1">
          <label
            htmlFor="blocked-email-domains"
            className="text-sm font-medium"
          >
            {m.blocked}
          </label>
          <p
            id="blocked-email-domains-description"
            className="text-sm text-muted-foreground"
          >
            {m.blockedHint}
          </p>
          <textarea
            id="blocked-email-domains"
            rows={4}
            value={blocked}
            disabled={pending}
            spellCheck={false}
            placeholder="example.com"
            aria-describedby="blocked-email-domains-description"
            className={field}
            onChange={(event) => {
              setBlocked(event.target.value)
              setSaved(false)
            }}
          />
        </div>
        <div className="grid gap-1">
          <label
            htmlFor="allowed-email-domains"
            className="text-sm font-medium"
          >
            {m.allowed}
          </label>
          <p
            id="allowed-email-domains-description"
            className="text-sm text-muted-foreground"
          >
            {m.allowedHint}
          </p>
          <textarea
            id="allowed-email-domains"
            rows={4}
            value={allowed}
            disabled={pending}
            spellCheck={false}
            placeholder="example.org"
            aria-describedby="allowed-email-domains-description"
            className={field}
            onChange={(event) => {
              setAllowed(event.target.value)
              setSaved(false)
            }}
          />
        </div>
        <div className="flex items-center gap-2">
          <Button type="submit" disabled={pending || unchanged}>
            {t.common.save}
          </Button>
          {saved && unchanged && (
            <span role="status" className="text-sm text-muted-foreground">
              {t.common.saved}
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

/** The largest limit for uploaded videos, in MB, as the server takes it. */
const VIDEO_UPLOAD_MAX_MB = 2000

function VideosSection() {
  const { refresh, videos } = useAuth()
  const t = useT()
  const { pending, error, setError, run } = useAction()
  const [enabled, setEnabled] = useState(videos !== false)
  // The largest video file in MB; null for a server without uploads.
  const [storedLimit, setStoredLimit] = useState<number | null>(null)
  const [limit, setLimit] = useState('')
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => {
        setEnabled(settings.videosEnabled !== false)
        if (settings.videoUploadMb !== undefined) {
          setStoredLimit(settings.videoUploadMb)
          setLimit(String(settings.videoUploadMb))
        }
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(videosEnabled: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ videosEnabled })
      setEnabled(settings.videosEnabled !== false)
      // Boards opened in this browser from now on follow the setting.
      await refresh().catch(() => undefined)
    })
  }

  const limitValue = Number(limit)
  const limitValid =
    limit !== '' &&
    Number.isInteger(limitValue) &&
    limitValue >= 0 &&
    limitValue <= VIDEO_UPLOAD_MAX_MB

  function saveLimit(event: React.FormEvent) {
    event.preventDefault()
    if (!limitValid) {
      return
    }
    void run(async () => {
      const settings = await updateInstanceSettings({
        videoUploadMb: limitValue,
      })
      setStoredLimit(settings.videoUploadMb ?? null)
      setLimit(String(settings.videoUploadMb ?? limitValue))
      setSaved(true)
      await refresh().catch(() => undefined)
    })
  }

  return (
    <SettingsSection
      title={t.admin.videos.title}
      description={t.admin.videos.description}
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="videos-enabled" className="text-sm font-medium">
              {t.admin.videos.allow}
            </label>
            <p
              id="videos-enabled-description"
              className="text-sm text-muted-foreground"
            >
              {t.admin.videos.hint}
            </p>
          </div>
          <Switch
            id="videos-enabled"
            checked={enabled}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="videos-enabled-description"
          />
        </div>
        {storedLimit !== null && (
          <form className="grid gap-3" onSubmit={saveLimit}>
            <div className="grid gap-1">
              <label
                htmlFor="video-upload-limit"
                className="text-sm font-medium"
              >
                {t.admin.videos.uploadLimit}
              </label>
              <p
                id="video-upload-limit-description"
                className="text-sm text-muted-foreground"
              >
                {t.admin.videos.uploadHint(VIDEO_UPLOAD_MAX_MB)}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Input
                id="video-upload-limit"
                type="number"
                inputMode="numeric"
                min={0}
                max={VIDEO_UPLOAD_MAX_MB}
                step={1}
                value={limit}
                disabled={pending || !enabled}
                aria-describedby="video-upload-limit-description"
                aria-invalid={!limitValid}
                className="w-28"
                onChange={(event) => {
                  setLimit(event.currentTarget.value)
                  setSaved(false)
                }}
              />
              <Button
                type="submit"
                disabled={
                  !limitValid ||
                  pending ||
                  !enabled ||
                  limitValue === storedLimit
                }
              >
                {t.common.save}
              </Button>
              {saved && limitValue === storedLimit && (
                <span role="status" className="text-sm text-muted-foreground">
                  {t.common.saved}
                </span>
              )}
            </div>
          </form>
        )}
      </div>
    </SettingsSection>
  )
}

function BoardHistorySection() {
  const t = useT()
  const { pending, error, setError, run } = useAction()
  const [on, setOn] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setOn(settings.boardHistory !== false))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(boardHistory: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ boardHistory })
      setOn(settings.boardHistory !== false)
    })
  }

  return (
    <SettingsSection
      title={t.admin.history.title}
      description={t.admin.history.description}
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="board-history" className="text-sm font-medium">
              {t.admin.history.keep}
            </label>
            <p
              id="board-history-description"
              className="text-sm text-muted-foreground"
            >
              {t.admin.history.hint}
            </p>
          </div>
          <Switch
            id="board-history"
            checked={on}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="board-history-description"
          />
        </div>
      </div>
    </SettingsSection>
  )
}

function AssistantsSwitchSection() {
  const a = useT().admin.assistants
  const { pending, error, setError, run } = useAction()
  const [on, setOn] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setOn(settings.mcpEnabled !== false))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(mcpEnabled: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ mcpEnabled })
      setOn(settings.mcpEnabled !== false)
    })
  }

  return (
    <SettingsSection title={a.title} description={a.description}>
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="mcp-enabled" className="text-sm font-medium">
              {a.allow}
            </label>
            <p
              id="mcp-enabled-description"
              className="text-sm text-muted-foreground"
            >
              {a.hint}
            </p>
          </div>
          <Switch
            id="mcp-enabled"
            checked={on}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="mcp-enabled-description"
          />
        </div>
      </div>
    </SettingsSection>
  )
}

function PublicApiSwitchSection() {
  const a = useT().admin.publicApi
  const { pending, error, setError, run } = useAction()
  const [on, setOn] = useState(true)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setOn(settings.apiEnabled !== false))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(apiEnabled: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ apiEnabled })
      setOn(settings.apiEnabled !== false)
    })
  }

  return (
    <SettingsSection title={a.title} description={a.description}>
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="api-enabled" className="text-sm font-medium">
              {a.allow}
            </label>
            <p
              id="api-enabled-description"
              className="text-sm text-muted-foreground"
            >
              {a.hint}
            </p>
          </div>
          <Switch
            id="api-enabled"
            checked={on}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="api-enabled-description"
          />
        </div>
      </div>
    </SettingsSection>
  )
}

function GuestLinksSwitchSection() {
  const a = useT().admin.guestLinks
  const { pending, error, setError, run } = useAction()
  const [on, setOn] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setOn(settings.guestLinks === true))
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(guestLinks: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ guestLinks })
      setOn(settings.guestLinks === true)
    })
  }

  return (
    <SettingsSection title={a.title} description={a.description}>
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="guest-links" className="text-sm font-medium">
              {a.allow}
            </label>
            <p
              id="guest-links-description"
              className="text-sm text-muted-foreground"
            >
              {a.hint}
            </p>
          </div>
          <Switch
            id="guest-links"
            checked={on}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="guest-links-description"
          />
        </div>
      </div>
    </SettingsSection>
  )
}

function MiroImportSwitchSection() {
  const m = useT().miroImport.admin
  const { pending, error, setError, run } = useAction()
  const [on, setOn] = useState(true)
  const [connect, setConnect] = useState<boolean | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => {
        setOn(settings.miroImport !== false)
        setConnect(settings.miroConnect === true)
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  function change(miroImport: boolean) {
    void run(async () => {
      const settings = await updateInstanceSettings({ miroImport })
      setOn(settings.miroImport !== false)
    })
  }

  return (
    <SettingsSection title={m.title} description={m.description}>
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="miro-import" className="text-sm font-medium">
              {m.allow}
            </label>
            <p
              id="miro-import-description"
              className="text-sm text-muted-foreground"
            >
              {m.hint}
            </p>
          </div>
          <Switch
            id="miro-import"
            checked={on}
            disabled={pending}
            onCheckedChange={change}
            aria-describedby="miro-import-description"
          />
        </div>
        {connect !== null && (
          <p className="text-sm text-muted-foreground">
            {connect ? m.oauthOn : m.oauthOff}
          </p>
        )}
      </div>
    </SettingsSection>
  )
}

function AccountsSection() {
  const { oidc } = useAuth()
  const own = useAccount()
  const t = useT()
  const [page, setPage] = useState<AccountPage | null>(null)
  const { pending, error, setError, run } = useAction()
  const [resetFor, setResetFor] = useState<AccountRow | null>(null)
  const [deleting, setDeleting] = useState<AccountRow[] | null>(null)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [editing, setEditing] = useState<AccountRow | null>(null)
  const [adding, setAdding] = useState(false)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<AccountFilter>('all')
  const [order, setOrder] = useState<AccountOrder>('name')
  const [offset, setOffset] = useState(0)
  const searchId = useId()
  // The table needs 44rem; where the page has less, as on a phone, each account is a card instead.
  const container = useRef<HTMLDivElement>(null)
  const narrow = useNarrowerThan(container, 704)
  // Typing asks the server only once it pauses.
  const searched = useDebounced(query.trim(), 250)
  const search = {
    query: searched,
    filter,
    order,
    offset,
    limit: ACCOUNTS_PER_PAGE,
  }
  const searchKey = JSON.stringify(search)

  useEffect(() => {
    const controller = new AbortController()
    fetchAccounts(JSON.parse(searchKey) as AccountQuery, controller.signal)
      .then(setPage)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [searchKey, setError])

  const shown = page?.accounts ?? null

  /** Shows the page as the server has it now; back a page when the last one ran empty. */
  async function load() {
    const fresh = await fetchAccounts(search)
    if (fresh.accounts.length === 0 && offset > 0) {
      setOffset(Math.max(0, offset - ACCOUNTS_PER_PAGE))
    }
    setPage(fresh)
  }

  /** Searching, filtering or sorting differently starts at the first page. */
  function startOver<T>(set: (value: T) => void) {
    return (value: T) => {
      set(value)
      goTo(0)
    }
  }

  /** Another page; what was selected is let go, so that nothing unseen is acted on. */
  function goTo(next: number) {
    setOffset(next)
    setSelected(new Set())
  }

  /** The accounts on this page that can be selected: all but the own. */
  const selectable = (shown ?? []).filter((row) => row.id !== own.id)
  const chosen = selectable.filter((row) => selected.has(row.id))

  function toggle(row: AccountRow, on: boolean) {
    const next = new Set(selected)
    if (on) {
      next.add(row.id)
    } else {
      next.delete(row.id)
    }
    setSelected(next)
  }

  /**
   * Does the same to every selected account, one after the other; what fails is
   * named, the rest is done. The server logs each.
   */
  function forEachChosen(
    rows: AccountRow[],
    action: (row: AccountRow) => Promise<unknown>,
  ) {
    void run(async () => {
      const failed: string[] = []
      for (const row of rows) {
        try {
          await action(row)
        } catch (failure) {
          failed.push(`${row.name}: ${describeError(failure)}`)
        }
      }
      setSelected(new Set())
      await load()
      if (failed.length > 0) {
        setError(
          `${t.admin.bulk.failed(failed.length, rows.length)} ${failed.join('; ')}`,
        )
      }
    })
  }

  /** The checkbox that selects one account. */
  function Choose({ row }: { row: AccountRow }) {
    if (row.id === own.id) {
      return null
    }
    return (
      <input
        type="checkbox"
        aria-label={t.admin.bulk.select(row.name)}
        checked={selected.has(row.id)}
        onChange={(event) => toggle(row, event.target.checked)}
        className="mt-0.5 size-4 accent-primary"
      />
    )
  }

  /** Does something to an account and shows the list as it is afterwards. */
  function change(action: () => Promise<unknown>) {
    void run(async () => {
      try {
        await action()
      } finally {
        await load()
      }
    })
  }

  /** What can be done to an account: the same in the table and on a card. */
  function Actions({ row }: { row: AccountRow }) {
    return (
      <>
        <Button
          variant="outline"
          size="sm"
          aria-label={t.admin.reset.titleFor(row.name)}
          onClick={() => setResetFor(row)}
        >
          {t.admin.reset.button}
        </Button>
        {row.id !== own.id && (
          <AccountActions
            row={row}
            disabled={pending}
            onAdmin={() => change(() => setAccountAdmin(row.id, !row.admin))}
            onDisabled={() =>
              change(() => setAccountDisabled(row.id, !row.disabled))
            }
            onSignOut={() => change(() => signOutAccount(row.id))}
            onEdit={() => setEditing(row)}
            onDelete={() => setDeleting([row])}
          />
        )}
      </>
    )
  }

  return (
    <SettingsSection
      title={t.admin.accounts.title}
      description={t.admin.accounts.description}
    >
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setAdding(true)}>
          <Icon path={mdiAccountPlusOutline} />
          {t.admin.create.button}
        </Button>
      </div>
      {page !== null && (
        <div
          role="search"
          aria-label={t.admin.accounts.find}
          className="flex flex-wrap items-end gap-3"
        >
          <div className="grid min-w-48 flex-1 gap-1.5">
            <label
              htmlFor={`${searchId}-query`}
              className="text-sm font-medium"
            >
              {t.admin.accounts.search}
            </label>
            <Input
              id={`${searchId}-query`}
              type="search"
              placeholder={t.admin.accounts.searchPlaceholder}
              value={query}
              onChange={(event) => startOver(setQuery)(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor={`${searchId}-filter`}
              className="text-sm font-medium"
            >
              {t.admin.accounts.show}
            </label>
            <Select
              id={`${searchId}-filter`}
              value={filter}
              onChange={(event) =>
                startOver(setFilter)(event.target.value as AccountFilter)
              }
            >
              {ACCOUNT_FILTERS.map((option) => (
                <option key={option} value={option}>
                  {t.admin.filters[option]}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor={`${searchId}-order`}
              className="text-sm font-medium"
            >
              {t.admin.accounts.sortBy}
            </label>
            <Select
              id={`${searchId}-order`}
              value={order}
              onChange={(event) =>
                startOver(setOrder)(event.target.value as AccountOrder)
              }
            >
              {ACCOUNT_ORDERS.map((option) => (
                <option key={option} value={option}>
                  {t.admin.orders[option]}
                </option>
              ))}
            </Select>
          </div>
        </div>
      )}
      {page !== null && (
        <p role="status" className="text-sm text-muted-foreground">
          {page.total === page.all
            ? t.admin.accounts.count(page.all)
            : t.admin.accounts.countOf(page.total, page.all)}
        </p>
      )}
      {chosen.length > 0 && (
        <div
          role="toolbar"
          aria-label={t.admin.bulk.toolbar}
          className="flex flex-wrap items-center gap-2 rounded-lg bg-secondary px-3 py-2 text-sm"
        >
          <span className="mr-auto font-medium">
            {t.admin.bulk.selected(chosen.length)}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={pending || chosen.every((row) => row.disabled)}
            onClick={() =>
              forEachChosen(
                chosen.filter((row) => !row.disabled),
                (row) => setAccountDisabled(row.id, true),
              )
            }
          >
            {t.admin.bulk.disable}
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={pending || chosen.every((row) => !row.disabled)}
            onClick={() =>
              forEachChosen(
                chosen.filter((row) => row.disabled),
                (row) => setAccountDisabled(row.id, false),
              )
            }
          >
            {t.admin.bulk.enable}
          </Button>
          <Button
            variant="destructive"
            size="sm"
            disabled={pending}
            onClick={() => setDeleting(chosen)}
          >
            {t.admin.bulk.delete}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSelected(new Set())}
          >
            {t.admin.bulk.clear}
          </Button>
        </div>
      )}
      <div ref={container}>
        {shown !== null && narrow && (
          <ul
            aria-label={t.admin.accounts.title}
            className="flex flex-col gap-3"
          >
            {shown.map((row) => (
              <li
                key={row.id}
                aria-label={row.name}
                className="rounded-lg border p-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-x-2">
                  <Choose row={row} />
                  <AccountLink row={row} />
                  {row.admin && <Badge>{t.admin.accounts.administrator}</Badge>}
                  {row.disabled && (
                    <Badge muted>{t.admin.accounts.disabled}</Badge>
                  )}
                </div>
                <span className="block break-all text-muted-foreground">
                  {row.email}
                </span>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                  <dt className="text-muted-foreground">
                    {t.admin.accounts.signIn}
                  </dt>
                  <dd>
                    {signInWays(t, row, oidc?.name).join(', ') ||
                      t.admin.accounts.none}
                  </dd>
                  <dt className="text-muted-foreground">
                    {t.admin.accounts.emailConfirmed}
                  </dt>
                  <dd>{row.emailConfirmed ? t.common.yes : t.common.no}</dd>
                  <dt className="text-muted-foreground">
                    {t.admin.accounts.boards}
                  </dt>
                  <dd>{row.ownedBoards}</dd>
                  <dt className="text-muted-foreground">
                    {t.admin.accounts.created}
                  </dt>
                  <dd>{formatDate(row.createdAt)}</dd>
                  <dt className="text-muted-foreground">
                    {t.admin.accounts.lastSignIn}
                  </dt>
                  <dd>
                    {row.lastSignInAt
                      ? formatDateTime(row.lastSignInAt)
                      : t.admin.accounts.never}
                  </dd>
                  <dt className="text-muted-foreground">
                    {t.admin.accounts.sessions}
                  </dt>
                  <dd>{row.sessions ?? 0}</dd>
                </dl>
                <div className="mt-3 flex items-center gap-1">
                  <Actions row={row} />
                </div>
              </li>
            ))}
          </ul>
        )}
        {shown !== null && !narrow && (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[44rem] border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr className="text-xs text-muted-foreground [&>th]:border-b [&>th]:px-2 [&>th]:py-2 [&>th]:font-medium">
                  <th scope="col" className="w-8">
                    {selectable.length > 0 && (
                      <input
                        type="checkbox"
                        aria-label={t.admin.bulk.selectPage}
                        checked={chosen.length === selectable.length}
                        ref={(box) => {
                          if (box !== null) {
                            box.indeterminate =
                              chosen.length > 0 &&
                              chosen.length < selectable.length
                          }
                        }}
                        onChange={(event) =>
                          setSelected(
                            event.target.checked
                              ? new Set(selectable.map((row) => row.id))
                              : new Set(),
                          )
                        }
                        className="size-4 accent-primary"
                      />
                    )}
                  </th>
                  <th scope="col">{t.auth.name}</th>
                  <th scope="col">{t.admin.accounts.signIn}</th>
                  <th scope="col">{t.admin.accounts.emailConfirmed}</th>
                  <th scope="col">{t.admin.accounts.boards}</th>
                  <th scope="col">{t.admin.accounts.created}</th>
                  <th scope="col">{t.admin.accounts.lastSignIn}</th>
                  <th scope="col">{t.admin.accounts.sessions}</th>
                  <th scope="col">
                    <span className="sr-only">{t.admin.accounts.actions}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr
                    key={row.id}
                    className="[&>*]:border-b [&>*]:px-2 [&>*]:py-2.5 [&>*]:align-top last:[&>*]:border-b-0"
                  >
                    <td>
                      <Choose row={row} />
                    </td>
                    <th scope="row" className="min-w-48 font-normal">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <AccountLink row={row} />
                        {row.admin && (
                          <Badge>{t.admin.accounts.administrator}</Badge>
                        )}
                        {row.disabled && (
                          <Badge muted>{t.admin.accounts.disabled}</Badge>
                        )}
                      </span>
                      <span className="block break-all text-muted-foreground">
                        {row.email}
                      </span>
                    </th>
                    <td>
                      {signInWays(t, row, oidc?.name).join(', ') ||
                        t.admin.accounts.none}
                    </td>
                    <td>{row.emailConfirmed ? t.common.yes : t.common.no}</td>
                    <td>{row.ownedBoards}</td>
                    <td className="whitespace-nowrap">
                      {formatDate(row.createdAt)}
                    </td>
                    <td className="whitespace-nowrap">
                      {row.lastSignInAt
                        ? formatDateTime(row.lastSignInAt)
                        : t.admin.accounts.never}
                    </td>
                    <td>{row.sessions ?? 0}</td>
                    <td className="text-right whitespace-nowrap">
                      <Actions row={row} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {page !== null && page.total > ACCOUNTS_PER_PAGE && (
        <nav
          aria-label={t.admin.accounts.pages}
          className="flex flex-wrap items-center justify-between gap-2 text-sm"
        >
          <span className="text-muted-foreground">
            {t.admin.accounts.range(
              offset + 1,
              Math.min(offset + ACCOUNTS_PER_PAGE, page.total),
              page.total,
            )}
          </span>
          <span className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={offset === 0}
              onClick={() => goTo(Math.max(0, offset - ACCOUNTS_PER_PAGE))}
            >
              {t.admin.accounts.previous}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={offset + ACCOUNTS_PER_PAGE >= page.total}
              onClick={() => goTo(offset + ACCOUNTS_PER_PAGE)}
            >
              {t.admin.accounts.next}
            </Button>
          </span>
        </nav>
      )}
      {adding && (
        <AddAccountDialog onCreated={load} onClose={() => setAdding(false)} />
      )}
      <ResetLinkDialog account={resetFor} onClose={() => setResetFor(null)} />
      {editing && (
        <EditAccountDialog
          account={editing}
          onChanged={load}
          onClose={() => setEditing(null)}
        />
      )}
      {deleting && (
        <DeleteAccountDialog
          accounts={deleting}
          onDeleted={load}
          onClose={() => setDeleting(null)}
        />
      )}
    </SettingsSection>
  )
}

/** What an administrator can do to somebody else's account, besides the reset link. */
function AccountActions({
  row,
  disabled,
  onAdmin,
  onDisabled,
  onSignOut,
  onEdit,
  onDelete,
}: {
  row: AccountRow
  disabled: boolean
  onAdmin: () => void
  onDisabled: () => void
  onSignOut: () => void
  onEdit: () => void
  onDelete: () => void
}) {
  const t = useT()
  return (
    // Not modal: an entry opens a dialog, which takes over the page itself.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="ml-1 size-8 align-middle"
          disabled={disabled}
          aria-label={t.admin.accounts.moreActions(row.name)}
        >
          <Icon path={mdiDotsHorizontal} className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onAdmin}>
          {row.admin
            ? t.admin.accounts.removeAdmin
            : t.admin.accounts.makeAdmin}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDisabled}>
          {row.disabled ? t.admin.accounts.enable : t.admin.accounts.disable}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={onSignOut}
          disabled={(row.sessions ?? 0) === 0}
        >
          {t.admin.accounts.signOut}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onEdit}>
          {t.admin.accounts.edit}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={onDelete}
          className="text-destructive data-[highlighted]:text-destructive"
        >
          {t.settings.deleteAccount.open}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Asks before an account is deleted. For an account that owns boards it also
 * asks what becomes of them; taking them over is chosen, because it loses nothing.
 */
function DeleteAccountDialog({
  accounts,
  onDeleted,
  onClose,
}: {
  /** One account, or several selected together. */
  accounts: AccountRow[]
  onDeleted: () => Promise<void>
  onClose: () => void
}) {
  const { pending, error, setError, run } = useAction()
  const t = useT()
  const [boards, setBoards] = useState<OwnedBoardsChoice>('transfer')
  const name = useId()
  const owned = accounts.reduce((sum, account) => sum + account.ownedBoards, 0)
  const owns = owned > 0
  const [only] = accounts
  const several = accounts.length > 1

  function confirm() {
    void run(async () => {
      const failed: string[] = []
      for (const account of accounts) {
        try {
          await deleteAccount(
            account.id,
            account.ownedBoards > 0 ? boards : undefined,
          )
        } catch (failure) {
          if (!several) {
            throw failure
          }
          failed.push(`${account.name}: ${describeError(failure)}`)
        }
      }
      await onDeleted()
      if (failed.length > 0) {
        setError(
          `${t.admin.bulk.failed(failed.length, accounts.length)} ${failed.join('; ')}`,
        )
        return
      }
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>
          {several
            ? t.admin.bulk.deleteTitle(accounts.length)
            : t.admin.delete.title(only.name)}
        </DialogTitle>
        <DialogDescription>
          {several
            ? t.admin.bulk.deleteExplained(
                accounts.map((account) => account.name).join(', '),
              )
            : t.admin.delete.explained(only.name, only.email)}
        </DialogDescription>
        {owns && (
          <fieldset className="grid gap-3">
            <legend className="mb-3 text-sm font-medium">
              {several ? t.admin.bulk.owns(owned) : t.admin.delete.owns(owned)}
            </legend>
            <BoardsChoice
              name={name}
              value="transfer"
              chosen={boards}
              onChoose={setBoards}
              label={t.admin.delete.takeOver}
              description={t.admin.delete.takeOverHint}
            />
            <BoardsChoice
              name={name}
              value="delete"
              chosen={boards}
              onChoose={setBoards}
              label={t.admin.delete.deleteBoards}
              description={t.admin.delete.deleteBoardsHint}
            />
          </fieldset>
        )}
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">{t.common.cancel}</Button>
          </DialogClose>
          <Button variant="destructive" disabled={pending} onClick={confirm}>
            {several
              ? t.admin.bulk.deleteButton(accounts.length)
              : t.settings.deleteAccount.title}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function BoardsChoice({
  name,
  value,
  chosen,
  onChoose,
  label,
  description,
}: {
  name: string
  value: OwnedBoardsChoice
  chosen: OwnedBoardsChoice
  onChoose: (value: OwnedBoardsChoice) => void
  label: string
  description: string
}) {
  const id = `${name}-${value}`
  return (
    <div className="flex items-start gap-3">
      <input
        type="radio"
        id={id}
        name={name}
        value={value}
        checked={chosen === value}
        onChange={() => onChoose(value)}
        aria-describedby={`${id}-description`}
        className="mt-1 size-4 accent-primary"
      />
      <div className="grid gap-0.5">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        <p id={`${id}-description`} className="text-sm text-muted-foreground">
          {description}
        </p>
      </div>
    </div>
  )
}

/**
 * Asks before generating, because a new link replaces an earlier one, and then
 * shows the link once: it is gone when the dialog closes.
 */
function ResetLinkDialog({
  account,
  onClose,
}: {
  account: AccountRow | null
  onClose: () => void
}) {
  const { pending, error, setError, run } = useAction()
  const t = useT()
  const [link, setLink] = useState<ResetLink | null>(null)
  const [copied, setCopied] = useState(false)

  function generate(target: AccountRow) {
    void run(async () => {
      setLink(await createPasswordResetLink(target.id))
    })
  }

  function copy(url: string) {
    navigator.clipboard.writeText(url).then(
      () => setCopied(true),
      () => setError(t.common.copyFailed),
    )
  }

  return (
    <Dialog
      open={account !== null}
      onOpenChange={(open) => {
        if (!open) {
          setLink(null)
          setCopied(false)
          setError(null)
          onClose()
        }
      }}
    >
      {account && (
        <DialogContent>
          <DialogTitle>{t.admin.reset.titleFor(account.name)}</DialogTitle>
          {error && <Alert variant="destructive">{error}</Alert>}
          {link === null ? (
            <>
              <DialogDescription>{t.admin.reset.explained}</DialogDescription>
              <div className="flex justify-end">
                <Button disabled={pending} onClick={() => generate(account)}>
                  {t.admin.reset.generate}
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogDescription>
                {t.admin.reset.passOn(
                  account.name,
                  formatDateTime(link.expiresAt),
                )}
              </DialogDescription>
              <div className="flex gap-2">
                <Input
                  readOnly
                  aria-label={t.admin.reset.title}
                  value={link.url}
                  onFocus={(event) => event.target.select()}
                  className="font-mono text-xs"
                />
                <Button variant="outline" onClick={() => copy(link.url)}>
                  <Icon path={copied ? mdiCheck : mdiContentCopy} />
                  {copied ? t.common.copied : t.common.copy}
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      )}
    </Dialog>
  )
}

/** Whether an element is narrower than a width, as it is now; false until it has been measured. */
function useNarrowerThan(
  element: RefObject<HTMLElement | null>,
  width: number,
): boolean {
  const [narrow, setNarrow] = useState(false)
  useEffect(() => {
    const target = element.current
    if (target === null) {
      return
    }
    const measure = () => {
      const measured = target.getBoundingClientRect().width
      if (measured > 0) {
        setNarrow(measured < width)
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(target)
    return () => observer.disconnect()
  }, [element, width])
  return narrow
}
