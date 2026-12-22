import {
  useCallback,
  useEffect,
  useId,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react'

import { useAccount } from '@/auth/AuthContext'
import { AvatarPicture } from '@/components/AvatarPicture'
import { CopyField } from '@/components/CopyField'
import { Field } from '@/components/Field'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Select } from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  addMember,
  changeMemberRole,
  createInviteLink,
  deleteBoard,
  fetchBoard,
  MIN_MEMBER_SEARCH,
  removeMember,
  transferBoard,
  renameBoard,
  revokeInviteLink,
  setBoardHistory,
  type AssignableRole,
  type BoardDetails,
  type InviteLink,
  type Member,
  type MemberCandidate,
  type MemberTarget,
  type Person,
} from '@/lib/api'
import { useT } from '@/i18n/LanguageContext'
import { describeError } from '@/lib/errors'
import { focusOnClose } from '@/lib/focus'
import { formatDate, formatDateTime, initials } from '@/lib/format'
import { useAction } from '@/lib/useAction'

import { AssistantSection } from './AssistantSection'
import { BoardTokensSection } from './BoardTokensSection'
import { GuestLinksSection } from './GuestLinksSection'
import { useMemberCandidates } from './useMemberCandidates'

import { atLeast } from './roles'

const ASSIGNABLE: AssignableRole[] = ['editor', 'viewer']

type Loaded = { board: BoardDetails } | { failure: string }

async function load(boardId: string, signal?: AbortSignal): Promise<Loaded> {
  try {
    return { board: await fetchBoard(boardId, signal) }
  } catch (error) {
    return { failure: describeError(error) }
  }
}

/**
 * The settings of one board, over whatever page is shown: its name, who has
 * access, its invite links and its details. Everybody on the board may open
 * it; what can be changed depends on the role, and controls a role does not
 * allow are not there at all. It is shown as long as it is rendered.
 */
export function BoardSettingsDialog({
  boardId,
  onClose,
  onChanged,
  onGone,
  opener,
}: {
  boardId: string
  onClose: () => void
  /** Something about the board changed that the page behind may show. */
  onChanged: () => void
  /** The board is no longer there for this person: deleted, or left. */
  onGone: () => void
  opener?: HTMLElement | null
}) {
  const t = useT()
  const [board, setBoard] = useState<BoardDetails | null>(null)
  const [failure, setFailure] = useState<string | null>(null)

  const show = useCallback((result: Loaded) => {
    if ('board' in result) {
      setBoard(result.board)
      setFailure(null)
    } else {
      setFailure(result.failure)
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void load(boardId, controller.signal).then((result) => {
      if (!controller.signal.aborted) {
        show(result)
      }
    })
    return () => controller.abort()
  }, [boardId, show])

  /** After a change: shows the new state here and tells the page behind. */
  const changed = useCallback(async () => {
    show(await load(boardId))
    onChanged()
  }, [boardId, show, onChanged])

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        onCloseAutoFocus={focusOnClose(opener)}
        className="max-h-[calc(100svh-2rem)] max-w-3xl gap-6 overflow-y-auto"
      >
        <DialogTitle>{t.boards.settings.title}</DialogTitle>
        {failure && <Alert variant="destructive">{failure}</Alert>}
        {board === null && !failure && (
          <p role="status" className="text-sm text-muted-foreground">
            {t.common.loading}
          </p>
        )}
        {board && (
          <>
            <NameSection board={board} onChanged={changed} />
            <MembersSection board={board} onChanged={changed} />
            {board.inviteLinks && (
              <InviteLinksSection
                links={board.inviteLinks}
                explained={t.boards.settings.invites.explained}
                create={(role) => createInviteLink(board.id, role)}
                revoke={(link) => revokeInviteLink(board.id, link.id)}
                onChanged={changed}
              />
            )}
            {board.inviteLinks && <GuestLinksSection boardId={board.id} />}
            {board.historyAvailable === true && (
              <HistorySection board={board} onChanged={changed} />
            )}
            {board.role !== 'viewer' && <AssistantSection boardId={board.id} />}
            <BoardTokensSection boardId={board.id} role={board.role} />
            <DetailsSection board={board} />
            {/* Somebody on the board through a shared folder leaves the folder, not the board. */}
            {!board.viaFolder && (
              <LeaveOrDeleteSection board={board} onGone={onGone} />
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-3">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function NameSection({
  board,
  onChanged,
}: {
  board: BoardDetails
  onChanged: () => Promise<void>
}) {
  const t = useT()
  const [name, setName] = useState(board.name)
  const { pending, error, run } = useAction()

  if (!atLeast(board.role, 'editor')) {
    return (
      <Section title={t.boards.name}>
        <p className="text-sm">{board.name}</p>
      </Section>
    )
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await renameBoard(board.id, name.trim())
      await onChanged()
    })
  }

  const unchanged = name.trim() === board.name || name.trim() === ''
  return (
    <form onSubmit={submit} className="grid gap-3">
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field
            label={t.boards.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            autoComplete="off"
          />
        </div>
        <Button type="submit" variant="outline" disabled={pending || unchanged}>
          {t.common.save}
        </Button>
      </div>
    </form>
  )
}

function MembersSection({
  board,
  onChanged,
}: {
  board: BoardDetails
  onChanged: () => Promise<void>
}) {
  const t = useT()
  const account = useAccount()
  const { pending, error, run } = useAction()
  // The member about to be made an owner as well, while being asked.
  const [transfer, setTransfer] = useState<Member | null>(null)
  const owner = board.role === 'owner'

  return (
    <Section title={t.boards.settings.people}>
      {error && <Alert variant="destructive">{error}</Alert>}
      <ul aria-label={t.boards.settings.people} className="grid gap-1">
        {board.members.map((member) => (
          <li
            key={member.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 py-1"
          >
            <span
              aria-hidden="true"
              className="relative flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-semibold text-secondary-foreground"
            >
              {initials(member.name)}
              <AvatarPicture src={member.picture} />
            </span>
            <span className="min-w-0 flex-1 basis-36">
              <span className="block truncate text-sm font-medium">
                {member.name}
                {member.id === account.id && (
                  <span className="font-normal text-muted-foreground">
                    {' '}
                    {t.boards.settings.you}
                  </span>
                )}
              </span>
              {member.email && (
                <span className="block truncate text-xs text-muted-foreground">
                  {member.email}
                </span>
              )}
            </span>
            {member.viaFolder ? (
              <span className="ml-auto flex items-center gap-1">
                <span className="text-sm text-muted-foreground">
                  {t.boards.settings.throughFolder(
                    t.roles[member.role],
                    member.viaFolder.name,
                  )}
                </span>
                {owner && (
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    aria-label={t.boards.settings.makeOwnerNamed(member.name)}
                    onClick={() => setTransfer(member)}
                  >
                    {t.boards.settings.makeOwner}
                  </Button>
                )}
              </span>
            ) : owner && member.id !== account.id ? (
              <MemberControls
                member={member}
                disabled={pending}
                onRole={(role) =>
                  void run(async () => {
                    await changeMemberRole(board.id, member.id, role)
                    await onChanged()
                  })
                }
                onRemove={() =>
                  void run(async () => {
                    await removeMember(board.id, member.id)
                    await onChanged()
                  })
                }
                onMakeOwner={
                  member.role === 'owner'
                    ? undefined
                    : () => setTransfer(member)
                }
              />
            ) : (
              <span className="text-sm text-muted-foreground">
                {t.roles[member.role]}
              </span>
            )}
          </li>
        ))}
      </ul>
      {owner && (
        <AddMemberForm
          target={{ board: board.id }}
          add={(email, role) => addMember(board.id, email, role)}
          onChanged={onChanged}
        />
      )}
      {transfer && (
        <div
          role="group"
          aria-label={t.boards.settings.transferQuestion(transfer.name)}
          // On a small screen the question can appear below what is visible.
          ref={(node) => node?.scrollIntoView?.({ block: 'nearest' })}
          className="grid gap-3 rounded-lg border p-3"
        >
          <p className="text-sm">
            {t.boards.settings.transferExplained(transfer.name, board.name)}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setTransfer(null)}>
              {t.common.cancel}
            </Button>
            <Button
              size="sm"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  await transferBoard(board.id, transfer.id)
                  setTransfer(null)
                  await onChanged()
                })
              }
            >
              {t.boards.settings.makeOwner}
            </Button>
          </div>
        </div>
      )}
    </Section>
  )
}

export function MemberControls({
  member,
  disabled,
  onRole,
  onRemove,
  onMakeOwner,
}: {
  member: Member
  disabled: boolean
  onRole: (role: AssignableRole) => void
  onRemove: () => void
  /** Left out where nobody can be made the owner, as in a shared folder. */
  onMakeOwner?: () => void
}) {
  const t = useT()
  return (
    // On a narrow screen the controls go below the name.
    <div className="ml-auto flex items-center gap-1">
      <Select
        aria-label={t.boards.settings.roleOf(member.name)}
        value={member.role}
        disabled={disabled}
        onChange={(event) => onRole(event.target.value as AssignableRole)}
      >
        {/* An owner's role is shown; choosing editor or viewer takes the owner role away. */}
        {(member.role === 'owner'
          ? ['owner' as const, ...ASSIGNABLE]
          : ASSIGNABLE
        ).map((role) => (
          <option key={role} value={role} disabled={role === 'owner'}>
            {t.roles[role]}
          </option>
        ))}
      </Select>
      {onMakeOwner && (
        <Button
          variant="ghost"
          size="sm"
          disabled={disabled}
          aria-label={t.boards.settings.makeOwnerNamed(member.name)}
          onClick={onMakeOwner}
        >
          {t.boards.settings.makeOwner}
        </Button>
      )}
      <Button
        variant="ghost"
        size="sm"
        disabled={disabled}
        aria-label={t.boards.settings.removeNamed(member.name)}
        onClick={onRemove}
      >
        {t.common.remove}
      </Button>
    </div>
  )
}

/** Adds a person by email address, with suggestions of registered people: to a board, or to a shared folder. */
export function AddMemberForm({
  target,
  add,
  onChanged,
}: {
  target: MemberTarget
  add: (email: string, role: AssignableRole) => Promise<unknown>
  onChanged: () => Promise<void>
}) {
  const t = useT()
  const [email, setEmail] = useState('')
  const [role, setRole] = useState<AssignableRole>('editor')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const { pending, error, run } = useAction()
  const candidates = useMemberCandidates(target, open ? email : '')
  const listId = useId()
  const shown = open && candidates.length > 0

  function submit(event: FormEvent) {
    event.preventDefault()
    void run(async () => {
      await add(email.trim(), role)
      setEmail('')
      setOpen(false)
      await onChanged()
    })
  }

  function choose(candidate: MemberCandidate) {
    if (candidate.member) {
      return
    }
    setEmail(candidate.email)
    setOpen(false)
    setActive(-1)
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!shown) {
      return
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      const last = candidates.length - 1
      setActive((current) =>
        event.key === 'ArrowDown'
          ? current >= last
            ? 0
            : current + 1
          : current <= 0
            ? last
            : current - 1,
      )
    } else if (event.key === 'Enter' && candidates[active]) {
      event.preventDefault()
      choose(candidates[active])
    } else if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      setOpen(false)
    }
  }

  return (
    <form onSubmit={submit} className="grid gap-3">
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="flex items-end gap-2">
        <div className="relative min-w-0 flex-1">
          <Field
            label={t.boards.settings.addPerson}
            type="email"
            placeholder={t.boards.settings.addPlaceholder(MIN_MEMBER_SEARCH)}
            value={email}
            onChange={(event) => {
              setEmail(event.target.value)
              setOpen(true)
              setActive(-1)
            }}
            onKeyDown={onKeyDown}
            onBlur={() => setOpen(false)}
            required
            autoComplete="off"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={shown}
            aria-controls={listId}
            aria-activedescendant={
              shown && active >= 0 ? `${listId}-${active}` : undefined
            }
          />
          {shown && (
            <ul
              id={listId}
              role="listbox"
              aria-label={t.boards.settings.matching}
              className="absolute inset-x-0 top-full mt-1 z-10 grid max-h-64 overflow-y-auto rounded-md border bg-popover p-1 text-popover-foreground shadow-md"
            >
              {candidates.map((candidate, index) => (
                <li
                  key={candidate.id}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={index === active}
                  aria-disabled={candidate.member || undefined}
                  // Keeps the focus in the field, so that blur does not close the list first.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(candidate)}
                  className={`flex items-center gap-2 rounded-sm px-2 py-1.5 text-sm ${
                    candidate.member
                      ? 'cursor-default text-muted-foreground'
                      : 'cursor-pointer hover:bg-accent'
                  } ${index === active ? 'bg-accent' : ''}`}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium">
                    {initials(candidate.name)}
                  </span>
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate">{candidate.name}</span>
                    <span className="truncate text-xs text-muted-foreground">
                      {candidate.email}
                    </span>
                  </span>
                  {candidate.member && (
                    <span className="shrink-0 text-xs">
                      {t.boards.settings.alreadyMember}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Select
          aria-label={t.boards.settings.newRole}
          value={role}
          onChange={(event) => setRole(event.target.value as AssignableRole)}
        >
          {ASSIGNABLE.map((option) => (
            <option key={option} value={option}>
              {t.roles[option]}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="outline" disabled={pending}>
          {t.boards.settings.add}
        </Button>
      </div>
    </form>
  )
}

/** The invite links of a board or of a shared folder, for its owner. */
export function InviteLinksSection({
  links,
  explained,
  create,
  revoke,
  onChanged,
}: {
  links: InviteLink[]
  explained: string
  create: (role: AssignableRole) => Promise<unknown>
  revoke: (link: InviteLink) => Promise<unknown>
  onChanged: () => Promise<void>
}) {
  const t = useT()
  const { pending, error, run } = useAction()

  return (
    <Section title={t.boards.settings.invites.title}>
      <p className="text-sm text-muted-foreground">{explained}</p>
      {error && <Alert variant="destructive">{error}</Alert>}
      {ASSIGNABLE.map((role) => {
        const link = links.find((candidate) => candidate.role === role)
        return link ? (
          <div key={role} className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-medium">
                {t.boards.settings.invites.linkFor(role)}
              </span>
              <span className="text-xs text-muted-foreground">
                {t.boards.settings.invites.created(formatDate(link.createdAt))}
              </span>
            </div>
            <CopyField
              label={t.boards.settings.invites.inviteLinkFor(role)}
              value={link.url}
            />
            <div>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                className="-ml-3 text-destructive hover:text-destructive"
                onClick={() =>
                  void run(async () => {
                    await revoke(link)
                    await onChanged()
                  })
                }
              >
                {t.boards.settings.invites.revoke(role)}
              </Button>
            </div>
          </div>
        ) : (
          <div key={role}>
            <Button
              variant="outline"
              size="sm"
              disabled={pending}
              onClick={() =>
                void run(async () => {
                  await create(role)
                  await onChanged()
                })
              }
            >
              {t.boards.settings.invites.create(role)}
            </Button>
          </div>
        )
      })}
    </Section>
  )
}

/** Whether the board keeps its history; only the owner switches it. */
function HistorySection({
  board,
  onChanged,
}: {
  board: BoardDetails
  onChanged: () => Promise<void>
}) {
  const t = useT()
  const { pending, error, run } = useAction()
  const on = board.history !== false

  if (board.role !== 'owner') {
    return (
      <Section title={t.boards.settings.history.title}>
        <p className="text-sm">
          {on ? t.boards.settings.history.on : t.boards.settings.history.off}
        </p>
      </Section>
    )
  }
  return (
    <Section title={t.boards.settings.history.title}>
      {error && <Alert variant="destructive">{error}</Alert>}
      <div className="flex items-start justify-between gap-6">
        <div className="grid gap-1">
          <label htmlFor="board-keeps-history" className="text-sm font-medium">
            {t.boards.settings.history.keep}
          </label>
          <p
            id="board-keeps-history-description"
            className="text-sm text-muted-foreground"
          >
            {t.boards.settings.history.hint}
          </p>
        </div>
        <Switch
          id="board-keeps-history"
          checked={on}
          disabled={pending}
          onCheckedChange={(checked) =>
            void run(async () => {
              await setBoardHistory(board.id, checked)
              await onChanged()
            })
          }
          aria-describedby="board-keeps-history-description"
        />
      </div>
    </Section>
  )
}

function DetailsSection({ board }: { board: BoardDetails }) {
  const t = useT()
  return (
    <Section title={t.boards.settings.details.title}>
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 text-sm">
        <dt className="text-muted-foreground">
          {t.boards.settings.details.created}
        </dt>
        <dd>{formatDate(board.createdAt)}</dd>
        <dt className="text-muted-foreground">
          {t.boards.settings.details.lastWorked}
        </dt>
        <dd>
          <Moment at={board.lastEditedAt} by={board.lastEditedBy} />
        </dd>
        <dt className="text-muted-foreground">
          {t.boards.settings.details.lastOpened}
        </dt>
        <dd>
          {board.lastOpenedAt ? (
            <Moment at={board.lastOpenedAt} by={board.lastOpenedBy} />
          ) : (
            t.boards.settings.details.notOpened
          )}
        </dd>
      </dl>
    </Section>
  )
}

function Moment({ at, by }: { at: string; by: Person | null }) {
  const t = useT()
  return (
    <>
      {by
        ? t.boards.settings.details.atBy(formatDateTime(at), by.name)
        : formatDateTime(at)}
    </>
  )
}

/** Owners delete the board; everybody else, and an owner while there is another, can leave it. Both ask first. */
function LeaveOrDeleteSection({
  board,
  onGone,
}: {
  board: BoardDetails
  onGone: () => void
}) {
  const t = useT()
  const account = useAccount()
  const [asking, setAsking] = useState(false)
  const { pending, error, run } = useAction()
  const owner = board.role === 'owner'
  // An owner can leave a board that has another owner.
  const canLeave =
    !owner ||
    board.members.some(
      (member) => member.role === 'owner' && member.id !== account.id,
    )
  const [deleting, setDeleting] = useState(false)

  function confirm() {
    void run(async () => {
      if (deleting) {
        await deleteBoard(board.id)
      } else {
        await removeMember(board.id, account.id)
      }
      onGone()
    })
  }

  return (
    <div className="grid gap-3 border-t pt-4">
      {error && <Alert variant="destructive">{error}</Alert>}
      {asking ? (
        <div className="grid gap-3">
          <p className="text-sm">
            {deleting
              ? t.boards.settings.deleteExplained
              : t.boards.settings.leaveExplained}
          </p>
          <div className="flex gap-2">
            <Button variant="destructive" disabled={pending} onClick={confirm}>
              {deleting ? t.boards.settings.toTrash : t.boards.settings.leave}
            </Button>
            <Button variant="ghost" onClick={() => setAsking(false)}>
              {t.common.cancel}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {canLeave && (
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                setDeleting(false)
                setAsking(true)
              }}
            >
              {t.boards.menu.leave}
            </Button>
          )}
          {owner && (
            <Button
              variant="outline"
              className="text-destructive hover:text-destructive"
              onClick={() => {
                setDeleting(true)
                setAsking(true)
              }}
            >
              {t.boards.settings.deleteBoard}
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
