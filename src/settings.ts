export type Format = 'text' | 'json'

export interface Settings {
  endpoint: string
  format: Format
  /** Backdrop color as `#rrggbb`; absent = historical dark gradient. */
  backdrop?: string
  /**
   * Heartbeat animation on/off; absent or invalid = enabled, so legacy
   * stored settings keep beating.
   */
  heartbeat?: boolean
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

  // Invalid or absent stored color degrades to "unset" (historical gradient).
  const backdrop =
    typeof stored.backdrop === 'string' && isValidHexColor(stored.backdrop)
      ? normalizeHexColor(stored.backdrop)
      : undefined

  // Heartbeat defaults to enabled; anything but a stored boolean (missing,
  // null, a string, ...) degrades to the enabled default, keeping legacy
  // stored settings loadable.
  const heartbeat = typeof stored.heartbeat === 'boolean' ? stored.heartbeat : true

  return { endpoint, format, heartbeat, ...(backdrop !== undefined ? { backdrop } : {}) }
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

const HEX_COLOR_PATTERN = /^#[0-9a-f]{6}$/i

/**
 * Backdrop-color validity predicate: `#rrggbb`, case-insensitive, surrounding
 * whitespace tolerated. Single source of truth for color validation.
 */
export function isValidHexColor(value: string): boolean {
  return HEX_COLOR_PATTERN.test(value.trim())
}

/** Canonical form of a valid hex color: trimmed and lowercased. */
export function normalizeHexColor(value: string): string {
  return value.trim().toLowerCase()
}

export type Hsl = readonly [hue: number, saturation: number, lightness: number]

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

/** `#rrggbb` to HSL: hue 0-360, saturation/lightness 0-100. */
export function hexToHsl(hex: string): Hsl {
  const n = parseInt(normalizeHexColor(hex).slice(1), 16)
  const r = ((n >> 16) & 255) / 255
  const g = ((n >> 8) & 255) / 255
  const b = (n & 255) / 255
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  let hue = 0
  if (delta !== 0) {
    if (max === r) hue = ((g - b) / delta) % 6
    else if (max === g) hue = (b - r) / delta + 2
    else hue = (r - g) / delta + 4
    hue *= 60
    if (hue < 0) hue += 360
  }
  const mid = (max + min) / 2
  const lightness = mid * 100
  const saturation = delta === 0 ? 0 : (delta / (1 - Math.abs(2 * mid - 1))) * 100
  return [hue, saturation, lightness]
}

/** HSL (hue 0-360, s/l 0-100) to RGB components 0-255 (unrounded). */
export function hslToRgb(hue: number, saturation: number, lightness: number): [number, number, number] {
  const s = clamp(saturation, 0, 100) / 100
  const l = clamp(lightness, 0, 100) / 100
  const k = (n: number) => (n + hue / 30) % 12
  const f = (n: number) =>
    l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return [f(0) * 255, f(8) * 255, f(4) * 255]
}

/** HSL (hue 0-360, s/l 0-100) to `#rrggbb`. */
export function hslToHex(hue: number, saturation: number, lightness: number): string {
  const to = (v: number) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')
  const [r, g, b] = hslToRgb(hue, saturation, lightness)
  return `#${to(r)}${to(g)}${to(b)}`
}

/**
 * Derived pill backdrop from a chosen color: two-stop vertical gradient,
 * top stop = color lightness +10 points, bottom stop = -40 points (clamped
 * to 0-100), both at fixed alpha 0.78. Keeps the pill's current character
 * and readability over arbitrary video at any hue.
 */
export function derivedBackdropStops(hex: string): { top: string; bot: string } {
  const [hue, saturation, lightness] = hexToHsl(hex)
  const stop = (l: number) => {
    const [r, g, b] = hslToRgb(hue, saturation, l)
    return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0.78)`
  }
  return { top: stop(lightness + 10), bot: stop(lightness - 40) }
}

/**
 * Derived pill outline from the chosen color: same hue and saturation,
 * lightness -30 points (clamped to 0-100) — darker than the color itself
 * but lighter than the gradient's bottom stop (-40). Solid `#rrggbb`,
 * no alpha.
 */
export function derivedBorderColor(hex: string): string {
  const [hue, saturation, lightness] = hexToHsl(hex)
  return hslToHex(hue, saturation, clamp(lightness - 30, 0, 100))
}

/** Historical fixed dark gradient: fallback render when no color is stored. */
export const DEFAULT_BACKDROP_STOPS = {
  top: 'rgba(38, 38, 46, 0.78)',
  bot: 'rgba(12, 12, 16, 0.78)',
} as const