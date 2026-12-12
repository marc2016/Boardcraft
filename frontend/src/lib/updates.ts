/**
 * Finds out whether a newer build of the web app is deployed than the one that
 * runs in this tab, and loads it when the person asks for it.
 *
 * The frontend part delivers its build at /version.json, which browsers must
 * revalidate. The checker asks for it at start, every few minutes while the tab
 * is visible, when the tab comes back and when a caller asks (a board after its
 * live connection came back). It never reloads on its own.
 */

/** Which build of the web app something is. */
export interface Build {
  version: string
  commit: string
}

/** The version of a build made without release information. */
export const DEVELOPMENT_VERSION = '0.0.0-dev'

/** The build that runs in this tab. */
export const OWN_BUILD: Build = {
  version: __APP_VERSION__,
  commit: __APP_COMMIT__,
}

export function sameBuild(a: Build, b: Build): boolean {
  return a.version === b.version && a.commit === b.commit
}

export function isDevelopmentBuild(build: Build): boolean {
  return build.version === DEVELOPMENT_VERSION
}

/**
 * Whether the web app and the server run different versions, which a reload
 * cannot fix. Development builds of the web app never differ, and only the
 * versions count: two images of one version from different commits are the
 * same to people.
 */
export function versionsDiffer(own: Build, serverVersion: string): boolean {
  return !isDevelopmentBuild(own) && own.version !== serverVersion
}

/** Asks the frontend part which build it delivers now; null when that fails. */
export async function fetchDeployedBuild(): Promise<Build | null> {
  try {
    const response = await fetch('/version.json', { cache: 'no-store' })
    if (!response.ok) {
      return null
    }
    const body: unknown = await response.json()
    if (
      typeof body === 'object' &&
      body !== null &&
      'version' in body &&
      'commit' in body &&
      typeof body.version === 'string' &&
      typeof body.commit === 'string' &&
      body.version !== ''
    ) {
      return { version: body.version, commit: body.commit }
    }
    return null
  } catch {
    return null
  }
}

/**
 * Something that must be finished before the page may reload, such as the
 * changes of an open board on their way to the server.
 */
export interface ReloadGuard {
  /** Whether everything has reached the server. */
  settled(): boolean
  /** Whether it cannot reach the server at the moment. */
  offline(): boolean
  /** Calls back whenever one of the two may have changed; returns the unsubscribe. */
  subscribe(onChange: () => void): () => void
}

/** What the reload button is doing: nothing yet, waiting for changes, or waiting for the connection. */
export type ReloadState = 'idle' | 'saving' | 'offline'

export interface UpdateSnapshot {
  /** The newer build to announce; null when there is none or the notice was closed for it. */
  available: Build | null
  reload: ReloadState
}

export interface UpdateCheckerOptions {
  own: Build
  fetchBuild?: () => Promise<Build | null>
  reload?: () => void
  /** How often to check while the tab is visible. */
  checkEvery?: number
  /** How long after a check the tab's return does not cause another one. */
  minGap?: number
}

const TEN_MINUTES = 10 * 60 * 1000
const ONE_MINUTE = 60 * 1000

export class UpdateChecker {
  private readonly own: Build
  private readonly fetchBuild: () => Promise<Build | null>
  private readonly doReload: () => void
  private readonly checkEvery: number
  private readonly minGap: number

  private deployed: Build | null = null
  private dismissed: Build | null = null
  private reloadState: ReloadState = 'idle'
  private waiting = false
  private lastCheck = -Infinity
  private guards = new Map<ReloadGuard, () => void>()
  private listeners = new Set<() => void>()
  private snapshot: UpdateSnapshot = { available: null, reload: 'idle' }

  constructor(options: UpdateCheckerOptions) {
    this.own = options.own
    this.fetchBuild = options.fetchBuild ?? fetchDeployedBuild
    this.doReload = options.reload ?? (() => window.location.reload())
    this.checkEvery = options.checkEvery ?? TEN_MINUTES
    this.minGap = options.minGap ?? ONE_MINUTE
  }

  /** Whether this build looks for newer ones at all; development builds do not. */
  get enabled(): boolean {
    return !isDevelopmentBuild(this.own)
  }

  /** Starts checking: now, periodically and when the tab comes back. Returns the stop. */
  start(): () => void {
    if (!this.enabled) {
      return () => {}
    }
    void this.check()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void this.check()
      }
    }, this.checkEvery)
    const onVisibility = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - this.lastCheck >= this.minGap
      ) {
        void this.check()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }

  /** Asks which build is deployed now. A failed request changes nothing. */
  async check(): Promise<void> {
    if (!this.enabled) {
      return
    }
    this.lastCheck = Date.now()
    const build = await this.fetchBuild()
    if (build === null) {
      return
    }
    this.deployed = sameBuild(build, this.own) ? null : build
    this.publish()
  }

  /** Closes the notice for the build it announces now. */
  dismiss() {
    this.dismissed = this.deployed
    this.publish()
  }

  /** Keeps the page from reloading until the guard is settled. Returns the removal. */
  registerGuard(guard: ReloadGuard): () => void {
    const unsubscribe = guard.subscribe(() => this.evaluate())
    this.guards.set(guard, unsubscribe)
    return () => {
      this.guards.get(guard)?.()
      this.guards.delete(guard)
      this.evaluate()
    }
  }

  /** Loads the new build: at once, or as soon as every guard is settled. */
  reload() {
    this.waiting = true
    this.evaluate()
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  getSnapshot = (): UpdateSnapshot => this.snapshot

  private evaluate() {
    if (!this.waiting) {
      return
    }
    const guards = [...this.guards.keys()]
    if (guards.every((guard) => guard.settled())) {
      this.waiting = false
      this.doReload()
      return
    }
    this.reloadState = guards.some((guard) => guard.offline())
      ? 'offline'
      : 'saving'
    this.publish()
  }

  private publish() {
    const deployed = this.deployed
    const available =
      deployed !== null &&
      !(this.dismissed !== null && sameBuild(deployed, this.dismissed))
        ? deployed
        : null
    const reload = this.reloadState
    const before = this.snapshot.available
    const sameAvailable =
      available === null || before === null
        ? available === before
        : sameBuild(available, before)
    if (sameAvailable && reload === this.snapshot.reload) {
      return
    }
    this.snapshot = { available, reload }
    for (const listener of this.listeners) {
      listener()
    }
  }
}

/** The checker of this tab. */
export const updates = new UpdateChecker({ own: OWN_BUILD })
