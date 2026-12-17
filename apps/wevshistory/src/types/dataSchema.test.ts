import { describe, expect, it } from 'vitest'
import { CSV_COLUMNS, DATA_FORMAT_VERSION } from './dataSchema'

describe('data schema', () => {
  it('uses a stable, unique CSV header list for format version 1', () => {
    expect(DATA_FORMAT_VERSION).toBe(1)
    expect(new Set(CSV_COLUMNS).size).toBe(CSV_COLUMNS.length)
    expect(CSV_COLUMNS).toContain('eventStartDatePrecision')
    expect(CSV_COLUMNS).toContain('eventEndDatePrecision')
    expect(CSV_COLUMNS).toContain('trackColor')
    expect(CSV_COLUMNS).toContain('trackFontFamily')
    expect(CSV_COLUMNS).toContain('trackBold')
    expect(CSV_COLUMNS).toContain('trackItalic')
    expect(CSV_COLUMNS).not.toContain('schemaVersion')
    expect(CSV_COLUMNS).not.toContain('projectId')
    expect(CSV_COLUMNS).not.toContain('projectDescription')
    expect(CSV_COLUMNS).not.toContain('trackDescription')
    expect(CSV_COLUMNS).not.toContain('trackSubjectType')
    expect(CSV_COLUMNS).not.toContain('eventSourceLicense')
  })
})
