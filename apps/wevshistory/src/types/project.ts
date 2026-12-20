import type { Track } from './track'

export interface ComparisonProject {
  id: string
  title: string
  titlePl?: string
  titleEn?: string
  createdAt: string
  updatedAt: string
  tracks: Track[]
}
