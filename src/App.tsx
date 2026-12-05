import { useState } from 'react'
import { loadSettings, saveSettings, type Settings } from './settings'
import { useHrFeed } from './feed'
import SettingsPanel from './SettingsPanel'
import Widget from './Widget'

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings)
  const [panelOpen, setPanelOpen] = useState(false)
  const { bpm } = useHrFeed(settings.endpoint, settings.format)

  function handleSave(next: Settings) {
    saveSettings(next)
    setSettings(next)
    setPanelOpen(false)
  }

  return (
    <div className="widget" onClick={() => setPanelOpen(true)}>
      {panelOpen ? (
        <SettingsPanel
          settings={settings}
          onSave={handleSave}
          onClose={() => setPanelOpen(false)}
        />
      ) : (
        <Widget bpm={bpm} />
      )}
    </div>
  )
}