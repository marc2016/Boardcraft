import { useEffect, useState } from 'react'
import { mdiArrowLeft } from '@mdi/js'
import { Link, useParams } from 'react-router'

import { useAccount, useAuth } from '@/auth/AuthContext'
import { Icon } from '@/components/Icon'
import { Alert } from '@/components/ui/alert'
import { useT } from '@/i18n/LanguageContext'
import { ApiError, fetchAccountDetails, type AccountDetails } from '@/lib/api'
import { describeError } from '@/lib/errors'
import { formatDate, formatDateTime } from '@/lib/format'

import { signInWays } from './accountWays'
import { Badge } from './adminParts'
import NotFoundPage from './NotFoundPage'
import { SettingsSection } from './settings/SettingsSection'

interface Loaded {
  id: string
  details?: AccountDetails
  missing?: boolean
  error?: string
}

/**
 * One account for administrators: its data, the boards it owns with their names
 * and counts only, and its recent sign-ins. Everybody else sees the page for an
 * unknown address.
 */
export default function AdminAccountPage() {
  const own = useAccount()
  const { oidc } = useAuth()
  const t = useT()
  const { accountId = '' } = useParams()
  const [loaded, setLoaded] = useState<Loaded | null>(null)

  useEffect(() => {
    if (!own.admin) {
      return
    }
    const controller = new AbortController()
    fetchAccountDetails(accountId, controller.signal)
      .then((details) => setLoaded({ id: accountId, details }))
      .catch((failure: unknown) => {
        if (controller.signal.aborted) {
          return
        }
        setLoaded(
          failure instanceof ApiError && failure.status === 404
            ? { id: accountId, missing: true }
            : { id: accountId, error: describeError(failure) },
        )
      })
    return () => controller.abort()
  }, [accountId, own.admin])

  // What was loaded for another account is not shown while this one loads.
  const current = loaded?.id === accountId ? loaded : null
  const details = current?.details ?? null
  const missing = current?.missing === true
  const error = current?.error ?? null

  if (!own.admin || missing) {
    return <NotFoundPage />
  }
  const account = details?.account
  const words = t.admin.account
  return (
    <div className="flex w-full flex-col gap-6 px-1 py-4 md:px-6 md:py-8">
      <Link
        to="/admin/accounts"
        className="flex w-fit items-center gap-1 rounded-sm text-sm text-muted-foreground underline-offset-4 hover:underline focus-ring"
      >
        <Icon path={mdiArrowLeft} className="size-4" />
        {t.admin.sections.backToAccounts}
      </Link>
      {error && <Alert variant="destructive">{error}</Alert>}
      {account && details && (
        <>
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h1 className="text-2xl font-semibold tracking-tight">
                {account.name}
              </h1>
              {account.admin && <Badge>{t.admin.accounts.administrator}</Badge>}
              {account.disabled && (
                <Badge muted>{t.admin.accounts.disabled}</Badge>
              )}
            </div>
            <p className="break-all text-muted-foreground">{account.email}</p>
          </div>
          <SettingsSection title={words.data}>
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <dt className="text-muted-foreground">
                {t.admin.accounts.signIn}
              </dt>
              <dd>
                {signInWays(t, account, oidc?.name).join(', ') ||
                  t.admin.accounts.none}
              </dd>
              <dt className="text-muted-foreground">
                {t.admin.accounts.emailConfirmed}
              </dt>
              <dd>{account.emailConfirmed ? t.common.yes : t.common.no}</dd>
              <dt className="text-muted-foreground">
                {t.admin.accounts.created}
              </dt>
              <dd>{formatDate(account.createdAt)}</dd>
              <dt className="text-muted-foreground">
                {t.admin.accounts.lastSignIn}
              </dt>
              <dd>
                {account.lastSignInAt
                  ? formatDateTime(account.lastSignInAt)
                  : t.admin.accounts.never}
              </dd>
              <dt className="text-muted-foreground">
                {t.admin.accounts.sessions}
              </dt>
              <dd>{account.sessions ?? 0}</dd>
            </dl>
          </SettingsSection>
          <SettingsSection
            title={words.boards}
            description={words.boardsExplained}
          >
            {details.boards.length === 0 ? (
              <p className="text-sm text-muted-foreground">{words.noBoards}</p>
            ) : (
              <ul aria-label={words.boards} className="flex flex-col">
                {details.boards.map((board, index) => (
                  <li
                    key={index}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b py-2 text-sm last:border-b-0"
                  >
                    <span className="flex items-center gap-2">
                      <span className="font-medium">{board.name}</span>
                      {board.inBin && <Badge muted>{words.inBin}</Badge>}
                    </span>
                    <span className="text-muted-foreground">
                      {words.boardCounts(
                        board.elements,
                        board.members,
                        formatDate(board.lastEditedAt),
                      )}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SettingsSection>
          <SettingsSection
            title={words.signIns}
            description={words.signInsExplained}
          >
            {details.signIns.length === 0 ? (
              <p className="text-sm text-muted-foreground">{words.noSignIns}</p>
            ) : (
              <ul aria-label={words.signIns} className="flex flex-col">
                {details.signIns.map((signIn, index) => (
                  <li
                    key={index}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 border-b py-2 text-sm last:border-b-0"
                  >
                    <span className="font-medium whitespace-nowrap">
                      {formatDateTime(signIn.at)}
                    </span>
                    <span className="text-muted-foreground">
                      {[
                        signIn.method === 'oidc' && oidc?.name
                          ? oidc.name
                          : words.methods[signIn.method],
                        signIn.device,
                      ]
                        .filter((part) => part !== '')
                        .join(' · ')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SettingsSection>
        </>
      )}
    </div>
  )
}
