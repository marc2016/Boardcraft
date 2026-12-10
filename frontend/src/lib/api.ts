/** Build information reported by the backend (`GET /api/info`). */
export interface AppInfo {
  name: string
  version: string
  commit: string
}

export async function fetchAppInfo(signal?: AbortSignal): Promise<AppInfo> {
  const response = await fetch('/api/info', {
    headers: { Accept: 'application/json' },
    signal,
  })
  if (!response.ok) {
    throw new Error(`Unexpected response ${response.status} from /api/info`)
  }
  return (await response.json()) as AppInfo
}
