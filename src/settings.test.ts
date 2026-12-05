// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DEFAULT_ENDPOINT, isValidEndpoint, loadSettings, saveSettings } from './settings'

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
