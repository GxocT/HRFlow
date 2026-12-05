import { useEffect, useRef, useState } from 'react'
import ColorPicker from './ColorPicker'
import {
  isValidEndpoint,
  isValidHexColor,
  normalizeHexColor,
  type Format,
  type Settings,
} from './settings'

interface Props {
  settings: Settings
  onSave: (settings: Settings) => void
  onClose: () => void
  /** Whether the panel is open; drives showModal()/close() on the native dialog. */
  open: boolean
}

/**
 * Settings panel: native modal <dialog> opened with showModal() via a ref.
 * The platform provides focus containment, an inert backdrop, Escape dismissal,
 * and ::backdrop styling; validation errors are interaction-gated and announced
 * through a single polite live region.
 */
export default function SettingsPanel({ settings, onSave, onClose, open }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const endpointRef = useRef<HTMLInputElement>(null)
  const [endpoint, setEndpoint] = useState(settings.endpoint)
  const [format, setFormat] = useState<Format>(settings.format)
  const [color, setColor] = useState(settings.backdrop ?? '')
  const [heartbeat, setHeartbeat] = useState(settings.heartbeat ?? true)
  const [error, setError] = useState<string | null>(null)
  const [applied, setApplied] = useState(false)

  // Native dialog open/close. showModal() (not invoker commands: Chrome 135+,
  // unavailable on OBS Chromium 127) yields focus trap, Esc, and backdrop for free.
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) {
      // React does not render the autofocus attribute on client mounts, but
      // showModal() focuses the first [autofocus] element — set it explicitly.
      endpointRef.current?.setAttribute('autofocus', '')
      dialog.showModal()
    } else if (!open && dialog.open) dialog.close()
  }, [open])

  function handleApply() {
    const trimmed = endpoint.trim()
    if (!isValidEndpoint(trimmed)) {
      setError('Invalid server URL')
      setApplied(false)
      return
    }
    // Empty hex = "unset": keep the historical dark gradient (no key stored).
    const trimmedColor = color.trim()
    if (trimmedColor !== '' && !isValidHexColor(trimmedColor)) {
      setError('Invalid color')
      setApplied(false)
      return
    }
    setError(null)
    setApplied(true)
    onSave({
      endpoint: trimmed,
      format,
      heartbeat,
      ...(trimmedColor !== '' ? { backdrop: normalizeHexColor(trimmedColor) } : {}),
    })
    // brief visible confirmation before closing
    window.setTimeout(onClose, 700)
  }

  function handleColorChange(value: string) {
    setColor(value)
    setError(null)
    setApplied(false)
  }

  // Single polite live region: announces validation errors and apply results
  // only (never on open, never routine changes).
  const announcement = error ?? (applied ? 'Settings applied' : '')

  // Each field keeps its own error identity so aria-describedby points at the
  // paragraph that actually explains the failure.
  const endpointError = error === 'Invalid server URL'
  const colorError = error === 'Invalid color'

  return (
    <dialog
      ref={dialogRef}
      className="settings-panel"
      aria-labelledby="settings-title"
      onCancel={(e) => {
        // Escape: prevent the default instant close so React state stays in sync.
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <h2 id="settings-title">Settings</h2>
      <label>
        Server
        <input
          ref={endpointRef}
          type="text"
          className={endpointError ? 'invalid' : undefined}
          value={endpoint}
          onChange={(e) => {
            setEndpoint(e.target.value)
            setError(null)
            setApplied(false)
          }}
          placeholder="http://127.0.0.1:62151/bpm"
          aria-invalid={endpointError ? true : undefined}
          aria-describedby={endpointError ? 'settings-endpoint-error' : undefined}
        />
      </label>
      <div className="format-group" role="group" aria-label="Response format">
        <span className="field-label">Format</span>
        <div className="format-toggle">
          <button
            type="button"
            aria-pressed={format === 'text'}
            onClick={() => {
              setFormat('text')
              setApplied(false)
            }}
          >
            plain text
          </button>
          <button
            type="button"
            aria-pressed={format === 'json'}
            onClick={() => {
              setFormat('json')
              setApplied(false)
            }}
          >
            json
          </button>
        </div>
      </div>
      <div className="color-group" role="group" aria-label="Backdrop color">
        <span className="field-label">Backdrop color</span>
        <ColorPicker
          value={color}
          onChange={handleColorChange}
          invalid={colorError}
          errorId="settings-color-error"
        />
      </div>
      {/* Heartbeat on/off: native checkbox (no popup widgets), label-wrapped
          so the text is its accessible name. */}
      <label className="heartbeat-field">
        Heartbeat animation
        <input
          type="checkbox"
          checked={heartbeat}
          onChange={(e) => {
            setHeartbeat(e.target.checked)
            setApplied(false)
          }}
        />
      </label>
      {endpointError && (
        <p className="settings-error" id="settings-endpoint-error">
          {error}
        </p>
      )}
      {colorError && (
        <p className="settings-error" id="settings-color-error">
          {error}
        </p>
      )}
      {applied && <p className="settings-ok">Applied ✓</p>}
      <p className="visually-hidden" role="status">
        {announcement}
      </p>
      <div className="settings-actions">
        <button onClick={handleApply}>Apply</button>
        <button onClick={onClose}>Close</button>
      </div>
    </dialog>
  )
}
