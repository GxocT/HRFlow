import type { FeedStatus } from './feed'

interface Props {
  bpm: number | null
  status: FeedStatus
}

/** BPM value + heart in a contrast pill; distinct live/stale/waiting states. */
export default function Widget({ bpm, status }: Props) {
  const stateClass =
    status === 'live' ? 'is-live' : status === 'stale' ? 'is-stale' : 'is-waiting'

  return (
    <div className={`hr-pill ${stateClass}`} role="status" aria-label={`Heart rate: ${status === 'waiting' ? 'waiting' : bpm ?? 'no data'}${status === 'stale' ? ' (stale)' : ''}`}>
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
  )
}