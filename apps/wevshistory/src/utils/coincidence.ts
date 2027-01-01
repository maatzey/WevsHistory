import type { DatePrecision, TimelineEvent } from '../types/event'
import { parseDateValue } from './date'

export type CoincidenceMatchType = 'exact' | 'period' | 'proximity'
export type CoincidenceTrackScope = 'all' | 'selected' | 'visible'

export interface CoincidenceAnchorDate {
  startDate: string
  startDatePrecision: DatePrecision
  endDate?: string
  endDatePrecision?: DatePrecision
}

export type CoincidenceAnchor = TimelineEvent | CoincidenceAnchorDate

export interface CoincidenceOptions {
  trackScope?: CoincidenceTrackScope
  selectedTrackIds?: readonly string[]
  visibleTrackIds?: readonly string[]
  proximityYears?: number
  dateMatchMode?: 'exact' | 'day' | 'proximity'
  matchTypes?: readonly CoincidenceMatchType[]
}

export interface CoincidenceDistance {
  years: number
  months: number
  days: number
  direction: 'same' | 'before' | 'after'
}

export interface CoincidentEvent {
  event: TimelineEvent
  trackId: string
  matchType: CoincidenceMatchType
  distance: CoincidenceDistance
  isExactDate: boolean
  isPeriodOverlap: boolean
}

interface PreciseInterval {
  startUnit: number
  endUnit: number
  startYear: number
  startMonth: number
  startDay: number
  endYear: number
  endMonth: number
  endDay: number
  startPrecision: DatePrecision
  endPrecision: DatePrecision
}

const UNIT_YEAR = 372
const UNIT_MONTH = 31

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    return leap ? 29 : 28
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

function partsToUnit(year: number, month: number, day: number): number {
  return year * UNIT_YEAR + month * UNIT_MONTH + day
}

function pointInterval(value: string, precision: DatePrecision): PreciseInterval | null {
  const parts = parseDateValue(value, precision)
  if (!parts) return null
  if (precision === 'year') {
    const startUnit = partsToUnit(parts.year, 1, 1)
    const endUnit = partsToUnit(parts.year, 12, 31)
    return {
      startUnit,
      endUnit,
      startYear: parts.year,
      startMonth: 1,
      startDay: 1,
      endYear: parts.year,
      endMonth: 12,
      endDay: 31,
      startPrecision: precision,
      endPrecision: precision,
    }
  }
  if (precision === 'month') {
    const month = parts.month!
    const endDay = daysInMonth(parts.year, month)
    const startUnit = partsToUnit(parts.year, month, 1)
    const endUnit = partsToUnit(parts.year, month, endDay)
    return {
      startUnit,
      endUnit,
      startYear: parts.year,
      startMonth: month,
      startDay: 1,
      endYear: parts.year,
      endMonth: month,
      endDay,
      startPrecision: precision,
      endPrecision: precision,
    }
  }
  const month = parts.month!
  const day = parts.day!
  const unit = partsToUnit(parts.year, month, day)
  return {
    startUnit: unit,
    endUnit: unit,
    startYear: parts.year,
    startMonth: month,
    startDay: day,
    endYear: parts.year,
    endMonth: month,
    endDay: day,
    startPrecision: precision,
    endPrecision: precision,
  }
}

function eventInterval(event: CoincidenceAnchor): PreciseInterval | null {
  const start = pointInterval(event.startDate, event.startDatePrecision)
  if (!start) return null
  if (!event.endDate || !event.endDatePrecision) return start
  const end = pointInterval(event.endDate, event.endDatePrecision)
  if (!end) return null
  return {
    ...start,
    endUnit: end.endUnit,
    endYear: end.endYear,
    endMonth: end.endMonth,
    endDay: end.endDay,
    endPrecision: event.endDatePrecision,
  }
}

function intervalsOverlap(left: PreciseInterval, right: PreciseInterval): boolean {
  return left.startUnit <= right.endUnit && right.startUnit <= left.endUnit
}

function isAnchorPeriod(anchor: CoincidenceAnchor): boolean {
  return Boolean(anchor.endDate && anchor.endDatePrecision)
}

function ordinalParts(interval: PreciseInterval, endpoint: 'start' | 'end') {
  if (endpoint === 'start') {
    return {
      year: interval.startYear,
      month: interval.startMonth,
      day: interval.startDay,
      unit: interval.startUnit,
    }
  }
  return {
    year: interval.endYear,
    month: interval.endMonth,
    day: interval.endDay,
    unit: interval.endUnit,
  }
}

function calculateDistance(anchor: PreciseInterval, candidate: PreciseInterval): CoincidenceDistance {
  const anchorParts = ordinalParts(anchor, 'start')
  const candidateParts = candidate.startUnit < anchor.startUnit
    ? ordinalParts(candidate, 'end')
    : ordinalParts(candidate, 'start')

  const yearDistance = candidateParts.year - anchorParts.year
  const monthDistance =
    (candidateParts.year - anchorParts.year) * 12
    + candidateParts.month - anchorParts.month
  let dayDistance = candidateParts.unit - anchorParts.unit
  dayDistance = Math.round(dayDistance / UNIT_MONTH)

  const direction: CoincidenceDistance['direction'] =
    candidateParts.unit < anchorParts.unit
      ? 'before'
      : candidateParts.unit > anchorParts.unit
        ? 'after'
        : 'same'

  return {
    years: direction === 'before' ? -yearDistance : yearDistance,
    months: direction === 'before' ? -monthDistance : monthDistance,
    days: direction === 'before' ? -dayDistance : dayDistance,
    direction,
  }
}

function candidateHasPeriod(event: TimelineEvent): boolean {
  return Boolean(event.endDate && event.endDatePrecision)
}

function anchorAllowsMatchType(
  matchType: CoincidenceMatchType,
  matchTypes: readonly CoincidenceMatchType[],
): boolean {
  return matchTypes.includes(matchType)
}

function trackIsInScope(
  trackId: string,
  options: Required<Pick<CoincidenceOptions, 'trackScope'>>,
  selectedTrackIds: ReadonlySet<string>,
  visibleTrackIds: ReadonlySet<string>,
): boolean {
  if (options.trackScope === 'selected') return selectedTrackIds.has(trackId)
  if (options.trackScope === 'visible') return visibleTrackIds.has(trackId)
  return true
}

export function findCoincidentEvents(
  events: readonly TimelineEvent[],
  anchor: CoincidenceAnchor,
  options: CoincidenceOptions = {},
): CoincidentEvent[] {
  const trackScope = options.trackScope ?? 'all'
  const selectedTrackIds = new Set(options.selectedTrackIds ?? [])
  const visibleTrackIds = new Set(options.visibleTrackIds ?? [])
  const proximityYears = options.proximityYears ?? 5
  const dateMatchMode = options.dateMatchMode ?? 'proximity'
  const matchTypes = options.matchTypes ?? ['exact', 'period', 'proximity']
  const anchorInterval = eventInterval(anchor)
  if (!anchorInterval) return []
  if (!Number.isFinite(proximityYears) || proximityYears < 0) return []

  const seenIds = new Set<string>()
  const results: CoincidentEvent[] = []
  for (const event of events) {
    if (!event.id.trim() || seenIds.has(event.id)) continue
    seenIds.add(event.id)
    if ('id' in anchor && anchor.id === event.id) continue
    if (!trackIsInScope(
      event.trackId,
      { trackScope },
      selectedTrackIds,
      visibleTrackIds,
    )) continue

    const candidateInterval = eventInterval(event)
    if (!candidateInterval) continue
    const distance = calculateDistance(anchorInterval, candidateInterval)
    const candidateIsPeriod = candidateHasPeriod(event)
    const anchorIsPeriod = isAnchorPeriod(anchor)

    if (
      anchorAllowsMatchType('exact', matchTypes)
      && !anchorIsPeriod
      && intervalsOverlap(anchorInterval, candidateInterval)
    ) {
      results.push({
        event,
        trackId: event.trackId,
        matchType: 'exact',
        distance: { years: 0, months: 0, days: 0, direction: 'same' },
        isExactDate: true,
        isPeriodOverlap: false,
      })
      continue
    }

    if (
      anchorAllowsMatchType('period', matchTypes)
      && anchorIsPeriod
      && candidateIsPeriod
      && intervalsOverlap(anchorInterval, candidateInterval)
    ) {
      results.push({
        event,
        trackId: event.trackId,
        matchType: 'period',
        distance: { years: 0, months: 0, days: 0, direction: 'same' },
        isExactDate: false,
        isPeriodOverlap: true,
      })
      continue
    }

    if (
      anchorAllowsMatchType('exact', matchTypes)
      && anchorIsPeriod
      && !candidateIsPeriod
      && intervalsOverlap(anchorInterval, candidateInterval)
    ) {
      results.push({
        event,
        trackId: event.trackId,
        matchType: 'exact',
        distance: { years: 0, months: 0, days: 0, direction: 'same' },
        isExactDate: true,
        isPeriodOverlap: false,
      })
      continue
    }

    if (dateMatchMode === 'exact') continue

    if (dateMatchMode === 'day') {
      let nearestCandidateUnit: number
      if (candidateInterval.endUnit < anchorInterval.startUnit) {
        nearestCandidateUnit = candidateInterval.endUnit
      } else if (candidateInterval.startUnit > anchorInterval.endUnit) {
        nearestCandidateUnit = candidateInterval.startUnit
      } else {
        nearestCandidateUnit = candidateInterval.startUnit
      }
      if (
        !intervalsOverlap(anchorInterval, candidateInterval)
        && Math.abs(nearestCandidateUnit - anchorInterval.startUnit) <= 1
      ) {
        results.push({
          event,
          trackId: event.trackId,
          matchType: 'proximity',
          distance,
          isExactDate: false,
          isPeriodOverlap: false,
        })
      }
      continue
    }

    if (anchorAllowsMatchType('proximity', matchTypes)) {
      let nearestCandidateUnit: number
      if (candidateInterval.endUnit < anchorInterval.startUnit) {
        nearestCandidateUnit = candidateInterval.endUnit
      } else if (candidateInterval.startUnit > anchorInterval.endUnit) {
        nearestCandidateUnit = candidateInterval.startUnit
      } else {
        nearestCandidateUnit = candidateInterval.startUnit
      }
      const absoluteProximityYears =
        Math.abs(nearestCandidateUnit - anchorInterval.startUnit) / UNIT_YEAR
      if (
        !intervalsOverlap(anchorInterval, candidateInterval)
        && absoluteProximityYears <= proximityYears
      ) {
        results.push({
          event,
          trackId: event.trackId,
          matchType: 'proximity',
          distance,
          isExactDate: false,
          isPeriodOverlap: false,
        })
      }
    }
  }

  return results.sort((left, right) => {
    const leftIsPeriod = candidateHasPeriod(left.event)
    const rightIsPeriod = candidateHasPeriod(right.event)
    if (leftIsPeriod !== rightIsPeriod) return leftIsPeriod ? 1 : -1

    const rank = { exact: 0, period: 1, proximity: 2 }
    const rankDifference = rank[left.matchType] - rank[right.matchType]
    if (rankDifference !== 0) return rankDifference
    const distanceDifference =
      Math.abs(left.distance.years) - Math.abs(right.distance.years)
    if (distanceDifference !== 0) return distanceDifference
    return left.event.startDate.localeCompare(right.event.startDate)
      || left.event.title.localeCompare(right.event.title)
  })
}
