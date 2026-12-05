// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import ColorPicker from './ColorPicker'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

function renderPicker(overrides: { value?: string } = {}) {
  const onChange = vi.fn()
  render(<ColorPicker value={overrides.value ?? ''} onChange={onChange} />)
  return { onChange }
}

describe('ColorPicker hex input', () => {
  it('renders a hex field and preview, no native color input', () => {
    renderPicker()
    expect(document.querySelector('input[type="color"]')).toBeNull()
    expect(screen.getByLabelText('Hex')).not.toBeNull()
    expect(document.querySelector('.cp-preview')).not.toBeNull()
  })

  it('renders no canvas pad or hue strip (picker removed)', () => {
    renderPicker()
    expect(document.querySelector('.cp-sv')).toBeNull()
    expect(document.querySelector('.cp-hue')).toBeNull()
    expect(document.querySelector('canvas')).toBeNull()
  })

  it('passes hex field edits through raw for panel-side validation', () => {
    const { onChange } = renderPicker({ value: '#ff0000' })
    const input = screen.getByLabelText('Hex')
    fireEvent.change(input, { target: { value: '#12' } })
    expect(onChange).toHaveBeenCalledWith('#12')
  })

  it('previews the historical gradient while the draft is empty', () => {
    renderPicker()
    const preview = document.querySelector('.cp-preview') as HTMLElement
    expect(preview.style.background).toContain('38, 38, 46')
  })

  it('previews the derived gradient for a valid draft', () => {
    renderPicker({ value: '#ff0000' })
    const preview = document.querySelector('.cp-preview') as HTMLElement
    expect(preview.style.background).toContain('255, 51, 51')
  })
})
