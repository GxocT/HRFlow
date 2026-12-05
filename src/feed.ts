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
  status: FeedStatus
}

/** waiting: no value yet; live: last poll ok; stale: value retained, latest poll failed. */
export type FeedStatus = 'waiting' | 'live' | 'stale'

/**
 * Poll timeout (ms): a request that has not completed within this window is
 * aborted and treated as a failed poll, so a stalled server cannot freeze the
 * loop. Comfortably above the 1s cadence. AbortSignal.timeout is Chrome 103+,
 * safe on OBS Chromium 127.
 */
export const FETCH_TIMEOUT_MS = 4000

/**
 * Poll the HR endpoint once per second and keep the latest parsed BPM.
 * On any fetch/network/HTTP/parse error (including an aborted hung request)
 * the last value is retained and polling continues; no value is invented
 * before the first success.
 * Status tracks feed health: waiting -> live on first success,
 * stale when a poll fails while a value is retained, live again on recovery.
 */
export function useHrFeed(
  endpoint: string,
  format: Format,
  enabled = true,
  timeoutMs = FETCH_TIMEOUT_MS,
): FeedState {
  const [bpm, setBpm] = useState<number | null>(null)
  const [status, setStatus] = useState<FeedStatus>('waiting')

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    let hasValue = false

    async function poll(): Promise<void> {
      let ok = false
      try {
        const init: RequestInit = {
          // Abort a hung request so a stalled server cannot freeze polling.
          signal: AbortSignal.timeout(timeoutMs),
          ...(format === 'json' ? { headers: { Accept: 'application/json' } } : {}),
        }
        const res = await fetch(endpoint, init)
        if (res.ok) {
          const body = await res.text()
          const value = format === 'json' ? parseBpmJson(body) : parseBpmText(body)
          if (value !== null) {
            ok = true
            hasValue = true
            if (!cancelled) {
              setBpm(value)
              setStatus('live')
            }
          }
        }
      } catch {
        // network / server error / aborted timeout — retain last value, keep polling
      }
      if (!ok && !cancelled) {
        setStatus(hasValue ? 'stale' : 'waiting')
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

  return { bpm, status }
}

/**
 * Demo feed: cycles 95..105..95 with a 200ms tick, step 1.
 * Used to exercise digit-width stability across the 100 boundary.
 * Always calls hooks unconditionally; inactive when `active` is false.
 */
export function useDemoFeed(active: boolean): FeedState {
  const [bpm, setBpm] = useState<number | null>(null)

  useEffect(() => {
    if (!active) return
    let value = 95
    let dir = 1
    setBpm(value)
    const id = setInterval(() => {
      value += dir
      if (value >= 105) dir = -1
      else if (value <= 95) dir = 1
      setBpm(value)
    }, 200)
    return () => clearInterval(id)
  }, [active])

  return { bpm, status: active ? 'live' : 'waiting' }
}