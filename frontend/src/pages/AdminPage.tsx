import { useEffect, useId, useRef, useState, type RefObject } from 'react'
import { mdiCheck, mdiContentCopy, mdiDotsHorizontal } from '@mdi/js'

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
  type AccountRow,
  type OwnedBoardsChoice,
  type ResetLink,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate, formatDateTime } from '@/lib/format'
import { useAction } from '@/lib/useAction'
import { DEFAULT_NOTE_SIZE, NOTE_SIZE_RANGE } from '@/whiteboard/model'

import {
  ACCOUNT_FILTERS,
  ACCOUNT_ORDERS,
  findAccounts,
  type AccountFilter,
  type AccountOrder,
} from './accountSearch'
import { AdminLogSection } from './AdminLogSection'
import { EditAccountDialog } from './EditAccountDialog'
import NotFoundPage from './NotFoundPage'
import { SettingsSection } from './settings/SettingsSection'

/** For administrators. Everybody else sees the same page as for an unknown address. */
export default function AdminPage() {
  const account = useAccount()

  if (!account.admin) {
    return <NotFoundPage />
  }
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-1 py-4 md:px-6 md:py-8">
      <h1 className="text-2xl font-semibold tracking-tight">Administration</h1>
      <RegistrationSection />
      <StickyNotesSection />
      <VideosSection />
      <BoardHistorySection />
      <AssistantsSwitchSection />
      <AccountsSection />
      <AdminLogSection />
    </div>
  )
}

function RegistrationSection() {
  const { refresh, registrationOpen } = useAuth()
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
      title="Registration"
      description="Who can create an account on this instance."
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="registration-open" className="text-sm font-medium">
              Open registration
            </label>
            <p
              id="registration-open-description"
              className="text-sm text-muted-foreground"
            >
              Anyone who reaches this instance can register. While it is off,
              new accounts only come from the first sign-in at a configured
              sign-in provider.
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
      title="Sticky notes"
      description="How big new sticky notes are on every board of this instance."
    >
      <form className="grid gap-3" onSubmit={save}>
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="grid gap-1">
          <label htmlFor="note-size" className="text-sm font-medium">
            Size of new sticky notes
          </label>
          <p
            id="note-size-description"
            className="text-sm text-muted-foreground"
          >
            The side of a new note in board units, from {min} to {max} in steps
            of {step}, the grid of the board. It applies to new notes the next
            time a board is opened; notes already on a board keep their size. A
            person who resized a note gets that size for new notes on their
            device instead.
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
            Save
          </Button>
          {saved && value === stored && (
            <span role="status" className="text-sm text-muted-foreground">
              Saved
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  )
}

function VideosSection() {
  const { refresh, videos } = useAuth()
  const { pending, error, setError, run } = useAction()
  const [enabled, setEnabled] = useState(videos !== false)

  useEffect(() => {
    const controller = new AbortController()
    fetchInstanceSettings(controller.signal)
      .then((settings) => setEnabled(settings.videosEnabled !== false))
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

  return (
    <SettingsSection
      title="Videos"
      description="Videos from YouTube and Vimeo on boards."
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="videos-enabled" className="text-sm font-medium">
              Allow videos
            </label>
            <p
              id="videos-enabled-description"
              className="text-sm text-muted-foreground"
            >
              Editors can put videos from YouTube and Vimeo on boards. Nothing
              is loaded from there until somebody plays a video. While it is
              off, videos on boards show only their preview picture.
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
      </div>
    </SettingsSection>
  )
}

function BoardHistorySection() {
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
      title="Board history"
      description="The time machine of every board."
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="board-history" className="text-sm font-medium">
              Keep board history
            </label>
            <p
              id="board-history-description"
              className="text-sm text-muted-foreground"
            >
              Boards keep every change for 90 days, so that members can play
              them back and restore an earlier state. Switching it off stops
              recording and hides the history; nothing is deleted.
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
    <SettingsSection
      title="Assistants (MCP)"
      description="AI assistants such as Claude, working on boards for the people who connect them."
    >
      <div className="grid gap-3">
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex items-start justify-between gap-6">
          <div className="grid gap-1">
            <label htmlFor="mcp-enabled" className="text-sm font-medium">
              Allow assistants
            </label>
            <p
              id="mcp-enabled-description"
              className="text-sm text-muted-foreground"
            >
              People can connect an assistant to their account, which then reads
              and edits their boards with their rights. Switching it off stops
              every assistant at once; connections and tokens are kept.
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

function AccountsSection() {
  const { oidc } = useAuth()
  const own = useAccount()
  const [accounts, setAccounts] = useState<AccountRow[] | null>(null)
  const { pending, error, setError, run } = useAction()
  const [resetFor, setResetFor] = useState<AccountRow | null>(null)
  const [deleting, setDeleting] = useState<AccountRow | null>(null)
  const [editing, setEditing] = useState<AccountRow | null>(null)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<AccountFilter>('all')
  const [order, setOrder] = useState<AccountOrder>('name')
  const searchId = useId()
  // The table needs 44rem; where the page has less, as on a phone, each account is a card instead.
  const container = useRef<HTMLDivElement>(null)
  const narrow = useNarrowerThan(container, 704)

  useEffect(() => {
    const controller = new AbortController()
    fetchAccounts(controller.signal)
      .then(setAccounts)
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setError(describeError(failure))
        }
      })
    return () => controller.abort()
  }, [setError])

  const shown =
    accounts === null ? null : findAccounts(accounts, query, filter, order)

  /** Shows the list as the server has it now. */
  async function load() {
    setAccounts(await fetchAccounts())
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
          aria-label={`Password reset link for ${row.name}`}
          onClick={() => setResetFor(row)}
        >
          Reset link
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
            onDelete={() => setDeleting(row)}
          />
        )}
      </>
    )
  }

  return (
    <SettingsSection
      title="Accounts"
      description="Everyone who has an account on this instance."
    >
      {error && <Alert variant="destructive">{error}</Alert>}
      {accounts !== null && (
        <div
          role="search"
          aria-label="Find accounts"
          className="flex flex-wrap items-end gap-3"
        >
          <div className="grid min-w-48 flex-1 gap-1.5">
            <label
              htmlFor={`${searchId}-query`}
              className="text-sm font-medium"
            >
              Search
            </label>
            <Input
              id={`${searchId}-query`}
              type="search"
              placeholder="Name or email address"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor={`${searchId}-filter`}
              className="text-sm font-medium"
            >
              Show
            </label>
            <Select
              id={`${searchId}-filter`}
              value={filter}
              onChange={(event) =>
                setFilter(event.target.value as AccountFilter)
              }
            >
              {ACCOUNT_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.name}
                </option>
              ))}
            </Select>
          </div>
          <div className="grid gap-1.5">
            <label
              htmlFor={`${searchId}-order`}
              className="text-sm font-medium"
            >
              Sort by
            </label>
            <Select
              id={`${searchId}-order`}
              value={order}
              onChange={(event) => setOrder(event.target.value as AccountOrder)}
            >
              {ACCOUNT_ORDERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.name}
                </option>
              ))}
            </Select>
          </div>
        </div>
      )}
      {shown !== null && (
        <p role="status" className="text-sm text-muted-foreground">
          {shown.length === accounts!.length
            ? `${accounts!.length} ${accounts!.length === 1 ? 'account' : 'accounts'}`
            : `${shown.length} of ${accounts!.length} accounts`}
        </p>
      )}
      <div ref={container}>
        {shown !== null && narrow && (
          <ul aria-label="Accounts" className="flex flex-col gap-3">
            {shown.map((row) => (
              <li
                key={row.id}
                aria-label={row.name}
                className="rounded-lg border p-3 text-sm"
              >
                <div className="flex flex-wrap items-center gap-x-2">
                  <span className="font-medium">{row.name}</span>
                  {row.admin && <Badge>Administrator</Badge>}
                  {row.disabled && <Badge muted>Disabled</Badge>}
                </div>
                <span className="block break-all text-muted-foreground">
                  {row.email}
                </span>
                <dl className="mt-2 grid grid-cols-[auto_1fr] gap-x-3 gap-y-0.5">
                  <dt className="text-muted-foreground">Sign-in</dt>
                  <dd>{signInWays(row, oidc?.name).join(', ') || 'None'}</dd>
                  <dt className="text-muted-foreground">Email confirmed</dt>
                  <dd>{row.emailConfirmed ? 'Yes' : 'No'}</dd>
                  <dt className="text-muted-foreground">Boards</dt>
                  <dd>{row.ownedBoards}</dd>
                  <dt className="text-muted-foreground">Created</dt>
                  <dd>{formatDate(row.createdAt)}</dd>
                  <dt className="text-muted-foreground">Last sign-in</dt>
                  <dd>
                    {row.lastSignInAt
                      ? formatDateTime(row.lastSignInAt)
                      : 'Never'}
                  </dd>
                  <dt className="text-muted-foreground">Sessions</dt>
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
                  <th scope="col">Name</th>
                  <th scope="col">Sign-in</th>
                  <th scope="col">Email confirmed</th>
                  <th scope="col">Boards</th>
                  <th scope="col">Created</th>
                  <th scope="col">Last sign-in</th>
                  <th scope="col">Sessions</th>
                  <th scope="col">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr
                    key={row.id}
                    className="[&>*]:border-b [&>*]:px-2 [&>*]:py-2.5 [&>*]:align-top last:[&>*]:border-b-0"
                  >
                    <th scope="row" className="min-w-48 font-normal">
                      <span className="flex flex-wrap items-center gap-x-2">
                        <span className="font-medium">{row.name}</span>
                        {row.admin && <Badge>Administrator</Badge>}
                        {row.disabled && <Badge muted>Disabled</Badge>}
                      </span>
                      <span className="block break-all text-muted-foreground">
                        {row.email}
                      </span>
                    </th>
                    <td>{signInWays(row, oidc?.name).join(', ') || 'None'}</td>
                    <td>{row.emailConfirmed ? 'Yes' : 'No'}</td>
                    <td>{row.ownedBoards}</td>
                    <td className="whitespace-nowrap">
                      {formatDate(row.createdAt)}
                    </td>
                    <td className="whitespace-nowrap">
                      {row.lastSignInAt
                        ? formatDateTime(row.lastSignInAt)
                        : 'Never'}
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
          account={deleting}
          onDeleted={load}
          onClose={() => setDeleting(null)}
        />
      )}
    </SettingsSection>
  )
}

function Badge({ children, muted }: { children: string; muted?: boolean }) {
  return (
    <span
      className={
        muted
          ? 'rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground'
          : 'rounded-full bg-primary px-2 py-0.5 text-xs font-medium text-primary-foreground'
      }
    >
      {children}
    </span>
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
  return (
    // Not modal: an entry opens a dialog, which takes over the page itself.
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="ml-1 size-8 align-middle"
          disabled={disabled}
          aria-label={`More actions for ${row.name}`}
        >
          <Icon path={mdiDotsHorizontal} className="size-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={onAdmin}>
          {row.admin ? 'Remove administrator role' : 'Make administrator'}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDisabled}>
          {row.disabled ? 'Enable account' : 'Disable account'}
        </DropdownMenuItem>
        <DropdownMenuItem
          onSelect={onSignOut}
          disabled={(row.sessions ?? 0) === 0}
        >
          Sign out everywhere
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onEdit}>Edit account…</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={onDelete}
          className="text-destructive data-[highlighted]:text-destructive"
        >
          Delete account…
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
  account,
  onDeleted,
  onClose,
}: {
  account: AccountRow
  onDeleted: () => Promise<void>
  onClose: () => void
}) {
  const { pending, error, run } = useAction()
  const [boards, setBoards] = useState<OwnedBoardsChoice>('transfer')
  const name = useId()
  const owns = account.ownedBoards > 0
  const count =
    account.ownedBoards === 1 ? '1 board' : `${account.ownedBoards} boards`

  function confirm() {
    void run(async () => {
      await deleteAccount(account.id, owns ? boards : undefined)
      await onDeleted()
      onClose()
    })
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent>
        <DialogTitle>Delete the account of {account.name}?</DialogTitle>
        <DialogDescription>
          {account.name} ({account.email}) can no longer sign in and is removed
          from every board. This cannot be undone.
        </DialogDescription>
        {owns && (
          <fieldset className="grid gap-3">
            <legend className="mb-3 text-sm font-medium">
              This account owns {count}. What happens to{' '}
              {account.ownedBoards === 1 ? 'it' : 'them'}?
            </legend>
            <BoardsChoice
              name={name}
              value="transfer"
              chosen={boards}
              onChoose={setBoards}
              label="Take over the boards"
              description="You become their owner. The other members keep working on them."
            />
            <BoardsChoice
              name={name}
              value="delete"
              chosen={boards}
              onChoose={setBoards}
              label="Delete the boards"
              description="They are deleted for good, for all their members."
            />
          </fieldset>
        )}
        {error && <Alert variant="destructive">{error}</Alert>}
        <div className="flex justify-end gap-2">
          <DialogClose asChild>
            <Button variant="ghost">Cancel</Button>
          </DialogClose>
          <Button variant="destructive" disabled={pending} onClick={confirm}>
            Delete account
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

function signInWays(row: AccountRow, providerName?: string): string[] {
  const ways: string[] = []
  if (row.hasPassword) {
    ways.push('Password')
  }
  if (row.passkeys > 0) {
    ways.push(row.passkeys === 1 ? '1 passkey' : `${row.passkeys} passkeys`)
  }
  if (row.oidcConnected) {
    ways.push(providerName ?? 'Sign-in provider')
  }
  return ways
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
      () => setError('Copying did not work. Select the link and copy it.'),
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
          <DialogTitle>Password reset link for {account.name}</DialogTitle>
          {error && <Alert variant="destructive">{error}</Alert>}
          {link === null ? (
            <>
              <DialogDescription>
                Whoever opens the link can set a new password for this account.
                It works once and for 24 hours. The current password stays valid
                until then.
              </DialogDescription>
              <div className="flex justify-end">
                <Button disabled={pending} onClick={() => generate(account)}>
                  Generate link
                </Button>
              </div>
            </>
          ) : (
            <>
              <DialogDescription>
                Pass this link on to {account.name}. It is valid until{' '}
                {formatDateTime(link.expiresAt)} and is not shown again.
              </DialogDescription>
              <div className="flex gap-2">
                <Input
                  readOnly
                  aria-label="Password reset link"
                  value={link.url}
                  onFocus={(event) => event.target.select()}
                  className="font-mono text-xs"
                />
                <Button variant="outline" onClick={() => copy(link.url)}>
                  <Icon path={copied ? mdiCheck : mdiContentCopy} />
                  {copied ? 'Copied' : 'Copy'}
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
