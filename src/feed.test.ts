import { describe, expect, it } from 'vitest'
import { parseBpmJson, parseBpmText } from './feed'

describe('parseBpmText', () => {
  it('parses a numeric response with trailing newline', () => {
    expect(parseBpmText('87\n')).toBe(87)
  })

  it('parses a bare numeric response', () => {
    expect(parseBpmText('87')).toBe(87)
  })

  it('trims surrounding whitespace', () => {
    expect(parseBpmText(' 87 ')).toBe(87)
  })

  it('parses the pre-reading zero', () => {
    expect(parseBpmText('0\n')).toBe(0)
  })

  it('returns null for an empty body', () => {
    expect(parseBpmText('')).toBeNull()
    expect(parseBpmText('  \n ')).toBeNull()
  })

  it('returns null for non-numeric bodies (no NaN)', () => {
    expect(parseBpmText('abc')).toBeNull()
    expect(parseBpmText('87bpm')).toBeNull()
  })
})

describe('parseBpmJson', () => {
  it('reads the bpm field', () => {
    expect(parseBpmJson('{"bpm": 87}')).toBe(87)
  })

  it('reads the bpm field with surrounding whitespace', () => {
    expect(parseBpmJson('  {"bpm": 87}\n')).toBe(87)
  })

  it('returns null when bpm is missing', () => {
    expect(parseBpmJson('{}')).toBeNull()
    expect(parseBpmJson('{"heart": 87}')).toBeNull()
  })

  it('returns null when bpm is non-numeric', () => {
    expect(parseBpmJson('{"bpm": "fast"}')).toBeNull()
    expect(parseBpmJson('{"bpm": null}')).toBeNull()
  })

  it('returns null for malformed JSON', () => {
    expect(parseBpmJson('not json')).toBeNull()
    expect(parseBpmJson('87')).toBeNull()
  })
})