import { DEFAULT_BACKDROP_STOPS, derivedBackdropStops, isValidHexColor } from './settings'

interface Props {
  /** Draft hex text; may be empty or transiently invalid while editing. */
  value: string
  onChange: (value: string) => void
  /** Panel-level invalid state for the hex field (validation on Apply). */
  invalid?: boolean
  /** Id of the panel error paragraph to associate with the hex field. */
  errorId?: string
}

/**
 * Backdrop color input: a hex field (`#rrggbb`) plus a live preview of the
 * derived pill gradient next to it. The earlier canvas/hue mouse picker was
 * removed; the color is typed in. No native popup widgets (`input[type=color]`):
 * OBS's CEF Interact window cannot render their popups (spike-verified).
 */
export default function ColorPicker({ value, onChange, invalid, errorId }: Props) {
  const stops = isValidHexColor(value)
    ? derivedBackdropStops(value)
    : DEFAULT_BACKDROP_STOPS

  return (
    <div className="color-picker">
      <div className="cp-row">
        <label htmlFor="cp-hex">Hex</label>
        <input
          id="cp-hex"
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="#26262e"
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid ? true : undefined}
          aria-describedby={invalid ? errorId : undefined}
        />
        <span
          className="cp-preview"
          style={{ background: `linear-gradient(180deg, ${stops.top}, ${stops.bot})` }}
          aria-hidden="true"
        />
      </div>
    </div>
  )
}
