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
  titlePl?: string
  titleEn?: string
  description?: string
  descriptionPl?: string
  descriptionEn?: string
  category?: string
  categoryPl?: string
  categoryEn?: string
  sources: SourceCitation[]
  mediaIds?: string[]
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
