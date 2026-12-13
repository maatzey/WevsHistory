import type { Track } from './track'

export interface ComparisonProject {
  schemaVersion: 1
  id: string
  title: string
  description?: string
  createdAt: string
  updatedAt: string
  tracks: Track[]
}
