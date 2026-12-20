import type { TimelineEvent } from './event'

export interface Track {
  id: string
  title: string
  titlePl?: string
  titleEn?: string
  sortOrder: number
  color?: string
  fontFamily?: string
  bold?: boolean
  italic?: boolean
  events: TimelineEvent[]
}
