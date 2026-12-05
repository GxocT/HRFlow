// @vitest-environment jsdom
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Widget from './Widget'

afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

function regionText(): string {
  return document.querySelector('span.visually-hidden[role="status"]')?.textContent ?? ''
}

describe('Widget live-region policy', () => {
  it('renders the pill without a live-region role (value is visual-only)', () => {
    const { container } = render(<Widget bpm={87} status="live" />)
    const pill = container.querySelector('.hr-pill')
    expect(pill?.getAttribute('role')).toBeNull()
    expect(pill?.getAttribute('aria-label')).toBeNull()
    // The only live region on the page is the hidden status region.
    const liveRegions = container.querySelectorAll('[role="status"], [aria-live]')
    expect(liveRegions).toHaveLength(1)
    expect(liveRegions[0].classList.contains('visually-hidden')).toBe(true)
  })

  it('stays silent on routine value updates', () => {
    vi.useFakeTimers()
    const { rerender } = render(<Widget bpm={87} status="live" />)
    rerender(<Widget bpm={88} status="live" />)
    rerender(<Widget bpm={89} status="live" />)
    expect(regionText()).toBe('')
  })

  it('announces the transition to stale exactly once (debounced)', async () => {
    vi.useFakeTimers()
    const { rerender } = render(<Widget bpm={87} status="live" />)
    rerender(<Widget bpm={87} status="stale" />)
    // Before the debounce elapses: nothing yet.
    expect(regionText()).toBe('')
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(regionText()).toBe('Connection lost, showing last reading')
    // Further stale ticks stay silent.
    rerender(<Widget bpm={87} status="stale" />)
    await act(async () => {
      vi.advanceTimersByTime(1000)
    })
    expect(regionText()).toBe('Connection lost, showing last reading')
  })

  it('announces recovery from stale to live', async () => {
    vi.useFakeTimers()
    const { rerender } = render(<Widget bpm={87} status="live" />)
    rerender(<Widget bpm={87} status="stale" />)
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(regionText()).toBe('Connection lost, showing last reading')
    rerender(<Widget bpm={88} status="live" />)
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    expect(regionText()).toBe('Connection restored')
  })

  it('never announces the waiting state', async () => {
    vi.useFakeTimers()
    const { rerender } = render(<Widget bpm={null} status="waiting" />)
    rerender(<Widget bpm={87} status="live" />)
    await act(async () => {
      vi.advanceTimersByTime(300)
    })
    // waiting -> live is not a meaningful failure transition: silent.
    expect(regionText()).toBe('')
  })
})
