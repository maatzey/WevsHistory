import type { ComparisonProject } from './project'
import type { DatePrecision } from './event'

export const DATA_FORMAT_VERSION = 1 as const

export const CSV_COLUMNS = [
  'schemaVersion',
  'projectId',
  'projectTitle',
  'projectDescription',
  'projectCreatedAt',
  'projectUpdatedAt',
  'trackId',
  'trackTitle',
  'trackDescription',
  'trackSubjectType',
  'trackSortOrder',
  'eventId',
  'eventTitle',
  'eventDescription',
  'eventCategory',
  'eventStartDate',
  'eventStartDatePrecision',
  'eventEndDate',
  'eventEndDatePrecision',
  'eventSourceCitation',
  'eventSourceUrl',
  'eventSourceLicense',
] as const

export type CsvColumn = (typeof CSV_COLUMNS)[number]

export interface CsvProjectRow {
  schemaVersion: number
  projectId: string
  projectTitle: string
  projectDescription: string
  projectCreatedAt: string
  projectUpdatedAt: string
  trackId: string
  trackTitle: string
  trackDescription: string
  trackSubjectType: string
  trackSortOrder: number
  eventId: string
  eventTitle: string
  eventDescription: string
  eventCategory: string
  eventStartDate: string
  eventStartDatePrecision: DatePrecision
  eventEndDate: string
  eventEndDatePrecision: DatePrecision | ''
  eventSourceCitation: string
  eventSourceUrl: string
  eventSourceLicense: string
}

export interface DataFormatDocument {
  dataFormat: typeof DATA_FORMAT_VERSION
  project: ComparisonProject
}
