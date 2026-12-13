import type { TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import { parseDateValue } from './date'

export interface TimelineScale {
  start: number
  end: number
}

function daysInMonth(year: number, month: number) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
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

  const month = parts.month ?? (endpoint === 'end' ? 12 : 1)
  const day = parts.day ?? (
    endpoint === 'end'
      ? daysInMonth(parts.year, month)
      : 1
  )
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
  return { start, end }
}

export function getTimelinePosition(unit: number, scale: TimelineScale): number {
  return ((unit - scale.start) / (scale.end - scale.start)) * 100
}
