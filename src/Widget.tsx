/** BPM number + static heart; shows "--" while no value is available. */
export default function Widget({ bpm }: { bpm: number | null }) {
  return (
    <div className="hr-display">
      <svg
        className="heart"
        viewBox="0 0 24 24"
        width="48"
        height="48"
        aria-hidden="true"
      >
        <path
          fill="#e5484d"
          d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
        />
      </svg>
      <span className="bpm">{bpm === null ? '--' : bpm}</span>
    </div>
  )
}