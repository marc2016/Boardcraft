import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router'

import { Field } from '@/components/Field'
import { Logo } from '@/components/Logo'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { useT } from '@/i18n/LanguageContext'
import {
  ApiError,
  fetchGuestBoard,
  fetchGuestLink,
  joinAsGuest,
  joinGuestLinkWithAccount,
  type GuestBoard,
  type GuestLinkInfo,
} from '@/lib/api'
import { describeError } from '@/lib/errors'
import { BoardScreen } from '@/whiteboard/BoardScreen'
import { GUEST_NAME_MAX } from '@/whiteboard/model'

/** Shared with the page of a note inbox: a guest gives the same name everywhere. */
const NAME_KEY = 'boardcraft.guest.name'

type State =
  | { status: 'loading' }
  | { status: 'invalid' }
  | { status: 'ended' }
  | { status: 'full' }
  | { status: 'failed'; message: string }
  | { status: 'asking'; link: GuestLinkInfo }
  | { status: 'open'; board: GuestBoard }

/**
 * The page of a guest link (#13): anybody gives a name and is on the board,
 * live, with the role of the link. A signed-in person first chooses: join with
 * the account and become a member, or join as a guest (#307). A browser that
 * already joined through this link as a guest goes straight to the board.
 */
export default function GuestBoardPage() {
  const { token = '' } = useParams()
  const t = useT()
  const [state, setState] = useState<State>({ status: 'loading' })

  useEffect(() => {
    const controller = new AbortController()
    async function load(): Promise<State> {
      const link = await fetchGuestLink(token, controller.signal)
      if (link.guestName === null) {
        return { status: 'asking', link }
      }
      return {
        status: 'open',
        board: await fetchGuestBoard(token, controller.signal),
      }
    }
    load()
      .then((next) => {
        if (!controller.signal.aborted) {
          setState(next)
        }
      })
      .catch((failure: unknown) => {
        if (!controller.signal.aborted) {
          setState(stateOf(failure))
        }
      })
    return () => controller.abort()
  }, [token])

  if (state.status === 'open') {
    return (
      <BoardScreen
        board={state.board}
        guest={{ token, videos: state.board.videos }}
        onGone={(reason) =>
          setState({ status: reason === 'full' ? 'full' : 'ended' })
        }
      />
    )
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-md flex-col gap-6 px-5 py-8">
      <Logo className="h-8 self-start" />
      {state.status === 'loading' && (
        <p role="status" className="m-auto text-sm text-muted-foreground">
          {t.common.loading}
        </p>
      )}
      {state.status === 'invalid' && (
        <Message title={t.guests.invalid} text={t.guests.invalidHint} />
      )}
      {state.status === 'ended' && (
        <Message title={t.guests.ended} text={t.guests.endedHint} />
      )}
      {state.status === 'full' && (
        <Message title={t.guests.boardFull} text="" />
      )}
      {state.status === 'failed' && (
        <Alert variant="destructive">{state.message}</Alert>
      )}
      {state.status === 'asking' && state.link.account && (
        <Choice
          token={token}
          link={state.link}
          account={state.link.account}
          onInvalid={() => setState({ status: 'invalid' })}
          onGuest={(board) => setState({ status: 'open', board })}
        />
      )}
      {state.status === 'asking' && !state.link.account && (
        <JoinForm
          token={token}
          link={state.link}
          onJoined={(board) => setState({ status: 'open', board })}
          onInvalid={() => setState({ status: 'invalid' })}
        />
      )}
    </main>
  )
}

function stateOf(failure: unknown): State {
  if (failure instanceof ApiError && failure.status === 404) {
    return { status: 'invalid' }
  }
  if (failure instanceof ApiError && failure.status === 401) {
    // The guest of this browser was removed, or the cookie is gone.
    return { status: 'ended' }
  }
  return { status: 'failed', message: describeError(failure) }
}

function Message({ title, text }: { title: string; text: string }) {
  return (
    <div className="grid gap-2" role="alert">
      <h1 className="text-xl font-semibold">{title}</h1>
      {text && <p className="text-sm text-muted-foreground">{text}</p>}
    </div>
  )
}

/** For a signed-in person: join with the account, or as a guest after all. */
function Choice({
  token,
  link,
  account,
  onGuest,
  onInvalid,
}: {
  token: string
  link: GuestLinkInfo
  account: NonNullable<GuestLinkInfo['account']>
  onGuest: (board: GuestBoard) => void
  onInvalid: () => void
}) {
  const t = useT()
  const navigate = useNavigate()
  const [asGuest, setAsGuest] = useState(false)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  if (asGuest) {
    return (
      <JoinForm
        token={token}
        link={link}
        onJoined={onGuest}
        onInvalid={onInvalid}
      />
    )
  }

  async function joinWithAccount() {
    setPending(true)
    setProblem(null)
    try {
      const { boardId } = await joinGuestLinkWithAccount(token)
      await navigate(`/b/${boardId}`, { replace: true })
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 404) {
        onInvalid()
        return
      }
      setProblem(describeError(failure))
      setPending(false)
    }
  }

  return (
    <div className="grid gap-5">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold">{t.guests.chooseTitle}</h1>
        <p className="text-sm">{t.guests.invitedToBoard(link.boardName)}</p>
        <p className="text-sm text-muted-foreground">
          {link.role === 'editor' ? t.guests.canEdit : t.guests.canView}
        </p>
      </div>
      {problem && <Alert variant="destructive">{problem}</Alert>}
      <div className="grid gap-2">
        <Button
          type="button"
          disabled={pending}
          aria-describedby="guest-with-account"
          onClick={() => void joinWithAccount()}
        >
          {pending ? t.guests.joining : t.guests.withAccount}
        </Button>
        <p id="guest-with-account" className="text-sm text-muted-foreground">
          {account.currentRole
            ? t.guests.alreadyMember
            : t.guests.withAccountHint(account.name)}
        </p>
      </div>
      <div className="grid gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          aria-describedby="guest-as-guest"
          onClick={() => setAsGuest(true)}
        >
          {t.guests.asGuest}
        </Button>
        <p id="guest-as-guest" className="text-sm text-muted-foreground">
          {t.guests.asGuestHint}
        </p>
      </div>
    </div>
  )
}

function JoinForm({
  token,
  link,
  onJoined,
  onInvalid,
}: {
  token: string
  link: GuestLinkInfo
  onJoined: (board: GuestBoard) => void
  onInvalid: () => void
}) {
  const t = useT()
  const [name, setName] = useState(readName)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function join(event: FormEvent) {
    event.preventDefault()
    const chosen = name.trim()
    if (chosen === '') {
      setProblem(t.guests.nameMissing)
      return
    }
    setPending(true)
    setProblem(null)
    try {
      const board = await joinAsGuest(token, chosen)
      storeName(chosen)
      onJoined(board)
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 404) {
        onInvalid()
        return
      }
      setProblem(describeError(failure))
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      className="grid gap-5"
      onSubmit={(event) => void join(event)}
      noValidate
    >
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold">{t.guests.pageTitle}</h1>
        <p className="text-sm">{t.guests.invitedTo(link.boardName)}</p>
        <p className="text-sm text-muted-foreground">
          {link.role === 'editor' ? t.guests.canEdit : t.guests.canView}
        </p>
      </div>
      {problem && <Alert variant="destructive">{problem}</Alert>}
      <Field
        label={t.guests.yourName}
        hint={t.guests.nameHint}
        value={name}
        maxLength={GUEST_NAME_MAX}
        autoComplete="nickname"
        autoFocus
        onChange={(event) => setName(event.target.value)}
      />
      <Button type="submit" disabled={pending}>
        {pending ? t.guests.joining : t.guests.join}
      </Button>
    </form>
  )
}

function readName(): string {
  try {
    return localStorage.getItem(NAME_KEY) ?? ''
  } catch {
    return ''
  }
}

function storeName(name: string) {
  try {
    localStorage.setItem(NAME_KEY, name)
  } catch {
    // Without storage the name is asked again next time.
  }
}
