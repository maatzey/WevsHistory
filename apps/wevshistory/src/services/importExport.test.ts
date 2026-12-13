import { describe, expect, it } from 'vitest'
import type { ComparisonProject } from '../types/project'
import { parseProjectCsv, parseProjectJson, serializeProjectCsv, serializeProjectJson } from './importExport'

const project: ComparisonProject = {
  schemaVersion: 1,
  id: 'project-1',
  title: 'Polska i sąsiedzi',
  createdAt: '2026-12-13T18:00:00Z',
  updatedAt: '2026-12-13T18:00:00Z',
  tracks: [{
    id: 'track-1',
    title: 'Gdańsk',
    sortOrder: 0,
    events: [{
      id: 'event-1',
      trackId: 'track-1',
      title: 'Założenie',
      description: 'Opis ze znakiem: ą, ć, ę',
      sources: [{ citation: 'Źródło archiwalne', url: 'https://example.test' }],
      startDate: '1260',
      startDatePrecision: 'year',
      endDate: '1261',
      endDatePrecision: 'year',
    }],
  }],
}

describe('import/export serialization', () => {
  it('exports a versioned JSON document', () => {
    const parsed = JSON.parse(serializeProjectJson(project))
    expect(parsed.dataFormat).toBe(1)
    expect(parsed.project.title).toBe('Polska i sąsiedzi')
  })

  it('exports CSV headers and Polish characters', () => {
    const csv = serializeProjectCsv(project)
    expect(csv).toContain('eventStartDatePrecision')
    expect(csv).toContain('Gdańsk')
    expect(csv).toContain('Źródło archiwalne')
  })

  it('round trips JSON and CSV project data', () => {
    const jsonResult = parseProjectJson(serializeProjectJson(project))
    expect(jsonResult.issues).toEqual([])
    expect(jsonResult.project?.tracks[0].events[0].title).toBe('Założenie')

    const csvResult = parseProjectCsv(serializeProjectCsv(project))
    expect(csvResult.issues).toEqual([])
    expect(csvResult.project?.tracks[0].title).toBe('Gdańsk')
  })
})
