import { vi } from 'vitest'

import type { Account, Overview, Session } from '@/lib/api'

import { answerBoardPage, answerFolders } from './overviewAnswers'

/** An ordinary signed-in person, the default of every test. */
export const ADA: Account = {
  id: '0b6f8a0e-0000-4000-8000-000000000001',
  email: 'ada@example.com',
  name: 'Ada Lovelace',
  admin: false,
  hasPassword: true,
  oidcConnected: false,
  picture: null,
}

/** An administrator. */
export const GRACE: Account = {
  id: '0b6f8a0e-0000-4000-8000-000000000002',
  email: 'grace@example.com',
  name: 'Grace Hopper',
  admin: true,
  hasPassword: true,
  oidcConnected: false,
  picture: null,
}

export type Call = {
  method: string
  path: string
  body: unknown
  headers: Headers
}

/** Answers with a `Response`, with a value that is sent as JSON, or with nothing (204). */
type Handler = (call: Call) => unknown

const CSRF_TOKEN = 'test-csrf-token'

export function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

/** An error answer in the form of Boardcraft's server. */
export function refusal(
  status: number,
  code: string,
  message = '',
  retryAfterSeconds?: number,
): Response {
  return json({ code, message, retryAfterSeconds }, status)
}

/** For a handler whose request stays unanswered. */
export function never(): Promise<Response> {
  return new Promise(() => {})
}

/**
 * Stands in for Boardcraft's server in unit tests. It knows who is signed in
 * and answers the requests every page makes; a test adds what it is about.
 */
class FakeServer {
  session!: Session
  calls: Call[] = []
  private handlers = new Map<string, Handler>()
  private reachable = true

  reset() {
    this.calls = []
    this.handlers.clear()
    this.reachable = true
    this.session = {
      account: ADA,
      registrationOpen: true,
      oidc: null,
      emailDelivery: false,
      images: true,
      videos: true,
    }
    this.on('GET', '/api/session', () => {
      document.cookie = `XSRF-TOKEN=${CSRF_TOKEN}; path=/`
      return this.session
    })
    this.on('GET', '/api/info', {
      name: 'Boardcraft',
      version: '1.2.3',
      commit: 'abcdef1234567890',
    })
    this.on('POST', '/api/auth/sign-out', () => {
      this.session = { ...this.session, account: null }
    })
    this.on('GET', '/api/account/passkeys', [])
    this.on('GET', '/api/boards', { boards: [], folders: [] })
    this.on('GET', '/api/boards/trash', [])
  }

  /** Nobody is signed in. */
  signedOut(changes: Partial<Session> = {}) {
    this.session = { ...this.session, ...changes, account: null }
  }

  signedIn(account: Account, changes: Partial<Session> = {}) {
    this.session = { ...this.session, ...changes, account }
  }

  /** Makes every request fail as if there were no connection, until `online()`. */
  offline() {
    this.reachable = false
  }

  online() {
    this.reachable = true
  }

  /** Sets the answer for one kind of request: a handler, or a value sent as JSON. */
  on(method: string, path: string, answer: unknown) {
    this.handlers.set(
      `${method} ${path}`,
      typeof answer === 'function' ? (answer as Handler) : () => answer,
    )
  }

  /** The requests of one kind that have been made, oldest first. */
  requests(method: string, path: string): Call[] {
    return this.calls.filter(
      (call) => call.method === method && call.path === path,
    )
  }

  readonly fetch = async (
    input: RequestInfo | URL,
    init: RequestInit = {},
  ): Promise<Response> => {
    const path = String(input)
    const method = init.method ?? 'GET'
    const call: Call = {
      method,
      path,
      body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body,
      headers: new Headers(init.headers),
    }
    this.calls.push(call)
    if (!this.reachable) {
      throw new TypeError('Failed to fetch')
    }
    if (method !== 'GET' && call.headers.get('X-XSRF-TOKEN') !== CSRF_TOKEN) {
      return refusal(403, 'forbidden', 'CSRF token missing.')
    }
    const [bare, search = ''] = path.split('?')
    const params = new URLSearchParams(search)
    // The overview asks for pages and folders; tests set all boards at once.
    const overview = this.handlers.get('GET /api/boards')
    if (
      method === 'GET' &&
      overview &&
      ((bare === '/api/boards' && params.has('view')) ||
        (bare === '/api/folders' && !this.handlers.has('GET /api/folders')))
    ) {
      const all = await overview(call)
      if (all instanceof Response) {
        return all
      }
      const { boards, folders } = all as Overview
      return json(
        bare === '/api/folders'
          ? answerFolders(boards, folders)
          : answerBoardPage(boards, params),
      )
    }
    const handler = this.handlers.get(`${method} ${bare}`)
    if (!handler) {
      return refusal(404, 'not_found', 'Not found.')
    }
    const answer = await handler(call)
    if (answer instanceof Response) {
      return answer
    }
    return answer === undefined
      ? new Response(null, { status: 204 })
      : json(answer)
  }
}

export const server = new FakeServer()

/** Puts the fake server in the place of the browser's `fetch`, in its initial state. */
export function installFakeServer() {
  server.reset()
  vi.stubGlobal('fetch', server.fetch)
}

export function forgetCookies() {
  document.cookie = 'XSRF-TOKEN=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT'
}
