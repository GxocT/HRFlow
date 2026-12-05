import { useEffect, useState } from 'react'
import { loadSettings, saveSettings, type Settings } from './settings'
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

  return (
    <div className="widget" onClick={openPanel}>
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