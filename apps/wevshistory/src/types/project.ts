import type { Track } from './track'

export interface ComparisonProject {
  id: string
  title: string
  createdAt: string
  updatedAt: string
  tracks: Track[]
}
