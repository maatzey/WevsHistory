import type { Track } from './track'

export const PROJECT_SCHEMA_VERSION = 1 as const

export interface ComparisonProject {
  schemaVersion: typeof PROJECT_SCHEMA_VERSION
  id: string
  title: string
  description?: string
  createdAt: string
  updatedAt: string
  tracks: Track[]
}
