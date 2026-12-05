// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useHrFeed } from './feed'

function mockFetch(impl: () => Promise<Response>) {
  vi.stubGlobal('fetch', vi.fn(impl))
}

function textResponse(body: string, ok = true): Response {
  return new Response(body, {
    status: ok ? 200 : 500,
    headers: { 'Content-Type': 'text/plain' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('useHrFeed status', () => {
  it('starts waiting and goes live on first success', async () => {
    vi.useFakeTimers()
    mockFetch(async () => textResponse('87\n'))
    const { result } = renderHook(() => useHrFeed('http://x/bpm', 'text'))
    expect(result.current.status).toBe('waiting')
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current.status).toBe('live')
    expect(result.current.bpm).toBe(87)
  })

  it('goes stale when a poll fails after a success, and recovers to live', async () => {
    vi.useFakeTimers()
    let fail = false
    mockFetch(async () => (fail ? textResponse('', false) : textResponse('87\n')))
    const { result } = renderHook(() => useHrFeed('http://x/bpm', 'text'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current.status).toBe('live')

    fail = true
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(result.current.status).toBe('stale')
    expect(result.current.bpm).toBe(87) // retained

    fail = false
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(result.current.status).toBe('live')
  })

  it('stays waiting when the first polls fail (no value invented)', async () => {
    vi.useFakeTimers()
    mockFetch(async () => textResponse('', false))
    const { result } = renderHook(() => useHrFeed('http://x/bpm', 'text'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000)
    })
    expect(result.current.status).toBe('waiting')
    expect(result.current.bpm).toBeNull()
  })

  it('marks stale on a parse failure with a retained value', async () => {
    vi.useFakeTimers()
    let body = '87\n'
    mockFetch(async () => textResponse(body))
    const { result } = renderHook(() => useHrFeed('http://x/bpm', 'text'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(result.current.status).toBe('live')

    body = 'garbage'
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000)
    })
    expect(result.current.status).toBe('stale')
    expect(result.current.bpm).toBe(87)
  })
})

describe('useHrFeed poll timeout', () => {
  // Real timers: AbortSignal.timeout is native and not faked by vi timers.
  it('aborts a hung poll, retains the value, and marks stale', async () => {
    vi.useRealTimers()
    let hang = false
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit): Promise<Response> => {
        if (!hang) return Promise.resolve(textResponse('87\n'))
        // Never resolves on its own; only rejects when the signal aborts.
        return new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal
          if (!signal) throw new Error('fetch called without an abort signal')
          if (signal.aborted) reject(signal.reason)
          else signal.addEventListener('abort', () => reject(signal.reason), { once: true })
        })
      },
    )
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useHrFeed('http://x/bpm', 'text', true, 30))
    await act(async () => {
      await Promise.resolve()
    })
    expect(result.current.status).toBe('live')
    expect(result.current.bpm).toBe(87)

    hang = true
    // Wait past the next scheduled poll (1s) plus the 30ms timeout.
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 1100))
    })
    expect(result.current.status).toBe('stale')
    expect(result.current.bpm).toBe(87) // retained, not cleared

    // The aborted poll passed an abort signal to fetch.
    expect(fetchMock.mock.calls.every(([, init]) => (init as RequestInit).signal != null)).toBe(true)
  })

  it('stays waiting when the first poll hangs before any value', async () => {
    vi.useRealTimers()
    const fetchMock = vi.fn(
      (_url: string, init?: RequestInit): Promise<Response> =>
        new Promise<Response>((_resolve, reject) => {
          const signal = init?.signal
          if (!signal) throw new Error('fetch called without an abort signal')
          signal.addEventListener('abort', () => reject(signal.reason), { once: true })
        }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const { result } = renderHook(() => useHrFeed('http://x/bpm', 'text', true, 30))
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 120))
    })
    expect(result.current.status).toBe('waiting')
    expect(result.current.bpm).toBeNull()
  })
})