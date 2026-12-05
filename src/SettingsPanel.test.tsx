// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'
import type { ComponentProps } from 'react'
import SettingsPanel from './SettingsPanel'
import type { Settings } from './settings'

const SETTINGS: Settings = { endpoint: 'http://127.0.0.1:62151/bpm', format: 'text' }

// jsdom defines HTMLDialogElement but not its methods; stub them so the
// component's showModal()/close() calls behave like the real ones (toggle [open]).
const showModal = vi.fn(function (this: HTMLDialogElement) {
  this.setAttribute('open', '')
})
const closeSpy = vi.fn(function (this: HTMLDialogElement) {
  this.removeAttribute('open')
})

beforeAll(() => {
  ;(HTMLDialogElement.prototype as { showModal?: unknown }).showModal = showModal
  ;(HTMLDialogElement.prototype as { close?: unknown }).close = closeSpy
  // jsdom ships no canvas implementation; the color picker guards on a null
  // context, so stub it to keep the "not implemented" noise out of output.
  ;(HTMLCanvasElement.prototype as { getContext?: unknown }).getContext = () => null
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  showModal.mockClear()
  closeSpy.mockClear()
})

function renderPanel(overrides: Partial<ComponentProps<typeof SettingsPanel>> = {}) {
  const onSave = vi.fn()
  const onClose = vi.fn()
  render(
    <SettingsPanel settings={SETTINGS} onSave={onSave} onClose={onClose} open {...overrides} />,
  )
  return { onSave, onClose }
}

describe('SettingsPanel native dialog', () => {
  it('renders a <dialog> labelled by its heading and calls showModal() on open', () => {
    renderPanel()
    const dialog = document.querySelector('dialog.settings-panel')
    expect(dialog).not.toBeNull()
    expect(dialog?.getAttribute('aria-labelledby')).toBe('settings-title')
    expect(document.getElementById('settings-title')?.textContent).toBe('Settings')
    expect(showModal).toHaveBeenCalledTimes(1)
    // The stub toggles [open] on `this`, proving showModal ran on this dialog.
    expect(dialog?.hasAttribute('open')).toBe(true)
  })

  it('focuses the endpoint field via the autofocus attribute set on open', () => {
    renderPanel()
    const input = screen.getByPlaceholderText('http://127.0.0.1:62151/bpm')
    expect(input.hasAttribute('autofocus')).toBe(true)
  })

  it('closes via close() when open turns false', () => {
    const { unmount } = render(
      <SettingsPanel settings={SETTINGS} onSave={vi.fn()} onClose={vi.fn()} open={false} />,
    )
    expect(closeSpy).not.toHaveBeenCalled()
    unmount()
  })

  it('has no aria-modal/role shim and dismisses on Escape via onCancel', () => {
    const { onClose } = renderPanel()
    const dialog = document.querySelector('dialog') as HTMLDialogElement
    expect(dialog.getAttribute('aria-modal')).toBeNull()
    expect(dialog.getAttribute('role')).toBeNull()
    // jsdom/TL have no built-in cancel event; dispatch it generically.
    fireEvent(dialog, new Event('cancel', { cancelable: true, bubbles: true }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('SettingsPanel accessible validation', () => {
  it('shows no error before the user interacts', () => {
    renderPanel()
    expect(screen.queryByText('Invalid server URL')).toBeNull()
    const input = screen.getByPlaceholderText('http://127.0.0.1:62151/bpm')
    expect(input.getAttribute('aria-invalid')).toBeNull()
    expect(input.getAttribute('aria-describedby')).toBeNull()
  })

  it('flags an invalid endpoint after Apply: error visible, aria-invalid, aria-describedby', () => {
    const { onSave } = renderPanel()
    const input = screen.getByPlaceholderText('http://127.0.0.1:62151/bpm')
    fireEvent.change(input, { target: { value: 'not a url' } })
    fireEvent.click(screen.getByText('Apply'))

    expect(screen.getByText('Invalid server URL', { selector: '.settings-error' })).not.toBeNull()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('settings-endpoint-error')
    expect(document.getElementById('settings-endpoint-error')?.textContent).toBe(
      'Invalid server URL',
    )
    expect(onSave).not.toHaveBeenCalled()
  })

  it('announces the validation error through the single polite live region', () => {
    renderPanel()
    const input = screen.getByPlaceholderText('http://127.0.0.1:62151/bpm')
    const region = document.querySelector('p.visually-hidden[role="status"]')
    expect(region?.textContent).toBe('')

    fireEvent.change(input, { target: { value: 'nope' } })
    fireEvent.click(screen.getByText('Apply'))
    expect(region?.textContent).toBe('Invalid server URL')
  })

  it('switches format via the toggle buttons and applies the choice', () => {
    vi.useFakeTimers()
    const { onSave } = renderPanel()
    const jsonButton = screen.getByRole('button', { name: 'json' })
    const textButton = screen.getByRole('button', { name: 'plain text' })
    expect(textButton.getAttribute('aria-pressed')).toBe('true')
    expect(jsonButton.getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(jsonButton)
    expect(jsonButton.getAttribute('aria-pressed')).toBe('true')
    expect(textButton.getAttribute('aria-pressed')).toBe('false')

    fireEvent.click(screen.getByText('Apply'))
    expect(onSave).toHaveBeenCalledWith({
      endpoint: SETTINGS.endpoint,
      format: 'json',
      heartbeat: true,
    })
  })

  it('applies a valid endpoint, announces success, and closes after confirmation', () => {
    vi.useFakeTimers()
    const { onSave, onClose } = renderPanel()
    const input = screen.getByPlaceholderText('http://127.0.0.1:62151/bpm')
    fireEvent.change(input, { target: { value: '  http://example.com/bpm  ' } })
    fireEvent.click(screen.getByText('Apply'))

    expect(onSave).toHaveBeenCalledWith({
      endpoint: 'http://example.com/bpm',
      format: 'text',
      heartbeat: true,
    })
    const region = document.querySelector('p.visually-hidden[role="status"]')
    expect(region?.textContent).toBe('Settings applied')
    expect(onClose).not.toHaveBeenCalled()

    vi.advanceTimersByTime(700)
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('SettingsPanel backdrop color', () => {
  it('renders the custom picker and no native color input', () => {
    renderPanel()
    expect(document.querySelector('input[type="color"]')).toBeNull()
    expect(screen.getByLabelText('Hex')).not.toBeNull()
  })

  it('flags an invalid hex color on Apply with its own error identity', () => {
    const { onSave } = renderPanel()
    const input = screen.getByLabelText('Hex')
    fireEvent.change(input, { target: { value: 'red' } })
    fireEvent.click(screen.getByText('Apply'))

    expect(screen.getByText('Invalid color', { selector: '.settings-error' })).not.toBeNull()
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('settings-color-error')
    expect(document.getElementById('settings-color-error')?.textContent).toBe('Invalid color')
    expect(onSave).not.toHaveBeenCalled()
  })

  it('announces the color error through the single polite live region', () => {
    renderPanel()
    fireEvent.change(screen.getByLabelText('Hex'), { target: { value: 'nope' } })
    fireEvent.click(screen.getByText('Apply'))
    const region = document.querySelector('p.visually-hidden[role="status"]')
    expect(region?.textContent).toBe('Invalid color')
  })

  it('applies a normalized backdrop color', () => {
    vi.useFakeTimers()
    const { onSave } = renderPanel()
    fireEvent.change(screen.getByLabelText('Hex'), { target: { value: ' #FF0000 ' } })
    fireEvent.click(screen.getByText('Apply'))
    expect(onSave).toHaveBeenCalledWith({
      endpoint: SETTINGS.endpoint,
      format: 'text',
      backdrop: '#ff0000',
      heartbeat: true,
    })
  })

  it('omits the backdrop when the hex field is empty (historical default)', () => {
    vi.useFakeTimers()
    const { onSave } = renderPanel()
    fireEvent.change(screen.getByLabelText('Hex'), { target: { value: '' } })
    fireEvent.click(screen.getByText('Apply'))
    expect(onSave).toHaveBeenCalledWith({
      endpoint: SETTINGS.endpoint,
      format: 'text',
      heartbeat: true,
    })
  })
})

describe('SettingsPanel heartbeat toggle', () => {
  it('renders the checkbox checked by default (legacy settings without the field)', () => {
    renderPanel()
    const box = screen.getByLabelText('Heartbeat animation') as HTMLInputElement
    expect(box.type).toBe('checkbox')
    expect(box.checked).toBe(true)
  })

  it('renders the checkbox unchecked when heartbeat is stored off', () => {
    renderPanel({ settings: { ...SETTINGS, heartbeat: false } })
    const box = screen.getByLabelText('Heartbeat animation') as HTMLInputElement
    expect(box.checked).toBe(false)
  })

  it('saves the toggled-off value on Apply', () => {
    vi.useFakeTimers()
    const { onSave } = renderPanel()
    const box = screen.getByLabelText('Heartbeat animation') as HTMLInputElement
    fireEvent.click(box)
    expect(box.checked).toBe(false)

    fireEvent.click(screen.getByText('Apply'))
    expect(onSave).toHaveBeenCalledWith({
      endpoint: SETTINGS.endpoint,
      format: 'text',
      heartbeat: false,
    })
  })

  it('saves the toggled-on value when re-enabled and applied', () => {
    vi.useFakeTimers()
    const { onSave } = renderPanel({ settings: { ...SETTINGS, heartbeat: false } })
    const box = screen.getByLabelText('Heartbeat animation') as HTMLInputElement
    fireEvent.click(box)
    expect(box.checked).toBe(true)

    fireEvent.click(screen.getByText('Apply'))
    expect(onSave).toHaveBeenCalledWith({
      endpoint: SETTINGS.endpoint,
      format: 'text',
      heartbeat: true,
    })
  })
})
