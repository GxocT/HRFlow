import { useEffect, useRef, useState } from 'react'
import type { FeedStatus } from './feed'

interface Props {
  bpm: number | null
  status: FeedStatus
}

/**
 * Debounced announcement text for meaningful feed-state transitions only:
 * stale ("connection lost") and recovery ("restored"). Routine value ticks
 * and the waiting state are never announced.
 */
function useFeedAnnouncement(status: FeedStatus): string {
  const prev = useRef<FeedStatus | null>(null)
  const [message, setMessage] = useState('')

  useEffect(() => {
    const before = prev.current
    prev.current = status
    let target = ''
    if (before !== null && before !== status) {
      if (status === 'stale') target = 'Connection lost, showing last reading'
      else if (status === 'live' && before === 'stale') target = 'Connection restored'
    }
    // Debounce so rapid stale/live flapping does not spam the live region.
    const id = setTimeout(() => setMessage(target), 300)
    return () => clearTimeout(id)
  }, [status])

  return message
}

/**
 * BPM value + heart in a contrast pill; distinct live/stale/waiting states.
 * The pill is visual-only (no live-region role): the value updates every
 * second and must not be announced. State transitions are announced through
 * a single visually-hidden polite region instead.
 */
export default function Widget({ bpm, status }: Props) {
  const stateClass =
    status === 'live' ? 'is-live' : status === 'stale' ? 'is-stale' : 'is-waiting'
  const announcement = useFeedAnnouncement(status)

  return (
    <>
      <div className={`hr-pill ${stateClass}`}>
        <svg
          className="heart"
          viewBox="0 0 24 24"
          width="1em"
          height="1em"
          aria-hidden="true"
        >
          <path
            fill="var(--heart-color)"
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
          />
        </svg>
        {status === 'waiting' ? (
          <span className="bpm waiting" title="Waiting for data">--</span>
        ) : (
          <span className="bpm">{bpm ?? '--'}</span>
        )}
        {status === 'stale' && <span className="stale-tag" title="Data not updating">stale</span>}
      </div>
      <span className="visually-hidden" role="status">
        {announcement}
      </span>
    </>
  )
}
