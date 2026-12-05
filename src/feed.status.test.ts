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