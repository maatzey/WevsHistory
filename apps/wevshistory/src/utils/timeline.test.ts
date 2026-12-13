import { describe, expect, it } from 'vitest'
import type { Track } from '../types/track'
import { getTimelinePosition, getTimelineScale } from './timeline'

describe('timeline scale', () => {
  it('uses the same scale across every track', () => {
    const tracks: Track[] = [
      {
        id: 'track-1',
        title: 'First',
        sortOrder: 0,
        events: [{
          id: 'event-1',
          trackId: 'track-1',
          title: 'Early',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        }],
      },
      {
        id: 'track-2',
        title: 'Second',
        sortOrder: 1,
        events: [{
          id: 'event-2',
          trackId: 'track-2',
          title: 'Late',
          sources: [],
          startDate: '2000',
          startDatePrecision: 'year',
        }],
      },
    ]

    const scale = getTimelineScale(tracks)
    expect(scale).not.toBeNull()
    expect(getTimelinePosition(scale!.start, scale!)).toBe(0)
    expect(getTimelinePosition(scale!.end, scale!)).toBe(100)
  })

  it('returns no scale for tracks without events', () => {
    expect(getTimelineScale([])).toBeNull()
  })
})
