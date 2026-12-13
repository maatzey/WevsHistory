import type { DatePrecision } from '../types/event'

export interface DateParts {
  year: number
  month?: number
  day?: number
}

export function parseDateValue(value: string, precision: DatePrecision): DateParts | null {
  if (precision === 'year') {
    const match = /^([1-9]\d{3})$/.exec(value)
    if (!match) return null
    return { year: Number(match[1]) }
  }

  if (precision === 'month') {
    const match = /^([1-9]\d{3})-(0[1-9]|1[0-2])$/.exec(value)
    if (!match) return null
    return { year: Number(match[1]), month: Number(match[2]) }
  }

  const match = /^([1-9]\d{3})-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.exec(value)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  if (day > daysInMonth) return null

  return { year, month, day }
}

export function compareDateParts(
  startValue: string,
  startPrecision: DatePrecision,
  endValue: string,
  endPrecision: DatePrecision,
): number | null {
  const start = parseDateValue(startValue, startPrecision)
  const end = parseDateValue(endValue, endPrecision)
  if (!start || !end) return null

  if (start.year !== end.year) return start.year < end.year ? -1 : 1
  if (startPrecision === 'year' || endPrecision === 'year') return 0
  if (start.month !== end.month) return start.month! < end.month! ? -1 : 1
  if (startPrecision === 'month' || endPrecision === 'month') return 0
  if (start.day !== end.day) return start.day! < end.day! ? -1 : 1
  return 0
}
