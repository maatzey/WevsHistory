import type { TimelineEvent } from './event'

export interface Track {
  id: string
  title: string
  sortOrder: number
  color?: string
  fontFamily?: string
  bold?: boolean
  italic?: boolean
  events: TimelineEvent[]
}
