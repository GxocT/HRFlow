import { useEffect, useState } from 'react'
import type { Format } from './settings'

/**
 * Parse the server's plain-text body ("87\n", "87", " 87 ") into a number.
 * Returns null for empty / non-numeric bodies (parse failure).
 */
export function parseBpmText(body: string): number | null {
  const trimmed = body.trim()
  if (trimmed === '') return null
  const value = Number(trimmed)
  return Number.isFinite(value) ? Math.round(value) : null
}

/**
 * Parse the server's JSON body ({"bpm": 87}) and read the `bpm` field.
 * A missing or non-numeric `bpm` field is a parse failure (null).
 */
export function parseBpmJson(body: string): number | null {
  try {
    const data: unknown = JSON.parse(body)
    if (typeof data !== 'object' || data === null) return null
    const raw = (data as { bpm?: unknown }).bpm
    if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
    return Math.round(raw)
  } catch {
    return null
  }
}

export interface FeedState {
  bpm: number | null
}

/**
 * Poll the HR endpoint once per second and keep the latest parsed BPM.
 * On any fetch/network/HTTP/parse error the last value is retained and
 * polling continues; no value is invented before the first success.
 */
export function useHrFeed(endpoint: string, format: Format): FeedState {
  const [bpm, setBpm] = useState<number | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined

    async function poll(): Promise<void> {
      try {
        const init =
          format === 'json'
            ? { headers: { Accept: 'application/json' } }
            : undefined
        const res = await fetch(endpoint, init)
        if (res.ok) {
          const body = await res.text()
          const value = format === 'json' ? parseBpmJson(body) : parseBpmText(body)
          if (value !== null && !cancelled) {
            setBpm(value)
          }
        }
      } catch {
        // network / server error — retain last value, keep polling
      }
      if (!cancelled) {
        timer = setTimeout(poll, 1000)
      }
    }

    void poll()
    return () => {
      cancelled = true
      if (timer !== undefined) clearTimeout(timer)
    }
  }, [endpoint, format])

  return { bpm }
}