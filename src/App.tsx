import { useEffect, useState } from 'react'
import { loadSettings, saveSettings, type Settings } from './settings'
import { useHrFeed } from './feed'
import SettingsPanel from './SettingsPanel'
import Widget from './Widget'

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [panelOpen, setPanelOpen] = useState(false)
  const [hintVisible, setHintVisible] = useState(false)
  const { bpm, status } = useHrFeed(settings.endpoint, settings.format)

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
      {panelOpen && (
        <div className="settings-overlay">
          <SettingsPanel
            settings={settings}
            onSave={handleSave}
            onClose={() => setPanelOpen(false)}
          />
        </div>
      )}
      {hintVisible && !panelOpen && (
        <div className="hint">Click to open settings</div>
      )}
    </div>
  )
}