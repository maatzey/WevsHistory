import type { TimelineEvent } from './event'

export interface Track {
  id: string
  title: string
  description?: string
  subjectType?: string
  sortOrder: number
  events: TimelineEvent[]
}
