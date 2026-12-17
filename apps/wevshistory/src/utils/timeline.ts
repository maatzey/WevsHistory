import type { TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import { parseDateValue } from './date'

export interface TimelineScale {
  start: number
  end: number
}

function daysInMonth(year: number, month: number) {
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    return leap ? 29 : 28
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function dateToTimelineUnit(
  event: TimelineEvent,
  endpoint: 'start' | 'end' = 'start',
): number | null {
  let value = event.startDate
  let precision = event.startDatePrecision
  if (
    endpoint === 'end'
    && 'endDate' in event
    && event.endDate !== undefined
    && 'endDatePrecision' in event
    && event.endDatePrecision !== undefined
  ) {
    value = event.endDate
    precision = event.endDatePrecision
  }
  const parts = parseDateValue(value, precision)
  if (!parts) return null

  let month = parts.month ?? (endpoint === 'end' ? 12 : 1)
  let day = parts.day

  if (endpoint === 'start') {
    if (precision === 'year') {
      month = 7
      day = 1
    } else if (precision === 'month') {
      day = 16
    } else {
      day ??= 1
    }
  } else if (day === undefined) {
    if (precision === 'year') {
      month = 12
      day = daysInMonth(parts.year, month)
    } else if (precision === 'month') {
      day = daysInMonth(parts.year, month)
    } else {
      day = 1
    }
  }

  return parts.year * 372 + month * 31 + day
}

export function getTimelineScale(tracks: Track[]): TimelineScale | null {
  const units: number[] = []
  for (const track of tracks) {
    for (const event of track.events) {
      const start = dateToTimelineUnit(event, 'start')
      if (start !== null) units.push(start)
      const end = dateToTimelineUnit(event, 'end')
      if (end !== null) units.push(end)
    }
  }
  if (!units.length) return null

  const start = Math.min(...units)
  let end = Math.max(...units)
  if (end === start) end += 372
  const span = end - start
  return {
    start: start - span * 0.02,
    end: end + span * 0.02,
  }
}

export function getTimelinePosition(unit: number, scale: TimelineScale): number {
  return ((unit - scale.start) / (scale.end - scale.start)) * 100
}
