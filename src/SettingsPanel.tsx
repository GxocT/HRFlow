import { useState } from 'react'
import type { Format, Settings } from './settings'

interface Props {
  settings: Settings
  onSave: (settings: Settings) => void
  onClose: () => void
}

/** Settings panel: server endpoint + response format. Applied on "Apply". */
export default function SettingsPanel({ settings, onSave, onClose }: Props) {
  const [endpoint, setEndpoint] = useState(settings.endpoint)
  const [format, setFormat] = useState<Format>(settings.format)

  return (
    <div className="settings-panel" onClick={(e) => e.stopPropagation()}>
      <h2>Settings</h2>
      <label>
        Server
        <input
          type="text"
          value={endpoint}
          onChange={(e) => setEndpoint(e.target.value)}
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
      <div className="settings-actions">
        <button onClick={() => onSave({ endpoint: endpoint.trim(), format })}>
          Apply
        </button>
        <button onClick={onClose}>Close</button>
      </div>
    </div>
  )
}