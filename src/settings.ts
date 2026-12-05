export type Format = 'text' | 'json'

export interface Settings {
  endpoint: string
  format: Format
}

export const DEFAULT_ENDPOINT = 'http://127.0.0.1:62151/bpm'

const STORAGE_KEY = 'hr-widget-settings'

/**
 * Resolve settings for this load.
 * Precedence: query parameter `?server=...` > persisted value > default.
 * Degrades to in-memory defaults when storage is unavailable.
 */
export function loadSettings(): Settings {
  let stored: Partial<Settings> = {}
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (typeof parsed === 'object' && parsed !== null) {
        stored = parsed as Partial<Settings>
      }
    }
  } catch {
    // storage unavailable or corrupt — fall through to defaults
  }

  const query = new URLSearchParams(window.location.search)
  const queryServer = query.get('server')
  const endpoint =
    queryServer && queryServer.trim() !== ''
      ? queryServer.trim()
      : typeof stored.endpoint === 'string' && stored.endpoint.trim() !== ''
        ? stored.endpoint.trim()
        : DEFAULT_ENDPOINT

  const format: Format = stored.format === 'json' ? 'json' : 'text'

  return { endpoint, format }
}

/** Persist settings; no-op when storage is unavailable. */
export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings))
  } catch {
    // storage unavailable — settings stay in memory for this session
  }
}

/**
 * Endpoint validity predicate: a syntactically parseable URL.
 * Kept as the single source of truth for settings validation.
 */
export function isValidEndpoint(value: string): boolean {
  try {
    // eslint-disable-next-line no-new
    new URL(value)
    return true
  } catch {
    return false
  }
}