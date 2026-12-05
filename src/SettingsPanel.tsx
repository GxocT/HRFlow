import { useState } from 'react'
import type { Format, Settings } from './settings'

interface Props {
  settings: Settings
  onSave: (settings: Settings) => void
  onClose: () => void
}

/** Settings panel overlay: endpoint + format, validated on Apply with feedback. */
export default function SettingsPanel({ settings, onSave, onClose }: Props) {
  const [endpoint, setEndpoint] = useState(settings.endpoint)
  const [format, setFormat] = useState<Format>(settings.format)
  const [error, setError] = useState<string | null>(null)
  const [applied, setApplied] = useState(false)

  function handleApply() {
    const trimmed = endpoint.trim()
    try {
      // eslint-disable-next-line no-new
      new URL(trimmed)
    } catch {
      setError('Invalid server URL')
      setApplied(false)
      return
    }
    setError(null)
    setApplied(true)
    onSave({ endpoint: trimmed, format })
    // brief visible confirmation before closing
    window.setTimeout(onClose, 700)
  }

  return (
    <div
      className="settings-panel"
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <h2>Settings</h2>
      <label>
        Server
        <input
          type="text"
          className={error ? 'invalid' : undefined}
          value={endpoint}
          onChange={(e) => {
            setEndpoint(e.target.value)
            setError(null)
            setApplied(false)
          }}
          placeholder="http://127.0.0.1:62151/bpm"
        />
      </label>
      <label>
        Format
        <select value={format} onChange={(e) => setFormat(e.target.value as Format)}>
          <option value="text">plain text</option>
          <option value="json">json</option>
        </select>
      </label>
      {error && <p className="settings-error">{error}</p>}
      {applied && <p className="settings-ok">Applied ✓</p>}
      <div className="settings-actions">
        <button onClick={handleApply}>Apply</button>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  )
}