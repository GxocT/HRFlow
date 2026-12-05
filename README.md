# HR Widget

<img src="https://img.shields.io/badge/OBS%20Browser%20Source-32.2.2%20%2F%20Chromium%20127-1f6feb?style=for-the-badge" align="right"> <img src="https://img.shields.io/badge/build-single%20HTML%20file-brightgreen?style=for-the-badge" align="right">

**English** | [Русский](README.ru.md)

A heart-rate overlay for OBS: a single self-contained HTML file rendered as a Browser Source, showing live BPM from [HRLink](https://github.com/GxocT/HRLink) — the BLE sensor bridge that publishes your heart rate over HTTP. For the in-game counter see [HRZone](https://github.com/GxocT/HRZone).

## ✨ Features

- 📡 Polls the HRLink HTTP endpoint once per second; plain-text or JSON responses, hung requests are aborted and treated as failures
- ❤️ Three display states — live, waiting (no data yet) and stale (feed lost, last value kept) — each visually distinct
- 🗣️ State transitions announced through a single polite live region; routine per-second value updates stay silent
- 🎨 Configurable pill backdrop: hex field with a live preview of the derived two-stop gradient at fixed 78% opacity, plus a solid outline derived from the same color; unset keeps the historical dark gradient
- 🖥️ Scales with the Browser Source dimensions via container queries (viewport-unit fallback), transparent background for a clean overlay
- 🌙 Honors the reduced-motion preference; nothing flashes
- ⚙️ Settings panel as a native modal dialog (focus contained, Escape closes it) opened from OBS Interact; settings persist across reloads
- 🧪 Demo mode without a sensor: `?demo=1` cycles 95→105 BPM

## 🚀 Usage

1. Build the widget: `npm install && npm run build`
2. Take the single file `dist/index.html`
3. In OBS: **Sources → + → Browser**, point it at `index.html`, size — e.g. 300×120
4. Right-click the source → **Interact** → click the widget to open settings; **Close** or **Esc** dismisses
5. Done — live BPM appears over your video 🎥

To uninstall, remove the Browser Source; widget settings live in the source's localStorage.

> [!NOTE]
> Please open an issue if you run into a problem or find a bug — native popup widgets (color pickers, dropdowns) do not render in OBS's embedded browser, so every control here is in-page.

## 📡 Data Sources

### HRLink 🌐

Polls the configured HTTP endpoint and reads the heart rate from the response body. Either format works — a plain number:

```
72
```

or a JSON object with a `bpm` field:

```json
{"bpm": 72}
```

The default endpoint is HRLink's `http://127.0.0.1:62151/bpm`. Override it per load with `?server=`, or change it in the settings panel; the choice persists. When the feed is unreachable the last value is kept and marked stale, and the poll timeout aborts hung requests so a stalled server cannot freeze the loop.

## ⚙️ Configuration

Settings persist in the Browser Source's localStorage under `hr-widget-settings` and are edited in the settings panel:

| Setting    |   Type    |          Default          | What it does                                                                    |
|------------|:---------:|:-------------------------:|---------------------------------------------------------------------------------|
| `endpoint` |  string   | `http://127.0.0.1:62151/bpm` | HRLink feed URL; `?server=` overrides it for a single load.                  |
| `format`   |  `text` / `json` |          `text`           | How the response body is parsed; changes apply to subsequent polls.        |
| `backdrop` |  string   |          unset            | Pill backdrop color as `#rrggbb`; empty field restores the historical dark gradient. |

URL parameters:

| Parameter  | What it does                                                       |
|------------|---------------------------------------------------------------------|
| `?server=` | Endpoint override for this load, ahead of the stored setting.     |
| `?demo=1`  | Demo feed (95→105 BPM, 0.2 s tick) — no sensor required.          |

## 🔧 Building

```bash
npm install
npm run dev     # local development
npm run build   # single self-contained dist/index.html (vite-plugin-singlefile)
npm run test    # unit + component tests
```

---

Part of the HR ecosystem: [HRLink](https://github.com/GxocT/HRLink) (sensor bridge) · [HRZone](https://github.com/GxocT/HRZone) (in-game counter).