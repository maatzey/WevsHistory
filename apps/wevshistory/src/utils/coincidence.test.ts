import { describe, expect, it } from 'vitest'
import type { TimelineEvent } from '../types/event'
import { findCoincidentEvents } from './coincidence'

function point(
  id: string,
  trackId: string,
  title: string,
  startDate: string,
  startDatePrecision: 'year' | 'month' | 'day',
): TimelineEvent {
  return {
    id,
    trackId,
    title,
    sources: [],
    startDate,
    startDatePrecision,
  }
}

function period(
  id: string,
  trackId: string,
  title: string,
  startDate: string,
  startDatePrecision: 'year' | 'month' | 'day',
  endDate: string,
  endDatePrecision: 'year' | 'month' | 'day',
): TimelineEvent {
  return {
    id,
    trackId,
    title,
    sources: [],
    startDate,
    startDatePrecision,
    endDate,
    endDatePrecision,
  }
}

describe('findCoincidentEvents', () => {
  it('finds exact day matches and excludes the selected event', () => {
    const anchor = point('selected', 'track-a', 'Selected', '1969-07-20', 'day')
    const events = [
      anchor,
      point('same', 'track-b', 'Same day', '1969-07-20', 'day'),
      point('far', 'track-b', 'Far', '1969-07-21', 'day'),
    ]

    const result = findCoincidentEvents(events, anchor, {
      proximityYears: 1,
    })

    expect(result.filter((item) => item.event.id === 'selected')).toEqual([])
    expect(result.find((item) => item.event.id === 'same')?.matchType).toBe('exact')
  })

  it('does not silently turn year-only dates into January 1', () => {
    const anchor = point('year-anchor', 'track-a', 'Year', '1900', 'year')
    const events = [
      point('year-same', 'track-b', 'Day in year', '1900-06-15', 'day'),
      point('month-same', 'track-c', 'Month in year', '1900-09', 'month'),
      point('outside', 'track-b', 'Next year', '1901', 'year'),
    ]

    const result = findCoincidentEvents(events, anchor)

    expect(result.find((item) => item.event.id === 'year-same')?.matchType).toBe('exact')
    expect(result.find((item) => item.event.id === 'month-same')?.matchType).toBe('exact')
  })

  it('matches month-only dates within the selected month', () => {
    const anchor = point('month-anchor', 'track-a', 'June', '1900-06', 'month')
    const events = [
      point('same-month', 'track-b', 'June 20', '1900-06-20', 'day'),
      point('next-month', 'track-b', 'July', '1900-07', 'month'),
    ]

    const result = findCoincidentEvents(events, anchor)

    expect(result.find((item) => item.event.id === 'same-month')?.matchType).toBe('exact')
  })

  it('matches period containment and period overlap', () => {
    const anchor = period('selected-period', 'track-a', 'War', '1939', 'year', '1945', 'year')
    const events = [
      anchor,
      point('inside', 'track-b', 'Battle', '1943', 'year'),
      period('overlap', 'track-c', 'Campaign', '1944', 'year', '1946', 'year'),
      period('outside', 'track-c', 'Later period', '1950', 'year', '1955', 'year'),
    ]

    const result = findCoincidentEvents(events, anchor)

    expect(result.find((item) => item.event.id === 'inside')?.matchType).toBe('exact')
    expect(result.find((item) => item.event.id === 'overlap')?.matchType).toBe('period')
  })

  it('places period events after point events', () => {
    const anchor = point('anchor', 'track-a', 'Selected date', '2026-06-12', 'day')
    const events = [
      period('whole-year', 'track-b', 'Whole year', '2026-01-01', 'day', '2026-12-31', 'day'),
      point('same-day', 'track-c', 'Same day', '2026-06-12', 'day'),
      point('nearby', 'track-c', 'Nearby', '2026-06-13', 'day'),
    ]

    const result = findCoincidentEvents(events, anchor, { dateMatchMode: 'day' })

    expect(result.map((item) => item.event.id)).toEqual(['same-day', 'nearby', 'whole-year'])
  })

  it('marks period events overlapping a selected point by period or exact containment', () => {
    const anchor = point('anchor', 'track-a', 'Selected day', '1943-03-10', 'day')
    const events = [
      period('campaign', 'track-b', 'Campaign', '1943-01-01', 'day', '1943-12-31', 'day'),
    ]

    const result = findCoincidentEvents(events, anchor)

    expect(result[0].matchType).toBe('exact')
    expect(result[0].isExactDate).toBe(true)
  })

  it('returns nearby events with temporal direction and distance', () => {
    const anchor = point('anchor', 'track-a', 'Selected', '1900', 'year')
    const events = [
      point('before', 'track-b', 'Before', '1895', 'year'),
      point('after', 'track-c', 'After', '1905', 'year'),
      point('too-far', 'track-c', 'Too far', '1920', 'year'),
    ]

    const result = findCoincidentEvents(events, anchor, { proximityYears: 5 })

    expect(result.find((item) => item.event.id === 'before')).toEqual(expect.objectContaining({
      matchType: 'proximity',
      distance: expect.objectContaining({
        years: 5,
        direction: 'before',
      }),
    }))
    expect(result.find((item) => item.event.id === 'after')?.distance.direction).toBe('after')
    expect(result.find((item) => item.event.id === 'too-far')).toBeUndefined()
  })

  it('supports exact date and one-day match modes', () => {
    const anchor = point('anchor', 'track-a', 'Anchor', '2000-05-10', 'day')
    const events = [
      point('same-day', 'track-b', 'Same day', '2000-05-10', 'day'),
      point('one-day', 'track-b', 'One day', '2000-05-11', 'day'),
      point('one-year', 'track-b', 'One year', '2001-05-10', 'day'),
    ]

    const exact = findCoincidentEvents(events, anchor, { dateMatchMode: 'exact' })
    expect(exact.map((item) => item.event.id)).toEqual(['same-day'])

    const oneDay = findCoincidentEvents(events, anchor, { dateMatchMode: 'day' })
    expect(oneDay.map((item) => item.event.id)).toEqual(['same-day', 'one-day'])
  })

  it('supports 1, 5 and 10 year proximity windows', () => {
    const anchor = point('anchor', 'track-a', 'Selected', '2000', 'year')
    const event = point('candidate', 'track-b', 'Candidate', '1992', 'year')

    expect(findCoincidentEvents([event], anchor, { proximityYears: 1 })).toEqual([])
    expect(findCoincidentEvents([event], anchor, { proximityYears: 5 })).toEqual([])
    expect(findCoincidentEvents([event], anchor, { proximityYears: 10 })).toHaveLength(1)
  })

  it('excludes events with unknown or invalid dates', () => {
    const anchor = point('anchor', 'track-a', 'Selected', '1900', 'year')
    const events = [
      point('unknown', 'track-b', 'Unknown', 'around 1900', 'year'),
      point('invalid-month', 'track-b', 'Invalid month', '1900-13', 'month'),
    ]

    expect(findCoincidentEvents(events, anchor)).toEqual([])
  })

  it('deduplicates repeated event IDs and supports selected and visible track scopes', () => {
    const anchor = point('anchor', 'track-a', 'Selected', '1900', 'year')
    const events = [
      point('duplicate', 'track-b', 'Selected track', '1900', 'year'),
      point('duplicate', 'track-b', 'Repeated', '1900', 'year'),
      point('hidden', 'track-c', 'Hidden track', '1900', 'year'),
    ]

    const all = findCoincidentEvents(events, anchor, { trackScope: 'all' })
    expect(all).toHaveLength(2)
    expect(new Set(all.map((item) => item.event.id)).size).toBe(2)

    const selected = findCoincidentEvents(events, anchor, {
      trackScope: 'selected',
      selectedTrackIds: ['track-b'],
    })
    expect(selected.map((item) => item.event.id)).toEqual(['duplicate'])

    const visible = findCoincidentEvents(events, anchor, {
      trackScope: 'visible',
      visibleTrackIds: ['track-c'],
    })
    expect(visible.map((item) => item.event.id)).toEqual(['hidden'])
  })

  it('can disable a matching type', () => {
    const anchor = point('anchor', 'track-a', 'Selected', '1900', 'year')
    const nearby = point('nearby', 'track-b', 'Nearby', '1901', 'year')

    expect(findCoincidentEvents([nearby], anchor, {
      matchTypes: ['exact', 'period'],
      proximityYears: 5,
    })).toEqual([])
  })

  it('excludes events outside the selected time window', () => {
    const anchor = point('anchor', 'track-a', 'Selected', '2000-05-10', 'day')
    const events = [
      point('within', 'track-b', 'Within', '2000-05-11', 'day'),
      point('outside', 'track-b', 'Outside', '2002-05-11', 'day'),
    ]

    const result = findCoincidentEvents(events, anchor, { proximityYears: 1 })

    expect(result.map((item) => item.event.id)).toEqual(['within'])
  })
})
