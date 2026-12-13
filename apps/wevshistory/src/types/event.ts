export type DatePrecision = 'year' | 'month' | 'day'

export interface SourceCitation {
  citation: string
  url?: string
  license?: string
}

interface EventDetails {
  id: string
  trackId: string
  title: string
  description?: string
  category?: string
  sources: SourceCitation[]
}

interface PointEventDate {
  startDate: string
  startDatePrecision: DatePrecision
  endDate?: never
  endDatePrecision?: never
}

interface PeriodEventDate {
  startDate: string
  startDatePrecision: DatePrecision
  endDate: string
  endDatePrecision: DatePrecision
}

export type TimelineEvent = EventDetails & (PointEventDate | PeriodEventDate)
