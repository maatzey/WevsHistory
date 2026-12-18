import { describe, expect, it } from 'vitest'
import type { Track } from '../types/track'
import { dateToTimelineUnit, getTimelinePosition, getTimelineScale } from './timeline'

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

  it('includes BCE events in the timeline scale', () => {
    const tracks: Track[] = [{
      id: 'track-bce',
      title: 'Ancient',
      sortOrder: 0,
      events: [
        {
          id: 'bce-event',
          trackId: 'track-bce',
          title: 'Early kingdom',
          sources: [],
          startDate: '-3000',
          startDatePrecision: 'year',
        },
        {
          id: 'ce-event',
          trackId: 'track-bce',
          title: 'Later city',
          sources: [],
          startDate: '100',
          startDatePrecision: 'year',
        },
      ],
    }]

    const scale = getTimelineScale(tracks)!
    expect(scale.start).toBeLessThan(0)
    expect(scale.end).toBeGreaterThan(0)
  })

  it('adds two percent padding before the first and after the last event', () => {
    const tracks: Track[] = [{
      id: 'track-padded',
      title: 'Padded',
      sortOrder: 0,
      events: [
        {
          id: 'first',
          trackId: 'track-padded',
          title: 'First',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        },
        {
          id: 'last',
          trackId: 'track-padded',
          title: 'Last',
          sources: [],
          startDate: '2000',
          startDatePrecision: 'year',
        },
      ],
    }]

    const scale = getTimelineScale(tracks)!
    expect(scale.start).toBeLessThan(dateToTimelineUnit(tracks[0].events[0])!)
    expect(scale.end).toBeGreaterThan(dateToTimelineUnit(tracks[0].events[1])!)
  })

  it('places approximate year and month points in the middle of their periods', () => {
    const yearEvent = {
      id: 'year-event',
      trackId: 'track',
      title: 'Year',
      sources: [],
      startDate: '1989',
      startDatePrecision: 'year' as const,
    }
    const monthEvent = {
      id: 'month-event',
      trackId: 'track',
      title: 'Month',
      sources: [],
      startDate: '1989-02',
      startDatePrecision: 'month' as const,
    }

    expect(dateToTimelineUnit(yearEvent)).toBe(1989 * 372 + 7 * 31 + 1)
    expect(dateToTimelineUnit(monthEvent)).toBe(1989 * 372 + 2 * 31 + 16)
  })
})
