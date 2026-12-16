import { describe, expect, it } from 'vitest'
import type { ComparisonProject } from '../types/project'
import type { Track } from '../types/track'
import { validateDate, validateDateRange, validateProject, validateTrack } from './validation'

describe('validation', () => {
  it('accepts full, month, and year precision without filling missing parts', () => {
    expect(validateDate('2024', 'year')).toEqual([])
    expect(validateDate('2024-02', 'month')).toEqual([])
    expect(validateDate('2024-02-29', 'day')).toEqual([])
  })

  it('rejects invalid dates and impossible calendar days', () => {
    expect(validateDate('2024-02-30', 'day')).not.toEqual([])
    expect(validateDate('24', 'year')).not.toEqual([])
  })

  it('rejects a range whose end precedes the start', () => {
    expect(validateDateRange('2024-05-10', 'day', '2024-05-09', 'day'))
      .toContainEqual(expect.objectContaining({ field: 'endDate' }))
  })

  it('supports independent start and end precision', () => {
    expect(validateDateRange('2024', 'year', '2024-05', 'month')).toEqual([])
    expect(validateDateRange('2024-05', 'month', '2024-05-31', 'day')).toEqual([])
  })

  it('validates project structure and event track references', () => {
    const track: Track = {
      id: 'track-1',
      title: 'Poland',
      sortOrder: 0,
      events: [{
        id: 'event-1',
        trackId: 'missing-track',
        title: 'Accession',
        sources: [],
        startDate: '1025',
        startDatePrecision: 'year',
      }],
    }
    const project: ComparisonProject = {
      id: 'project-1',
      title: 'Poland and neighbors',
      createdAt: '2026-12-13T18:00:00Z',
      updatedAt: '2026-12-13T18:00:00Z',
      tracks: [track],
    }

    expect(validateProject(project)).toContainEqual(
      expect.objectContaining({ message: 'The selected track does not belong to this project.' }),
    )
  })

  it('rejects invalid track colors and fonts', () => {
    const track: Track = {
      id: 'track-1',
      title: 'Poland',
      sortOrder: 0,
      color: 'red',
      fontFamily: 'Comic Sans',
      events: [],
    }

    expect(validateTrack(track)).toContainEqual(
      expect.objectContaining({ field: 'color' }),
    )
    expect(validateTrack(track)).toContainEqual(
      expect.objectContaining({ field: 'fontFamily' }),
    )
  })
})
