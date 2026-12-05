import { useEffect, useState, type CSSProperties } from 'react'
import { derivedBackdropStops, derivedBorderColor, loadSettings, saveSettings, type Settings } from './settings'
import { useDemoFeed, useHrFeed } from './feed'
import SettingsPanel from './SettingsPanel'
import Widget from './Widget'

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [panelOpen, setPanelOpen] = useState(false)
  const [hintVisible, setHintVisible] = useState(false)
  const demo = new URLSearchParams(window.location.search).get('demo') === '1'
  const hrFeed = useHrFeed(settings.endpoint, settings.format, !demo)
  const demoFeed = useDemoFeed(demo)
  const { bpm, status } = demo ? demoFeed : hrFeed

  // The hint only makes sense when the page receives pointer events,
  // i.e. OBS "Interact" is open. On air no mouse events arrive.
  useEffect(() => {
    function onPointer() {
      setHintVisible(true)
    }
    window.addEventListener('pointermove', onPointer, { once: true })
    window.addEventListener('pointerdown', onPointer, { once: true })
    return () => {
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('pointerdown', onPointer)
    }
  }, [])

  function openPanel() {
    setHintVisible(false)
    setPanelOpen(true)
  }

  function handleSave(next: Settings) {
    saveSettings(next)
    setSettings(next)
  }

  // Backdrop gradient via CSS variables on the root; unset color leaves the
  // variables undefined so .hr-pill falls back to the historical gradient.
  // The outline rides the same channel: a solid ring derived from the chosen
  // color (darker than the fill, lighter than the bottom stop), neutral grey
  // when unset.
  const backdrop = settings.backdrop
  const stops = backdrop ? derivedBackdropStops(backdrop) : null
  const rootStyle = stops && backdrop
    ? ({
        '--pill-top': stops.top,
        '--pill-bot': stops.bot,
        '--pill-border': derivedBorderColor(backdrop),
      } as CSSProperties)
    : undefined

  return (
    <div
      className="widget"
      onClick={openPanel}
      style={rootStyle}
      data-heartbeat={settings.heartbeat === false ? 'off' : 'on'}
    >
      <Widget bpm={bpm} status={status} />
      {/* Always mounted so the native dialog can animate its exit;
          visibility is driven by the `open` prop (showModal/close). */}
      <SettingsPanel
        settings={settings}
        onSave={handleSave}
        onClose={() => setPanelOpen(false)}
        open={panelOpen}
      />
      {hintVisible && !panelOpen && (
        <div className="hint">Click to open settings</div>
      )}
    </div>
  )
}