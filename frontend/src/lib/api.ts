/**
 * Everything the web app asks the server. All calls go through `request`, which
 * speaks JSON, repeats the CSRF token from its cookie in a header and turns
 * error answers into an `ApiError`.
 */

/** Build information reported by the backend (`GET /api/info`). */
export interface AppInfo {
  name: string
  version: string
  commit: string
}

export interface Account {
  id: string
  email: string
  name: string
  admin: boolean
  hasPassword: boolean
  oidcConnected: boolean
  /** The address of the profile picture, or null without one. */
  picture: string | null
  /** The language the person chose, or null to follow the browser; missing from a server before #15. */
  language?: string | null
}

/** Who is signed in, if anyone, and which optional parts this instance offers. */
export interface Session {
  account: Account | null
  registrationOpen: boolean
  oidc: { name: string } | null
  emailDelivery: boolean
  /** Whether this instance keeps uploaded images, so that they can be put on boards. */
  images: boolean
  /** Whether videos of YouTube and Vimeo may be put on boards and played; missing from older servers. */
  videos?: boolean
  /** The largest video file editors may upload, in bytes; 0 or missing means no uploads. */
  videoUploadLimit?: number
  /** Whether boards can be imported from Miro; missing from older servers, which cannot. */
  miroImport?: boolean
}

export interface Passkey {
  id: string
  name: string
  createdAt: string
  lastUsedAt: string | null
}

export interface AccountRow {
  id: string
  email: string
  name: string
  admin: boolean
  /** An administrator has disabled the account: it cannot sign in. */
  disabled: boolean
  hasPassword: boolean
  passkeys: number
  oidcConnected: boolean
  emailConfirmed: boolean
  /** How many boards the account owns, the ones in its trash included. */
  ownedBoards: number
  createdAt: string
  lastSignInAt: string | null
  /** How many sessions the account has that have not ended; missing from a server before #53. */
  sessions?: number
}

export interface ResetLink {
  url: string
  expiresAt: string
}

/** An answer of the server that is not a success, or no answer at all. */
export class ApiError extends Error {
  /** The HTTP status, or 0 when the server could not be reached. */
  readonly status: number
  /** The server's machine-readable reason, for example `invalid_credentials`. */
  readonly code: string
  readonly retryAfterSeconds?: number

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfterSeconds?: number,
  ) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.retryAfterSeconds = retryAfterSeconds
  }
}

/** The code of an `ApiError` that stands for "no usable answer from the server". */
export const UNREACHABLE = 'unreachable'

const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'

let signedOutListener: (() => void) | undefined

/**
 * Registers who is told when the server answers that nobody is signed in, which
 * happens when a session has ended elsewhere.
 */
export function onSignedOut(listener: (() => void) | undefined) {
  signedOutListener = listener
}

function csrfToken(): string | undefined {
  const cookie = document.cookie
    .split('; ')
    .find((entry) => entry.startsWith(`${CSRF_COOKIE}=`))
  return cookie
    ? decodeURIComponent(cookie.slice(CSRF_COOKIE.length + 1))
    : undefined
}

type RequestOptions = {
  body?: unknown
  /** Sent as it is, with its own type, in place of a JSON body. */
  raw?: Blob
  signal?: AbortSignal
}

async function request<T>(
  method: string,
  path: string,
  { body, raw, signal }: RequestOptions = {},
): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  if (method !== 'GET') {
    if (csrfToken() === undefined) {
      // The answer to this request sets the token cookie.
      await request<Session>('GET', '/api/session', { signal })
    }
    const token = csrfToken()
    if (token !== undefined) {
      headers[CSRF_HEADER] = token
    }
    if (raw !== undefined) {
      headers['Content-Type'] = raw.type || 'application/octet-stream'
    } else if (body !== undefined) {
      headers['Content-Type'] = 'application/json'
    }
  }

  let response: Response
  try {
    response = await fetch(path, {
      method,
      headers,
      body: raw ?? (body === undefined ? undefined : JSON.stringify(body)),
      credentials: 'same-origin',
      signal,
    })
  } catch (error) {
    if (signal?.aborted) {
      throw error
    }
    throw new ApiError(0, UNREACHABLE, 'Server not reachable.')
  }

  if (!response.ok) {
    const error = await errorOf(response)
    if (error.status === 401 && error.code === 'not_signed_in') {
      signedOutListener?.()
    }
    throw error
  }
  if (response.status === 204 || response.status === 202) {
    return undefined as T
  }
  return (await response.json()) as T
}

async function errorOf(response: Response): Promise<ApiError> {
  try {
    const answer = (await response.json()) as {
      code?: unknown
      message?: unknown
      retryAfterSeconds?: unknown
    }
    if (typeof answer.code === 'string') {
      return new ApiError(
        response.status,
        answer.code,
        typeof answer.message === 'string' ? answer.message : '',
        typeof answer.retryAfterSeconds === 'number'
          ? answer.retryAfterSeconds
          : undefined,
      )
    }
  } catch {
    // Not an answer of Boardcraft's server, for example an error page of the part in front of it.
  }
  return response.status >= 500
    ? new ApiError(response.status, UNREACHABLE, 'Server not reachable.')
    : new ApiError(
        response.status,
        'unexpected',
        `Unexpected response ${response.status}.`,
      )
}

// ---- Before signing in -----------------------------------------------------------

export function fetchAppInfo(signal?: AbortSignal) {
  return request<AppInfo>('GET', '/api/info', { signal })
}

export function fetchSession(signal?: AbortSignal) {
  return request<Session>('GET', '/api/session', { signal })
}

export function register(input: {
  email: string
  name: string
  password: string
  /** The language the web app shows, kept with the new account. */
  language?: string
}) {
  return request<{ account: Account | null; confirmationRequired: boolean }>(
    'POST',
    '/api/auth/register',
    { body: input },
  )
}

/** First step of registering with a passkey: checks the details, answers with the options for the browser. */
export function fetchPasskeyRegistrationOptions(input: {
  email: string
  name: string
  language?: string
}) {
  return request<unknown>('POST', '/api/auth/register/passkey/options', {
    body: input,
  })
}

/** Second step of registering with a passkey: creates the account with the passkey the browser made. */
export function registerWithPasskey(name: string, credential: unknown) {
  return request<{ account: Account | null; confirmationRequired: boolean }>(
    'POST',
    '/api/auth/register/passkey',
    { body: { name, credential } },
  )
}

export function signIn(input: { email: string; password: string }) {
  return request<{ account: Account }>('POST', '/api/auth/sign-in', {
    body: input,
  })
}

export function signOut() {
  return request<void>('POST', '/api/auth/sign-out')
}

/** The options the browser needs to ask for a passkey. */
export function fetchPasskeySignInOptions() {
  return request<unknown>('POST', '/api/auth/passkey/options')
}

export function signInWithPasskey(credential: unknown) {
  return request<{ account: Account }>('POST', '/api/auth/passkey/sign-in', {
    body: credential,
  })
}

export function requestEmailConfirmation(email: string) {
  return request<void>('POST', '/api/auth/email-confirmation/request', {
    body: { email },
  })
}

export function confirmEmail(token: string) {
  return request<void>('POST', '/api/auth/email-confirmation/confirm', {
    body: { token },
  })
}

export function requestPasswordReset(email: string) {
  return request<void>('POST', '/api/auth/password-reset/request', {
    body: { email },
  })
}

export function resetPassword(token: string, password: string) {
  return request<void>('POST', '/api/auth/password-reset/confirm', {
    body: { token, password },
  })
}

/** Opening this address in the browser starts the sign-in at the OIDC provider. */
export const OIDC_START = '/api/auth/oidc/start'

// ---- The own account -------------------------------------------------------------

/** Keeps the language with the account; null follows the browser. */
export function setAccountLanguage(language: string | null) {
  return request<Account>('PUT', '/api/account/language', {
    body: { language },
  })
}

export function renameAccount(name: string) {
  return request<Account>('PATCH', '/api/account', { body: { name } })
}

export function changeEmail(email: string, currentPassword: string) {
  return request<{ account: Account; confirmationRequired: boolean }>(
    'POST',
    '/api/account/email',
    { body: { email, currentPassword } },
  )
}

export function changePassword(currentPassword: string, newPassword: string) {
  return request<Account>('POST', '/api/account/password', {
    body: { currentPassword, newPassword },
  })
}

/** Removes the password; refused while it is the only way to sign in. */
export function removePassword(currentPassword: string) {
  return request<Account>('POST', '/api/account/password/remove', {
    body: { currentPassword },
  })
}

/** What deleting the own account would do to the boards it owns. */
export interface OwnDeletion {
  handedOver: number
  deleted: number
  lastAdministrator: boolean
}

export function fetchOwnDeletion(signal?: AbortSignal) {
  return request<OwnDeletion>('GET', '/api/account/deletion', { signal })
}

/** Deletes the own account; `email` is the address typed to confirm. */
export function deleteOwnAccount(email: string) {
  return request<void>('POST', '/api/account/delete', { body: { email } })
}

/** An app connected through OAuth, such as Claude. */
export interface ConnectedApp {
  id: string
  name: string
  /** Whether the name is tied to the app's domain, or only declared by the app itself. */
  checked: boolean
  scopes: string[]
  createdAt: string
  lastUsedAt: string
}

/** A personal access token, without its secret. */
export interface AccessToken {
  id: string
  name: string
  scope: string
  createdAt: string
  expiresAt: string | null
  lastUsedAt: string | null
  /** The one board the token is limited to; missing or null for a token of every board. */
  boardId?: string | null
  boardName?: string | null
}

export interface Assistants {
  enabled: boolean
  /** The address of the MCP server. */
  address: string
  /** Whether the public API is on; missing from a server before it. */
  api?: boolean
  /** The address of the public API; its Swagger page is below it, at /docs. */
  apiAddress?: string
  apps: ConnectedApp[]
  tokens: AccessToken[]
}

export function fetchAssistants(signal?: AbortSignal) {
  return request<Assistants>('GET', '/api/account/assistants', { signal })
}

export function createAccessToken(input: {
  name: string
  access: 'read' | 'write'
  days: number | null
}) {
  return request<{ token: string; tokens: AccessToken[] }>(
    'POST',
    '/api/account/assistants/tokens',
    { body: input },
  )
}

export function revokeAccessToken(id: string) {
  return request<void>(
    'DELETE',
    `/api/account/assistants/tokens/${encodeURIComponent(id)}`,
  )
}

/** A token that reaches one board only, as the board's settings list it. */
export interface BoardToken {
  id: string
  name: string
  scope: string
  createdAt: string
  expiresAt: string | null
  lastUsedAt: string | null
  accountId: string
  accountName: string
}

export interface BoardTokens {
  /** Whether the public API is on. */
  api: boolean
  /** Whether the MCP server is on. */
  mcp: boolean
  /** The address of the public API. */
  address: string
  /** Whether the list holds everybody's tokens, as owners see it. */
  all: boolean
  tokens: BoardToken[]
}

export function fetchBoardTokens(boardId: string, signal?: AbortSignal) {
  return request<BoardTokens>(
    'GET',
    `/api/boards/${encodeURIComponent(boardId)}/tokens`,
    { signal },
  )
}

export function createBoardToken(
  boardId: string,
  input: { name: string; access: 'read' | 'write'; days: number | null },
) {
  return request<{ token: string; overview: BoardTokens }>(
    'POST',
    `/api/boards/${encodeURIComponent(boardId)}/tokens`,
    { body: input },
  )
}

export function revokeBoardToken(boardId: string, id: string) {
  return request<void>(
    'DELETE',
    `/api/boards/${encodeURIComponent(boardId)}/tokens/${encodeURIComponent(id)}`,
  )
}

export function disconnectApp(id: string) {
  return request<void>(
    'DELETE',
    `/api/account/assistants/apps/${encodeURIComponent(id)}`,
  )
}

/** What an app asks for when it wants to connect. */
export interface ConnectRequest {
  id: string
  clientName: string
  clientChecked: boolean
  clientId: string
  returnsTo: string
  scopes: string[]
}

export function fetchConnectRequest(id: string, signal?: AbortSignal) {
  return request<ConnectRequest>(
    'GET',
    `/api/oauth/requests/${encodeURIComponent(id)}`,
    { signal },
  )
}

export function decideConnectRequest(id: string, allow: boolean) {
  return request<{ redirect: string }>(
    'POST',
    `/api/oauth/requests/${encodeURIComponent(id)}`,
    { body: { allow } },
  )
}

export function fetchPasskeys(signal?: AbortSignal) {
  return request<Passkey[]>('GET', '/api/account/passkeys', { signal })
}

export function fetchPasskeyCreationOptions() {
  return request<unknown>('POST', '/api/account/passkeys/options')
}

export function addPasskey(name: string, credential: unknown) {
  return request<Passkey>('POST', '/api/account/passkeys', {
    body: { name, credential },
  })
}

export function removePasskey(id: string) {
  return request<void>(
    'DELETE',
    `/api/account/passkeys/${encodeURIComponent(id)}`,
  )
}

/** Prepares connecting the OIDC provider; the answer is the address to open next. */
export function startConnectingOidc() {
  return request<{ location: string }>('POST', '/api/account/oidc/link')
}

export function disconnectOidc() {
  return request<Account>('DELETE', '/api/account/oidc')
}

// ---- Administration ---------------------------------------------------------------

/** One page of the accounts that match, how many match and how many there are at all. */
export interface AccountPage {
  accounts: AccountRow[]
  total: number
  all: number
}

/** What the account list asks the server for. */
export interface AccountQuery {
  query?: string
  filter?: string
  order?: string
  offset?: number
  limit?: number
}

export function fetchAccounts(search: AccountQuery = {}, signal?: AbortSignal) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value))
    }
  }
  const query = params.toString()
  return request<AccountPage>(
    'GET',
    `/api/admin/accounts${query === '' ? '' : `?${query}`}`,
    { signal },
  )
}

/** A board an account owns, as its page in the administration shows it: name and counts only. */
export interface OwnedBoard {
  name: string
  elements: number
  members: number
  lastEditedAt: string
  inBin: boolean
}

export type SignInMethod = 'password' | 'passkey' | 'oidc' | 'registration'

export interface AccountSignIn {
  at: string
  method: SignInMethod
  /** Browser and system, such as "Firefox on Linux"; may be empty. */
  device: string
}

export interface AccountDetails {
  account: AccountRow
  boards: OwnedBoard[]
  signIns: AccountSignIn[]
}

export function fetchAccountDetails(accountId: string, signal?: AbortSignal) {
  return request<AccountDetails>(
    'GET',
    `/api/admin/accounts/${encodeURIComponent(accountId)}`,
    { signal },
  )
}

/** One server instance as the cockpit shows it: counts only, nobody named. */
export interface ServerInstance {
  id: string
  name: string
  version: string
  startedAt: string
  lastSeen: string
  /** False once it has not reported for 30 seconds. */
  reachable: boolean
  connections: number
  people: number
  guests: number
  boards: number
  heapUsed: number
  /** -1 when the JVM sets no maximum. */
  heapMax: number
  poolActive: number | null
  poolMax: number | null
}

/** The load of all instances together in one minute. */
export interface LoadSample {
  at: string
  connections: number
  people: number
  boards: number
}

/** How the server instances are doing (#95). */
export interface Cockpit {
  now: string
  /** The instance that answered. */
  answeredBy: string
  totals: {
    people: number
    guests: number
    connections: number
    boards: number
    accounts: number
  }
  instances: ServerInstance[]
  /** The last hour, a minute at a time, the oldest first. */
  history: LoadSample[]
}

export function fetchCockpit(signal?: AbortSignal) {
  return request<Cockpit>('GET', '/api/admin/cockpit', { signal })
}

/** One thing an administrator did. Names are as they were at the time. */
export interface AdminLogEntry {
  id: number
  at: string
  actorId: string | null
  actorName: string
  action:
    | 'disabled'
    | 'enabled'
    | 'made_admin'
    | 'removed_admin'
    | 'reset_link'
    | 'deleted'
    | 'settings'
    | 'signed_out'
    | 'created'
    | 'edited'
    | 'passkey_removed'
    | 'oidc_disconnected'
  targetId: string | null
  targetName: string | null
  details: Record<string, unknown>
}

/** The log, newest first: entries older than `before` (an id), or the newest. */
export function fetchAdminLog(before?: number, signal?: AbortSignal) {
  return request<AdminLogEntry[]>(
    'GET',
    `/api/admin/log?limit=50${before === undefined ? '' : `&before=${before}`}`,
    { signal },
  )
}

/** A new account; the link to choose a password only when it was not emailed. */
export interface CreatedAccount {
  account: AccountRow
  emailed: boolean
  link: ResetLink | null
}

/** Creates an account for somebody and invites them, also while registration is closed. */
export function createAccount(email: string, name: string, language: string) {
  return request<CreatedAccount>('POST', '/api/admin/accounts', {
    body: { email, name, language },
  })
}

export function createPasswordResetLink(accountId: string) {
  return request<ResetLink>(
    'POST',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/password-reset-link`,
  )
}

export function setAccountDisabled(accountId: string, disabled: boolean) {
  return request<AccountRow>(
    'PUT',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/disabled`,
    { body: { disabled } },
  )
}

export function setAccountAdmin(accountId: string, admin: boolean) {
  return request<AccountRow>(
    'PUT',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/admin`,
    { body: { admin } },
  )
}

/** Ends every session of another account, so that it has to sign in again everywhere. */
/** A change of another account; a field left out stays as it is. */
export interface AccountEdit {
  name?: string
  email?: string
  /** Only true has an effect: it marks the address as confirmed. */
  emailConfirmed?: boolean
}

export function editAccount(accountId: string, edit: AccountEdit) {
  return request<AccountRow>(
    'PATCH',
    `/api/admin/accounts/${encodeURIComponent(accountId)}`,
    { body: edit },
  )
}

export function fetchAccountPasskeys(accountId: string, signal?: AbortSignal) {
  return request<Passkey[]>(
    'GET',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/passkeys`,
    { signal },
  )
}

export function removeAccountPasskey(accountId: string, passkeyId: string) {
  return request<AccountRow>(
    'DELETE',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/passkeys/${encodeURIComponent(passkeyId)}`,
  )
}

export function disconnectAccountOidc(accountId: string) {
  return request<AccountRow>(
    'DELETE',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/oidc`,
  )
}

export function signOutAccount(accountId: string) {
  return request<AccountRow>(
    'POST',
    `/api/admin/accounts/${encodeURIComponent(accountId)}/sign-out`,
  )
}

/** What happens to the boards an account owns when it is deleted. */
export type OwnedBoardsChoice = 'transfer' | 'delete'

/** Deletes an account. The choice is needed when the account owns boards. */
export function deleteAccount(accountId: string, boards?: OwnedBoardsChoice) {
  return request<void>(
    'DELETE',
    `/api/admin/accounts/${encodeURIComponent(accountId)}${boards ? `?boards=${boards}` : ''}`,
  )
}

/** The settings an administrator changes while the instance runs. */
export interface InstanceSettings {
  registrationOpen: boolean
  /** The side of a new sticky note, in board units. */
  noteSize: number
  /** Missing from a server before videos. */
  videosEnabled?: boolean
  /** The largest video file editors may upload, in megabytes; 0 switches uploads off. Missing before uploads. */
  videoUploadMb?: number
  /** Whether boards keep a history of their changes; missing from a server before it. */
  boardHistory?: boolean
  /** Whether AI assistants may reach boards through the MCP server; missing from a server before it. */
  mcpEnabled?: boolean
  /** Whether scripts may reach boards through the public API; missing from a server before it. */
  apiEnabled?: boolean
  /** Whether owners may let guests onto boards through guest links; missing from a server before it. */
  guestLinks?: boolean
  /** Whether people may import boards from Miro; missing from a server before it. */
  miroImport?: boolean
  /** Whether a Miro app is configured, so that people can connect Miro; never changed here. */
  miroConnect?: boolean
  /** Disposable email domains an administrator added to the list; missing from a server before it. */
  blockedEmailDomains?: string[]
  /** Domains allowed although the list calls them disposable; missing from a server before it. */
  allowedEmailDomains?: string[]
  /** How many domains the list of disposable email domains holds; never changed here. */
  listedEmailDomains?: number
}

export function fetchInstanceSettings(signal?: AbortSignal) {
  return request<InstanceSettings>('GET', '/api/admin/settings', {
    signal,
  })
}

/** Changes the settings named; the others stay as they are. */
export function updateInstanceSettings(settings: Partial<InstanceSettings>) {
  return request<InstanceSettings>('PUT', '/api/admin/settings', {
    body: settings,
  })
}

// ---- Boards --------------------------------------------------------------------

export type Role = 'owner' | 'editor' | 'viewer'

/** A role that can be given to somebody. */
export type AssignableRole = Exclude<Role, 'owner'>

/** Somebody named in connection with a board. */
export interface Person {
  id: string
  name: string
}

/** A board as the signed-in member sees it. */
export interface Board {
  id: string
  name: string
  /** What the signed-in person is on this board. */
  role: Role
  owner: Person
  /** The person's own folder the board is filed in, or null for the top level. */
  folderId: string | null
  memberCount: number
  createdAt: string
  lastEditedAt: string
  lastEditedBy: Person | null
  lastOpenedByMeAt: string | null
  background: BoardBackground
  /** Changes with every new preview picture; null while the board has none. */
  previewVersion: number | null
  /** The template the person published from this board, or null. */
  templateId: string | null
  /** The shared folder the person is a member through, or null; missing from an older server. */
  viaFolder?: string | null
}

/** What lies behind the elements of a board. */
export type BoardBackground = 'grid' | 'plain'

export interface Folder {
  id: string
  name: string
  /** The folder it lies in, or null at the top level. */
  parentId: string | null
  /** Who owns a folder somebody shared with the person; null or missing for their own folders. */
  owner?: Person | null
  /** How many people an own folder is shared with; missing from an older server. */
  sharedWith?: number
  /** How a folder somebody else shared is shared with the person; null or missing for their own folders. */
  role?: AssignableRole | null
  /** How many boards the person filed in it; missing where the server does not count them. */
  boards?: number | null
}

/** Everything the overview shows, in one answer. */
export interface Overview {
  boards: Board[]
  folders: Folder[]
}

/** The views of the overview, which the server answers a page at a time. */
export type BoardView = 'all' | 'folder' | 'recent' | 'shared'

/** What the overview asks the server for: one page of a view, searched in the names. */
export interface BoardQuery {
  view: BoardView
  /** The folder of the view "folder". */
  folder?: string
  query?: string
  offset?: number
  limit?: number
}

/** One page of the boards of a view, and how many the view holds. */
export interface BoardPage {
  boards: Board[]
  total: number
}

/** The folders the overview shows, each with its boards counted, and how many boards the person has. */
export interface FolderList {
  folders: Folder[]
  boards: number
}

export interface TrashedBoard {
  id: string
  name: string
  deletedAt: string
  /** When the board is deleted for good. */
  purgeAt: string
}

export interface Member {
  id: string
  name: string
  /** Only the owner of the board learns the addresses. */
  email: string | null
  role: Role
  /** The address of their profile picture, or null without one. */
  picture?: string | null
  /** The shared folder they are a member through, or null for a membership of their own. */
  viaFolder?: { id: string; name: string } | null
}

/** The owner of a folder (role owner) or a person it is shared with. */
export interface FolderMember {
  id: string
  name: string
  /** Only the owner of the folder learns the addresses. */
  email: string | null
  role: Role
  picture?: string | null
}

export interface InviteLink {
  id: string
  role: AssignableRole
  url: string
  createdAt: string
}

/** What the settings dialog of a board shows. */
export interface BoardDetails extends Board {
  lastOpenedAt: string | null
  lastOpenedBy: Person | null
  members: Member[]
  /** Null for everybody but the owner. */
  inviteLinks: InviteLink[] | null
  /** The side of a new sticky note on this instance; missing from an older server. */
  noteSize?: number
  /** Whether the board keeps a history of its changes; missing from an older server. */
  history?: boolean
  /** Whether the instance keeps board history at all; missing from an older server. */
  historyAvailable?: boolean
}

/** What an invite link stands for, and what the person already is on that board or folder. */
export interface Invitation {
  /** A link to a shared folder, or to a board; missing from an older server, which knows boards only. */
  kind?: 'board' | 'folder'
  boardId: string
  boardName: string
  folderId?: string | null
  folderName?: string | null
  ownerName: string
  role: AssignableRole
  currentRole: Role | null
}

export function fetchOverview(signal?: AbortSignal) {
  return request<Overview>('GET', '/api/boards', { signal })
}

export function fetchBoardPage(search: BoardQuery, signal?: AbortSignal) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(search)) {
    if (value !== undefined && value !== '') {
      params.set(key, String(value))
    }
  }
  return request<BoardPage>('GET', `/api/boards?${params.toString()}`, {
    signal,
  })
}

export function fetchFolders(signal?: AbortSignal) {
  return request<FolderList>('GET', '/api/folders', { signal })
}

export function createBoard(name: string, folderId: string | null) {
  return request<Board>('POST', '/api/boards', { body: { name, folderId } })
}

export function fetchBoard(id: string, signal?: AbortSignal) {
  return request<BoardDetails>('GET', `/api/boards/${id}`, { signal })
}

/** An element as the history of a board holds it. */
export interface HistoryElement {
  id: string
  type: string
  z: number
  data: Record<string, unknown>
  /** Only in a step that deleted it. */
  deleted?: true
}

/** One change in the history of a board. `gap` holds the whole board after history was off. */
export interface HistoryStep {
  seq: number
  kind: 'change' | 'gap'
  /** Null for a guest's note or a removed account. */
  by: string | null
  /** The name of the guest who made the change through a guest link; missing for others. */
  guest?: string | null
  at: string
  elements: HistoryElement[]
}

/** The whole board after the step `seq`. */
export interface HistoryFrame {
  seq: number
  at: string
  elements: HistoryElement[]
}

/** What the history of a board covers; `first` is null while it is empty. */
export interface HistoryRange {
  first: number | null
  firstAt: string | null
  last: number | null
  lastAt: string | null
  /** Names by account id. */
  people: Record<string, string>
}

export interface HistoryPage {
  frame: HistoryFrame
  steps: HistoryStep[]
}

export function fetchHistory(boardId: string, signal?: AbortSignal) {
  return request<HistoryRange>('GET', `/api/boards/${boardId}/history`, {
    signal,
  })
}

/** The frame at or before `from` and the steps after it up to `to`, at most 1 000. */
export function fetchHistorySteps(
  boardId: string,
  from: number,
  to: number,
  signal?: AbortSignal,
) {
  return request<HistoryPage>(
    'GET',
    `/api/boards/${boardId}/history/steps?from=${from}&to=${to}`,
    { signal },
  )
}

/** Switches the board's history; only its owner may. */
export function setBoardHistory(boardId: string, on: boolean) {
  return request<{ on: boolean }>('PUT', `/api/boards/${boardId}/history`, {
    body: { on },
  })
}

export function renameBoard(id: string, name: string) {
  return request<Board>('PATCH', `/api/boards/${id}`, { body: { name } })
}

export function changeBoardBackground(id: string, background: BoardBackground) {
  return request<Board>('PATCH', `/api/boards/${id}`, { body: { background } })
}

/** Where the preview picture of a board is. */
export function boardPreviewUrl(board: Pick<Board, 'id' | 'previewVersion'>) {
  return `/api/boards/${board.id}/preview?v=${board.previewVersion}`
}

/** Stores a picture of the board for its tile in the overview. */
export function uploadBoardPreview(id: string, image: Blob) {
  return request<void>('PUT', `/api/boards/${id}/preview`, { raw: image })
}

/** An image uploaded for a board, as the server found it. */
export interface UploadedImage {
  id: string
  contentType: string
  width: number
  height: number
}

/** Uploads an image file for a board; the server decides from its bytes what it is. */
export function uploadBoardImage(boardId: string, file: Blob) {
  return request<UploadedImage>('POST', `/api/boards/${boardId}/images`, {
    raw: file,
  })
}

/** Copies images of other boards to this one, for pasted elements; the new id of each, by its old id. */
export function copyBoardImages(boardId: string, images: readonly string[]) {
  return request<{ images: Record<string, string> }>(
    'POST',
    `/api/boards/${boardId}/images/copies`,
    { body: { images } },
  )
}

/** A video as the server found it from a link: what a video element is made of. */
export interface ResolvedVideo {
  provider: 'youtube' | 'vimeo'
  video: string
  hash: string | null
  start: number
  title: string
  /** The preview picture, kept as an image of the board, or null. */
  image: string | null
  width: number | null
  height: number | null
}

/** Asks the server to turn a link into a video of the board, with its title and preview picture. */
export function resolveBoardVideo(boardId: string, url: string) {
  return request<ResolvedVideo>('POST', `/api/boards/${boardId}/videos`, {
    body: { url },
  })
}

/** What a link card shows, as the server read it from the page (#390). */
export interface ResolvedLink {
  url: string
  title: string
  description: string
  site: string
  /** The preview picture, kept as an image of the board, or null. */
  image: string | null
  /** The site's icon as a small PNG data address, or null. */
  favicon: string | null
}

/** Asks the server to read a web page for a link card of the board. */
export function resolveBoardLink(boardId: string, url: string) {
  return request<ResolvedLink>('POST', `/api/boards/${boardId}/links`, {
    body: { url },
  })
}

/** A video file as the server took it. */
export interface UploadedVideo {
  id: string
  contentType: string
  size: number
}

/**
 * Uploads a video file for a board, telling `onProgress` the share sent so
 * far, from 0 to 1. Uses XMLHttpRequest, because fetch does not report the
 * progress of an upload.
 */
export async function uploadBoardVideoFile(
  boardId: string,
  file: Blob,
  onProgress: (share: number) => void = () => {},
  signal?: AbortSignal,
): Promise<UploadedVideo> {
  if (csrfToken() === undefined) {
    await request<Session>('GET', '/api/session', { signal })
  }
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('POST', `/api/boards/${boardId}/video-files`)
    xhr.setRequestHeader('Accept', 'application/json')
    xhr.setRequestHeader(
      'Content-Type',
      file.type || 'application/octet-stream',
    )
    const token = csrfToken()
    if (token !== undefined) {
      xhr.setRequestHeader(CSRF_HEADER, token)
    }
    xhr.withCredentials = true
    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(event.loaded / event.total)
      }
    }
    xhr.onload = () => {
      const response = new Response(xhr.responseText || null, {
        status: xhr.status,
        headers: { 'Content-Type': 'application/json' },
      })
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress(1)
        resolve(JSON.parse(xhr.responseText) as UploadedVideo)
      } else {
        void errorOf(response).then(reject)
      }
    }
    xhr.onerror = () =>
      reject(new ApiError(0, UNREACHABLE, 'Server not reachable.'))
    xhr.onabort = () => reject(new DOMException('Aborted', 'AbortError'))
    signal?.addEventListener('abort', () => xhr.abort())
    xhr.send(file)
  })
}

/** Copies video files of other boards to this one, for pasted elements; the new id of each, by its old id. */
export function copyBoardVideoFiles(
  boardId: string,
  videos: readonly string[],
) {
  return request<{ videos: Record<string, string> }>(
    'POST',
    `/api/boards/${boardId}/video-files/copies`,
    { body: { videos } },
  )
}

/** Files a board in one of the person's folders, or at the top level for null. */
export function fileBoard(id: string, folderId: string | null) {
  return request<Board>('PUT', `/api/boards/${id}/folder`, {
    body: { folderId },
  })
}

/** Tells the server that the person has the board in front of them. */
export function reportBoardOpened(id: string) {
  return request<void>('POST', `/api/boards/${id}/opened`)
}

/** Makes a copy of the board that belongs to the person alone. */
export function duplicateBoard(id: string) {
  return request<Board>('POST', `/api/boards/${id}/duplicate`)
}

/** Moves a board to the trash of its owner. */
export function deleteBoard(id: string) {
  return request<void>('DELETE', `/api/boards/${id}`)
}

export function fetchTrash(signal?: AbortSignal) {
  return request<TrashedBoard[]>('GET', '/api/boards/trash', { signal })
}

export function restoreBoard(id: string) {
  return request<Board>('POST', `/api/boards/${id}/restore`)
}

export function deleteBoardForGood(id: string) {
  return request<void>('DELETE', `/api/boards/trash/${id}`)
}

/** Where the board can be downloaded as a file that can be imported again. */
export function boardFileAddress(boardId: string) {
  return `/api/boards/${boardId}/export`
}

/** A new board from a file exported from Boardcraft, and how many of its elements were left out. */
export function importBoard(file: File) {
  return request<{ board: Board; skipped: number }>(
    'POST',
    '/api/boards/import',
    { raw: new Blob([file], { type: 'application/zip' }) },
  )
}

/** Whether the import from Miro is on, whether Miro can be connected, and whether the person is connected. */
export interface MiroStatus {
  enabled: boolean
  oauth: boolean
  connected: boolean
}

export function fetchMiroStatus(signal?: AbortSignal) {
  return request<MiroStatus>('GET', '/api/miro', { signal })
}

/** Where the browser goes to connect Miro; it comes back to the overview with `?miro=connected`. */
export const MIRO_CONNECT = '/api/miro/connect'

/** An import from Miro as it runs and ends. `skipped` counts the Miro items left out, by their Miro type. */
export interface MiroImport {
  id: string
  state: 'RUNNING' | 'DONE' | 'FAILED'
  phase: 'READING' | 'PICTURES' | 'SAVING'
  done: number
  total: number
  board: string | null
  name: string | null
  imported: number
  skipped: Record<string, number>
  error: string | null
}

/** Starts importing a Miro board, with a token or, without one, the access of a connected Miro. */
export function startMiroImport(link: string, token?: string) {
  return request<MiroImport>('POST', '/api/miro/imports', {
    body: token ? { link, token } : { link },
  })
}

export function fetchMiroImport(id: string, signal?: AbortSignal) {
  return request<MiroImport>('GET', `/api/miro/imports/${id}`, { signal })
}

/** Which buttons a person keeps in the toolbar of boards; null for the default bar. */
export async function fetchToolbarLayout() {
  return (
    (await request<{ order: string[]; hidden: string[] } | undefined>(
      'GET',
      '/api/account/toolbar',
    )) ?? null
  )
}

export function saveToolbarLayout(layout: {
  order: string[]
  hidden: string[]
}) {
  return request<{ order: string[]; hidden: string[] }>(
    'PUT',
    '/api/account/toolbar',
    { body: layout },
  )
}

export function resetToolbarLayout() {
  return request<void>('DELETE', '/api/account/toolbar')
}

/** Sets the profile picture, already cropped to a square. */
export function setProfilePicture(picture: Blob) {
  return request<Account>('PUT', '/api/account/picture', { raw: picture })
}

export function removeProfilePicture() {
  return request<Account>('DELETE', '/api/account/picture')
}

export function addMember(
  boardId: string,
  email: string,
  role: AssignableRole,
) {
  return request<Member>('POST', `/api/boards/${boardId}/members`, {
    body: { email, role },
  })
}

/** A registered person the owner may add to a board. */
export type MemberCandidate = {
  id: string
  name: string
  email: string
  /** Whether they are on the board already. */
  member: boolean
}

/** The shortest search that suggests people; the server agrees. */
export const MIN_MEMBER_SEARCH = 3

/** Where people are added: a board or a folder. */
export type MemberTarget = { board: string } | { folder: string }

export function fetchMemberCandidates(
  target: string | MemberTarget,
  query: string,
  signal?: AbortSignal,
) {
  const path =
    typeof target === 'string'
      ? `/api/boards/${target}`
      : 'board' in target
        ? `/api/boards/${target.board}`
        : `/api/folders/${target.folder}`
  return request<MemberCandidate[]>(
    'GET',
    `${path}/member-candidates?query=${encodeURIComponent(query)}`,
    { signal },
  )
}

export function changeMemberRole(
  boardId: string,
  memberId: string,
  role: AssignableRole,
) {
  return request<Member>(
    'PATCH',
    `/api/boards/${boardId}/members/${memberId}`,
    { body: { role } },
  )
}

/** Makes another member an owner as well; the caller stays owner. */
export function transferBoard(boardId: string, accountId: string) {
  return request<BoardDetails>('PUT', `/api/boards/${boardId}/owner`, {
    body: { accountId },
  })
}

/** Removes a member; with the person's own id, leaves the board. */
export function removeMember(boardId: string, memberId: string) {
  return request<void>('DELETE', `/api/boards/${boardId}/members/${memberId}`)
}

/** The invite link of a board for a role; a new one if there is none yet. */
export function createInviteLink(boardId: string, role: AssignableRole) {
  return request<InviteLink>('POST', `/api/boards/${boardId}/invite-links`, {
    body: { role },
  })
}

export function revokeInviteLink(boardId: string, linkId: string) {
  return request<void>(
    'DELETE',
    `/api/boards/${boardId}/invite-links/${linkId}`,
  )
}

export function fetchInvitation(token: string, signal?: AbortSignal) {
  return request<Invitation>(
    'GET',
    `/api/invitations/${encodeURIComponent(token)}`,
    { signal },
  )
}

export function acceptInvitation(token: string) {
  return request<{
    boardId: string | null
    folderId?: string | null
    role: Role
  }>('POST', `/api/invitations/${encodeURIComponent(token)}/accept`)
}

/** The invite links of a shared folder, for its owner. */
export function fetchFolderInviteLinks(folderId: string, signal?: AbortSignal) {
  return request<InviteLink[]>('GET', `/api/folders/${folderId}/invite-links`, {
    signal,
  })
}

/** The invite link of a folder for a role; a new one if there is none yet. */
export function createFolderInviteLink(folderId: string, role: AssignableRole) {
  return request<InviteLink>('POST', `/api/folders/${folderId}/invite-links`, {
    body: { role },
  })
}

export function revokeFolderInviteLink(folderId: string, linkId: string) {
  return request<void>(
    'DELETE',
    `/api/folders/${folderId}/invite-links/${linkId}`,
  )
}

/** Creates a folder at the top level, or inside another one. */
export function createFolder(name: string, parentId: string | null = null) {
  return request<Folder>('POST', '/api/folders', { body: { name, parentId } })
}

/** Moves a folder, with all that is in it, into another folder or to the top level for null. */
export function moveFolder(id: string, parentId: string | null) {
  return request<Folder>('PUT', `/api/folders/${id}/parent`, {
    body: { parentId },
  })
}

export function renameFolder(id: string, name: string) {
  return request<Folder>('PATCH', `/api/folders/${id}`, { body: { name } })
}

/** The owner of a folder and the people it is shared with, the owner first. */
export function fetchFolderMembers(id: string, signal?: AbortSignal) {
  return request<FolderMember[]>('GET', `/api/folders/${id}/members`, {
    signal,
  })
}

/** Shares a folder: the person becomes a member of the boards in it. */
export function addFolderMember(
  id: string,
  email: string,
  role: AssignableRole,
) {
  return request<FolderMember>('POST', `/api/folders/${id}/members`, {
    body: { email, role },
  })
}

export function changeFolderMemberRole(
  id: string,
  memberId: string,
  role: AssignableRole,
) {
  return request<FolderMember>(
    'PATCH',
    `/api/folders/${id}/members/${memberId}`,
    { body: { role } },
  )
}

/** Stops sharing a folder with somebody; with the person's own id, leaves the folder. */
export function removeFolderMember(id: string, memberId: string) {
  return request<void>('DELETE', `/api/folders/${id}/members/${memberId}`)
}

/** Deletes a folder. The boards and folders in it move one level up. */
export function deleteFolder(id: string) {
  return request<void>('DELETE', `/api/folders/${id}`)
}

// ---- Templates -----------------------------------------------------------------

/** A snapshot of a board that every user of the instance can start a board from. */
export interface Template {
  id: string
  name: string
  description: string
  /** Null when the author's account was deleted. */
  author: Person | null
  /** Whether the signed-in person published it. */
  mine: boolean
  /** The board it was published from; only the author learns it, and null once it is gone. */
  sourceBoardId: string | null
  publishedAt: string
  updatedAt: string
  /** Changes with every new picture; null while the template has none. */
  previewVersion: number | null
  /** Null while nobody has rated it. */
  average: number | null
  ratingCount: number
  /** The signed-in person's own rating, or null. */
  myStars: number | null
}

export function fetchTemplates(signal?: AbortSignal) {
  return request<Template[]>('GET', '/api/templates', { signal })
}

/** Where the picture of a template is. */
export function templatePreviewUrl(
  template: Pick<Template, 'id' | 'previewVersion'>,
) {
  return `/api/templates/${template.id}/preview?v=${template.previewVersion}`
}

export function publishTemplate(
  boardId: string,
  name: string,
  description: string,
) {
  return request<Template>('POST', '/api/templates', {
    body: { boardId, name, description },
  })
}

export function changeTemplate(id: string, name: string, description: string) {
  return request<Template>('PATCH', `/api/templates/${id}`, {
    body: { name, description },
  })
}

/** Takes a new snapshot of the board the template was published from. */
export function updateTemplate(id: string) {
  return request<Template>('PUT', `/api/templates/${id}/snapshot`)
}

export function removeTemplate(id: string) {
  return request<void>('DELETE', `/api/templates/${id}`)
}

/** Starts a board of the person's own from the template. */
export function startFromTemplate(id: string, name: string) {
  return request<Board>('POST', `/api/templates/${id}/boards`, {
    body: { name },
  })
}

export function rateTemplate(id: string, stars: number) {
  return request<Template>('PUT', `/api/templates/${id}/rating`, {
    body: { stars },
  })
}

export function unrateTemplate(id: string) {
  return request<Template>('DELETE', `/api/templates/${id}/rating`)
}

// ---- Note inboxes, for guests without an account ------------------------------------

/** An open note inbox as a guest sees it: the board's name and the inbox label, nothing more. */
export interface GuestInbox {
  board: string
  label: string
}

export function fetchGuestInbox(token: string, signal?: AbortSignal) {
  return request<GuestInbox>(
    'GET',
    `/api/guest/inboxes/${encodeURIComponent(token)}`,
    { signal },
  )
}

export function sendGuestNote(
  token: string,
  note: { text: string; color: string; name?: string; device: string },
) {
  return request<void>(
    'POST',
    `/api/guest/inboxes/${encodeURIComponent(token)}/notes`,
    { body: note },
  )
}

// ---- Guest links (#13) ------------------------------------------------------------

/** How long a guest link works. */
export type GuestLinkLifetime = '1d' | '7d' | '30d' | 'none'

export interface BoardGuest {
  id: string
  name: string
  joinedAt: string
  lastSeenAt: string
}

export interface GuestLink {
  id: string
  role: AssignableRole
  url: string
  createdAt: string
  /** Null for a link that works until it is revoked. */
  endsAt: string | null
  guests: BoardGuest[]
}

export interface GuestLinks {
  /** Whether an administrator switched guest links on. */
  available: boolean
  links: GuestLink[]
}

/** The guest links of a board and their guests, for its owner. */
export function fetchGuestLinks(boardId: string, signal?: AbortSignal) {
  return request<GuestLinks>('GET', `/api/boards/${boardId}/guest-links`, {
    signal,
  })
}

export function createGuestLink(
  boardId: string,
  role: AssignableRole,
  lifetime: GuestLinkLifetime,
) {
  return request<GuestLink>('POST', `/api/boards/${boardId}/guest-links`, {
    body: { role, lifetime },
  })
}

export function revokeGuestLink(boardId: string, linkId: string) {
  return request<void>('DELETE', `/api/boards/${boardId}/guest-links/${linkId}`)
}

export function removeBoardGuest(boardId: string, guestId: string) {
  return request<void>('DELETE', `/api/boards/${boardId}/guests/${guestId}`)
}

/** What the page of a guest link shows before joining. */
export interface GuestLinkInfo {
  boardName: string
  role: AssignableRole
  endsAt: string | null
  /** The name this browser joined under, if it did. */
  guestName: string | null
  /** The signed-in person who opens the link, who may join with the account instead (#307). */
  account: { name: string; currentRole: Role | null } | null
}

/** What a guest's browser needs to open the board. */
export interface GuestBoard {
  id: string
  name: string
  background: BoardBackground
  role: AssignableRole
  guestName: string
  noteSize: number
  videos: boolean
}

function guestPath(token: string) {
  return `/api/guest/boards/${encodeURIComponent(token)}`
}

export function fetchGuestLink(token: string, signal?: AbortSignal) {
  return request<GuestLinkInfo>('GET', guestPath(token), { signal })
}

export function joinAsGuest(token: string, name: string) {
  return request<GuestBoard>('POST', `${guestPath(token)}/join`, {
    body: { name },
  })
}

/** Joins with the account instead of as a guest: the person becomes a member with the link's role. */
export function joinGuestLinkWithAccount(token: string) {
  return request<{ boardId: string; role: Role }>(
    'POST',
    `${guestPath(token)}/join-account`,
  )
}

export function fetchGuestBoard(token: string, signal?: AbortSignal) {
  return request<GuestBoard>('GET', `${guestPath(token)}/board`, { signal })
}

/** Where a guest's browser loads an image of the board. */
export function guestImageAddress(token: string, imageId: string) {
  return `${guestPath(token)}/images/${encodeURIComponent(imageId)}`
}

// ---- The AI assistant on a board (#143) -----------------------------------------------

/** What the board screen needs to show the assistant's button and panel. */
export interface AssistantAvailability {
  /** Whether a request can be sent. */
  available: boolean
  /** Whether the assistant may change the board for this person. */
  write: boolean
  /** Whether this person can make it available by storing a key in the board settings. */
  setUp: boolean
  /** The provider that gets the board's content; null for a server of one's own. */
  provider: string | null
  /** The address of a server of one's own. */
  address: string | null
  /** Whether pictures can go with a request; missing from a server before them. */
  images?: boolean
  /** Whether the server keeps the person's conversation; missing from a server before that. */
  kept?: boolean
  /** Whether a request can be spoken (#329); missing from a server before that. */
  voice?: boolean
}

/** One request to the assistant, with what the person looks at. */
export interface AssistantAsk {
  /** An id made here; the changes of the request carry it. */
  request: string
  text: string
  selection: readonly string[]
  /** The part of the board in sight, in board units, from its top left corner. */
  view: { x: number; y: number; w: number; h: number }
  /** What the request before changed; left out where the server keeps the conversation and knows. */
  lastChanged?: readonly string[]
  history?: readonly { role: 'user' | 'assistant'; text: string }[]
  /** This tab on the board's connection, for what brings people to its view. */
  connection?: string
  /** Pictures that go with the request, in base64. */
  images?: readonly string[]
  /** Which of the requests to tap this is; the server adds how to answer it. */
  kind?: string
  /** The other boards the person allowed in this conversation, as the server signed them. */
  grants?: readonly string[]
  /** Whether this is the request from before, going on after the person allowed a board. */
  continues?: boolean
  /** The assistant turn whose question this request answers (#359). */
  answering?: string
}

/** What the server tells while a request runs. */
export type AssistantEvent =
  | {
      event: 'step'
      tool: string
      count: number
      kinds: Record<string, number>
      failed: boolean
    }
  | { event: 'text'; delta: string }
  | { event: 'confirm'; count: number; token: string; ids: string[] }
  | {
      /** The assistant wants to reach another board; the request ended with the question. */
      event: 'grant'
      board: string
      name: string
      mode: 'read' | 'write'
      token: string
    }
  | {
      /** Another board the request created or copied to; a new one comes with its grant. */
      event: 'board'
      id: string
      name: string
      did: 'created' | 'copied_to'
      token?: string
    }
  | {
      event: 'question'
      question: string
      options: { label: string; description?: string }[]
      recommended?: number
      multiple: boolean
    }
  | { event: 'done'; request: string; stopped: boolean }
  | { event: 'error'; code: string }

/**
 * Cuts a stream of server-sent events into its events. Returns what takes the
 * next piece of text; lines that are comments keep the connection open and are skipped.
 */
export function eventReader(
  onEvent: (name: string, data: string) => void,
): (chunk: string) => void {
  let rest = ''
  let name = ''
  let data: string[] = []
  return (chunk) => {
    rest += chunk
    const lines = rest.split(/\r\n|\n|\r/)
    rest = lines.pop() ?? ''
    for (const line of lines) {
      if (line === '') {
        if (data.length > 0) {
          onEvent(name === '' ? 'message' : name, data.join('\n'))
        }
        name = ''
        data = []
      } else if (line.startsWith('event:')) {
        name = line.slice(6).trim()
      } else if (line.startsWith('data:')) {
        data.push(line.slice(5).replace(/^ /, ''))
      }
    }
  }
}

function assistantPath(boardId: string) {
  return `/api/boards/${encodeURIComponent(boardId)}/assistant`
}

export function fetchAssistant(boardId: string, signal?: AbortSignal) {
  return request<AssistantAvailability>('GET', assistantPath(boardId), {
    signal,
  })
}

/**
 * Sends a request to the assistant and reports what happens until it ends.
 * Aborting the signal stops the request. Fails with an `ApiError` when the
 * server refuses the request or the connection breaks.
 */
export async function askAssistant(
  boardId: string,
  ask: AssistantAsk,
  onEvent: (event: AssistantEvent) => void,
  signal: AbortSignal,
): Promise<void> {
  if (csrfToken() === undefined) {
    await request<Session>('GET', '/api/session', { signal })
  }
  const headers: Record<string, string> = {
    Accept: 'text/event-stream',
    'Content-Type': 'application/json',
  }
  const token = csrfToken()
  if (token !== undefined) {
    headers[CSRF_HEADER] = token
  }
  let response: Response
  try {
    response = await fetch(assistantPath(boardId), {
      method: 'POST',
      headers,
      body: JSON.stringify(ask),
      credentials: 'same-origin',
      signal,
    })
  } catch (error) {
    if (signal.aborted) {
      throw error
    }
    throw new ApiError(0, UNREACHABLE, 'Server not reachable.')
  }
  if (!response.ok || response.body === null) {
    throw await errorOf(response)
  }
  const read = eventReader((event, data) => {
    try {
      onEvent({ ...(JSON.parse(data) as object), event } as AssistantEvent)
    } catch {
      // Not an event of Boardcraft's server: skipped.
    }
  })
  const reader = response.body.getReader()
  const decoder = new TextDecoder()
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) {
        break
      }
      read(decoder.decode(value, { stream: true }))
    }
  } catch (error) {
    if (signal.aborted) {
      throw error
    }
    throw new ApiError(0, UNREACHABLE, 'Server not reachable.')
  }
}

/** The person's own conversation on the board, as the server keeps it. */
export function fetchAssistantConversation<Turn>(
  boardId: string,
  signal?: AbortSignal,
) {
  return request<{ kept: boolean; turns: Turn[] }>(
    'GET',
    `${assistantPath(boardId)}/conversation`,
    { signal },
  )
}

export function clearAssistantConversation(boardId: string) {
  return request<void>('DELETE', `${assistantPath(boardId)}/conversation`)
}

/**
 * Has a spoken request written down (#329). `wav` is the recording as
 * `toWav` made it; the answer is empty when nothing was understood.
 */
export async function transcribeForAssistant(
  boardId: string,
  wav: Blob,
  language: string,
  signal?: AbortSignal,
): Promise<string> {
  const answer = await request<{ text: string }>(
    'POST',
    `${assistantPath(boardId)}/transcription?language=${encodeURIComponent(language)}`,
    { raw: wav, signal },
  )
  return answer.text
}

/** Deletes what the assistant asked to delete, after the person said yes. */
export function confirmAssistantDeletion(
  boardId: string,
  confirmation: { request: string; token: string; ids: readonly string[] },
) {
  return request<{ deleted: number }>(
    'POST',
    `${assistantPath(boardId)}/confirm`,
    { body: confirmation },
  )
}

/** The providers a key can be stored for; `custom` is a server of one's own, for administrators. */
export type AssistantProvider =
  'anthropic' | 'gemini' | 'openai' | 'mistral' | 'openrouter' | 'custom'

/** A stored key as the settings show it: never the key itself. */
export interface AssistantKey {
  provider: AssistantProvider
  address: string | null
  model: string
  lastFour: string
}

export interface NewAssistantKey {
  provider: AssistantProvider
  key: string
  address?: string
  model?: string
}

export interface AssistantModels {
  models: string[]
  suggested: string | null
}

export interface BoardAssistantSettings {
  enabled: boolean
  personLimit: number
  boardLimit: number
  usedToday: number
  key: AssistantKey | null
  /** Whether the person is an owner. */
  canChange: boolean
  /** Whether boards may store keys of their own on this server. */
  boardKeys: boolean
  /** Whether the server can store keys at all. */
  encryption: boolean
  /** Whether the board uses the server's key while it has none of its own. */
  serverKey: boolean
}

export interface ServerAssistantSettings {
  enabled: boolean
  boardKeys: boolean
  forAllBoards: boolean
  dailyLimit: number
  encryption: boolean
  /** Whether the model of an own server reads images. */
  readsImages: boolean
  /** Whether conversations are kept on the server, each for its person only. */
  keepConversations: boolean
  key: AssistantKey | null
  month: { requests: number; inputTokens: number; outputTokens: number }
  /** The service that writes down spoken requests (#329); missing from a server before that. */
  speech?: AssistantKey | null
}

/**
 * The calls that store, change and remove a key: the same for a board and for
 * the server. `settings` is what the place shows afterwards.
 */
export interface AssistantKeyCalls<T> {
  check(key: NewAssistantKey): Promise<AssistantModels>
  store(key: NewAssistantKey): Promise<T>
  models(signal?: AbortSignal): Promise<AssistantModels>
  setModel(model: string): Promise<T>
  remove(): Promise<T>
}

function keyCalls<T>(path: string): AssistantKeyCalls<T> {
  return {
    check: (key) =>
      request<AssistantModels>('POST', `${path}/key/check`, { body: key }),
    store: (key) => request<T>('PUT', `${path}/key`, { body: key }),
    models: (signal) =>
      request<AssistantModels>('GET', `${path}/models`, { signal }),
    setModel: (model) =>
      request<T>('PUT', `${path}/model`, { body: { model } }),
    remove: () => request<T>('DELETE', `${path}/key`),
  }
}

export function fetchBoardAssistantSettings(
  boardId: string,
  signal?: AbortSignal,
) {
  return request<BoardAssistantSettings>(
    'GET',
    `${assistantPath(boardId)}/settings`,
    { signal },
  )
}

export function changeBoardAssistantSettings(
  boardId: string,
  change: Partial<
    Pick<BoardAssistantSettings, 'enabled' | 'personLimit' | 'boardLimit'>
  >,
) {
  return request<BoardAssistantSettings>(
    'PUT',
    `${assistantPath(boardId)}/settings`,
    { body: change },
  )
}

export function boardAssistantKey(boardId: string) {
  return keyCalls<BoardAssistantSettings>(assistantPath(boardId))
}

const SERVER_ASSISTANT = '/api/admin/assistant'

export function fetchServerAssistantSettings(signal?: AbortSignal) {
  return request<ServerAssistantSettings>('GET', SERVER_ASSISTANT, { signal })
}

export function changeServerAssistantSettings(
  change: Partial<
    Pick<
      ServerAssistantSettings,
      | 'enabled'
      | 'boardKeys'
      | 'forAllBoards'
      | 'dailyLimit'
      | 'readsImages'
      | 'keepConversations'
    >
  >,
) {
  return request<ServerAssistantSettings>('PUT', SERVER_ASSISTANT, {
    body: change,
  })
}

/** Stores the server's speech service, after the server tried it. */
export function storeServerSpeech(key: NewAssistantKey) {
  return request<ServerAssistantSettings>('PUT', `${SERVER_ASSISTANT}/speech`, {
    body: key,
  })
}

export function removeServerSpeech() {
  return request<ServerAssistantSettings>(
    'DELETE',
    `${SERVER_ASSISTANT}/speech`,
  )
}

export function serverAssistantKey() {
  return keyCalls<ServerAssistantSettings>(SERVER_ASSISTANT)
}
