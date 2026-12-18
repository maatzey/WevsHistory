import type { DatePrecision } from '../types/event'

export interface DateParts {
  year: number
  month?: number
  day?: number
}

function daysInMonth(year: number, month: number) {
  if (month === 2) {
    const prolepticLeap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)
    return prolepticLeap ? 29 : 28
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31
}

export function parseDateValue(value: string, precision: DatePrecision): DateParts | null {
  const normalizedValue = value
    .trim()
    .replace(/\s+(?:year|month|day)$/i, '')
    .replace(/^-(0+)(\d+)$/, (_, zeros: string, digits: string) => `-${Number(`${zeros}${digits}`)}`)
    .replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, year: string, month: string, day: string) =>
      `${Number(year)}-${month}-${day}`,
    )
    .replace(/^(\d{4})-(\d{2})$/, (_, year: string, month: string) =>
      `${Number(year)}-${month}`,
    )
    .replace(/^(\d{4})$/, (_, year: string) => String(Number(year)))

  const valueWithoutYearPrefix = normalizedValue

  if (precision === 'year') {
    const match = /^([1-9]\d*|-[1-9]\d*)$/.exec(valueWithoutYearPrefix)
    if (!match) return null
    return { year: Number(match[1]) }
  }

  if (precision === 'month') {
    const match = /^([1-9]\d*|-[1-9]\d*)-(0[1-9]|1[0-2])$/.exec(valueWithoutYearPrefix)
    if (!match) return null
    return { year: Number(match[1]), month: Number(match[2]) }
  }

  const match = /^([1-9]\d*|-[1-9]\d*)-(0[1-9]|1[0-2])-([0-2]\d|3[01])$/.exec(valueWithoutYearPrefix)
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  if (day > daysInMonth(year, month)) return null

  return { year, month, day }
}

export function normalizeDateValue(value: string, precision: DatePrecision): string {
  const parts = parseDateValue(value, precision)
  if (!parts) return value.trim()
  if (precision === 'year') return String(parts.year)
  if (precision === 'month') {
    return `${parts.year}-${String(parts.month).padStart(2, '0')}`
  }
  return `${parts.year}-${String(parts.month).padStart(2, '0')}-${String(parts.day).padStart(2, '0')}`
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
