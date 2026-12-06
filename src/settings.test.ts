// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import {
  DEFAULT_BACKDROP_STOPS,
  DEFAULT_ENDPOINT,
  derivedBackdropStops,
  derivedBorderColor,
  hexToHsl,
  hslToHex,
  isValidEndpoint,
  isValidHexColor,
  loadSettings,
  normalizeHexColor,
  saveSettings,
} from './settings'

const STORAGE_KEY = 'hr-widget-settings'

function setSearch(search: string) {
  window.history.replaceState({}, '', `/${search}`)
}

beforeEach(() => {
  localStorage.clear()
  setSearch('')
})

afterEach(() => {
  localStorage.clear()
  setSearch('')
})

describe('loadSettings endpoint precedence (query > stored > default)', () => {
  it('uses the default when nothing is stored and no query param', () => {
    expect(loadSettings().endpoint).toBe(DEFAULT_ENDPOINT)
  })

  it('uses the stored value when there is no query param', () => {
    saveSettings({ endpoint: 'http://stored.example/bpm', format: 'text' })
    expect(loadSettings().endpoint).toBe('http://stored.example/bpm')
  })

  it('prefers the query param over a stored value', () => {
    saveSettings({ endpoint: 'http://stored.example/bpm', format: 'text' })
    setSearch('?server=http://query.example/bpm')
    expect(loadSettings().endpoint).toBe('http://query.example/bpm')
  })

  it('ignores an empty query param and falls back to stored/default', () => {
    setSearch('?server=')
    expect(loadSettings().endpoint).toBe(DEFAULT_ENDPOINT)
    saveSettings({ endpoint: 'http://stored.example/bpm', format: 'text' })
    setSearch('?server=   ')
    expect(loadSettings().endpoint).toBe('http://stored.example/bpm')
  })

  it('trims the resolved endpoint', () => {
    setSearch('?server=%20%20http://query.example/bpm%20')
    expect(loadSettings().endpoint).toBe('http://query.example/bpm')
  })

  it('degrades to defaults when storage is corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{not json')
    expect(loadSettings().endpoint).toBe(DEFAULT_ENDPOINT)
    expect(loadSettings().format).toBe('text')
  })

  it('reads the format only from storage (json or default text)', () => {
    expect(loadSettings().format).toBe('text')
    saveSettings({ endpoint: DEFAULT_ENDPOINT, format: 'json' })
    expect(loadSettings().format).toBe('json')
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ format: 'yaml' }))
    expect(loadSettings().format).toBe('text')
  })
})

describe('isValidEndpoint', () => {
  it('accepts syntactically valid URLs', () => {
    expect(isValidEndpoint('http://127.0.0.1:62151/bpm')).toBe(true)
    expect(isValidEndpoint('https://example.com')).toBe(true)
    expect(isValidEndpoint('ws://host:1234/stream')).toBe(true)
  })

  it('rejects non-URL values', () => {
    expect(isValidEndpoint('')).toBe(false)
    expect(isValidEndpoint('not a url')).toBe(false)
    expect(isValidEndpoint('87')).toBe(false)
  })
})

describe('backdrop color validation', () => {
  it('accepts #rrggbb in any case, tolerating surrounding whitespace', () => {
    expect(isValidHexColor('#26262e')).toBe(true)
    expect(isValidHexColor('#FF0000')).toBe(true)
    expect(isValidHexColor('  #00ff00  ')).toBe(true)
  })

  it('rejects malformed colors', () => {
    expect(isValidHexColor('')).toBe(false)
    expect(isValidHexColor('red')).toBe(false)
    expect(isValidHexColor('#fff')).toBe(false)
    expect(isValidHexColor('#ff00')).toBe(false)
    expect(isValidHexColor('ff0000')).toBe(false)
    expect(isValidHexColor('#gg0000')).toBe(false)
  })

  it('normalizes to trimmed lowercase', () => {
    expect(normalizeHexColor(' #AbCdEf ')).toBe('#abcdef')
  })
})

describe('hex <-> hsl conversion', () => {
  it('round-trips representative colors', () => {
    for (const hex of [
      '#26262e',
      '#ff0000',
      '#00ff00',
      '#0000ff',
      '#ffffff',
      '#000000',
      '#7f3f9f',
      '#00ffff',
    ]) {
      const [hue, saturation, lightness] = hexToHsl(hex)
      expect(hslToHex(hue, saturation, lightness)).toBe(hex)
    }
  })

  it('converts known anchors', () => {
    expect(hexToHsl('#ff0000')).toEqual([0, 100, 50])
    expect(hexToHsl('#26262e')[0]).toBeCloseTo(240, 5)
    expect(hexToHsl('#ffffff')).toEqual([0, 0, 100])
    expect(hexToHsl('#000000')).toEqual([0, 0, 0])
  })
})

describe('derived backdrop gradient', () => {
  it('builds top = +10 lightness, bottom = -40 lightness at alpha 0.78', () => {
    // #26262e is hsl(240, ~9.5, ~16.5): top l~26.5 -> rgb(61,61,74);
    // bottom l clamps to 0 -> black.
    expect(derivedBackdropStops('#26262e')).toEqual({
      top: 'rgba(61, 61, 74, 0.78)',
      bot: 'rgba(0, 0, 0, 0.78)',
    })
    // Pure red: top l=60 -> rgb(255,51,51); bottom l=10 -> rgb(51,0,0).
    expect(derivedBackdropStops('#ff0000')).toEqual({
      top: 'rgba(255, 51, 51, 0.78)',
      bot: 'rgba(51, 0, 0, 0.78)',
    })
    // White clamps the top stop at l=100; bottom l=60 -> rgb(153,153,153).
    expect(derivedBackdropStops('#ffffff')).toEqual({
      top: 'rgba(255, 255, 255, 0.78)',
      bot: 'rgba(153, 153, 153, 0.78)',
    })
  })

  it('keeps the historical gradient as the documented default', () => {
    expect(DEFAULT_BACKDROP_STOPS).toEqual({
      top: 'rgba(38, 38, 46, 0.78)',
      bot: 'rgba(12, 12, 16, 0.78)',
    })
  })

  it('derives a solid outline between the color and the bottom stop', () => {
    // Pure red l=50 -> l=20 -> rgb(102,0,0): darker than the color,
    // lighter than the bottom stop rgb(51,0,0).
    expect(derivedBorderColor('#ff0000')).toBe('#660000')
    // Black clamps at l=0; white l=100 -> l=70 -> rgb(179,179,179).
    expect(derivedBorderColor('#000000')).toBe('#000000')
    expect(derivedBorderColor('#ffffff')).toBe('#b3b3b3')
  })
})

describe('backdrop color persistence', () => {
  it('restores a stored color, normalized', () => {
    saveSettings({ endpoint: DEFAULT_ENDPOINT, format: 'text', backdrop: '#FF0000' })
    expect(loadSettings().backdrop).toBe('#ff0000')
  })

  it('degrades an invalid stored color to unset', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ backdrop: 'red' }))
    expect(loadSettings().backdrop).toBeUndefined()
  })

  it('omits the backdrop key entirely when unset', () => {
    expect(loadSettings()).not.toHaveProperty('backdrop')
  })
})

describe('heartbeat setting', () => {
  it('defaults to enabled when nothing is stored', () => {
    expect(loadSettings().heartbeat).toBe(true)
  })

  it('round-trips an explicit false and true', () => {
    saveSettings({ endpoint: DEFAULT_ENDPOINT, format: 'text', heartbeat: false })
    expect(loadSettings().heartbeat).toBe(false)
    saveSettings({ endpoint: DEFAULT_ENDPOINT, format: 'text', heartbeat: true })
    expect(loadSettings().heartbeat).toBe(true)
  })

  it('degrades an invalid stored value to enabled', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ heartbeat: 'nope' }))
    expect(loadSettings().heartbeat).toBe(true)
  })

  it('loads legacy settings without the heartbeat key as enabled', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ endpoint: 'http://old.example/bpm', format: 'json' }),
    )
    const loaded = loadSettings()
    expect(loaded.heartbeat).toBe(true)
    expect(loaded.endpoint).toBe('http://old.example/bpm')
    expect(loaded.format).toBe('json')
  })
})
