import { describe, expect, it } from 'vitest'
import Papa from 'papaparse'
import type { ComparisonProject } from '../types/project'
import {
  createCsvBlob,
  createJsonBlob,
  parseProjectCsv,
  parseProjectJson,
  serializeProjectCsv,
  serializeProjectJson,
} from './importExport'

const project: ComparisonProject = {
  id: 'project-1',
  title: 'Polska i sąsiedzi',
  createdAt: '2026-12-13T18:00:00Z',
  updatedAt: '2026-12-13T18:00:00Z',
  tracks: [{
    id: 'track-1',
    title: 'Gdańsk',
    sortOrder: 0,
    color: '#315f7d',
    fontFamily: 'Georgia, serif',
    bold: false,
    italic: true,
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
  it('exports and imports media metadata in dataFormat 2 while keeping CSV unchanged', () => {
    const mediaProject: ComparisonProject = {
      ...project,
      tracks: [{
        ...project.tracks[0],
        events: [{
          ...project.tracks[0].events[0],
          mediaIds: ['remote-1', 'local-1'],
        }],
      }],
    }
    const remote = {
      id: 'remote-1',
      type: 'remote' as const,
      url: 'https://example.test/photo.jpg',
      mimeType: 'image/jpeg' as const,
      caption: 'A photograph',
      sortOrder: 0,
      isPrimary: true,
    }
    const local = {
      id: 'local-1',
      type: 'local' as const,
      filename: 'photo.png',
      mimeType: 'image/png' as const,
      blob: new Blob(['png'], { type: 'image/png' }),
      sortOrder: 1,
      isPrimary: false,
    }

    const json = serializeProjectJson(mediaProject, [remote, local])
    expect(JSON.parse(json).dataFormat).toBe(2)
    expect(JSON.parse(json).media).toHaveLength(2)
    expect(json).not.toContain('Base64')
    expect(parseProjectJson(json).issues).toEqual([])

    const csv = serializeProjectCsv(mediaProject)
    expect(csv).not.toContain('remote-1')
    expect(csv).not.toContain('mediaIds')
  })

  it('imports JSON v1 events with optional mediaIds and leaves CSV v1 compatible', () => {
    const withMediaIds = JSON.parse(serializeProjectJson(project))
    withMediaIds.project.tracks[0].events[0].mediaIds = ['media-1', 'media-2', 'media-1']

    const jsonResult = parseProjectJson(JSON.stringify(withMediaIds))

    expect(jsonResult.issues).toEqual([])
    expect(jsonResult.project?.tracks[0].events[0].mediaIds)
      .toEqual(['media-1', 'media-2'])

    const csvResult = parseProjectCsv(serializeProjectCsv(project))
    expect(csvResult.issues).toEqual([])
    expect(csvResult.project?.tracks[0].events[0].mediaIds).toBeUndefined()
  })

  it('exports a versioned JSON document', () => {
    const parsed = JSON.parse(serializeProjectJson(project))
    expect(parsed.dataFormat).toBe(1)
    expect(parsed.project.title).toBe('Polska i sąsiedzi')
  })

  it('exports CSV headers and Polish characters', () => {
    const csv = serializeProjectCsv(project)
    expect(csv).toContain('eventStartDatePrecision')
    expect(csv).toContain('trackColor')
    expect(csv).toContain('trackFontFamily')
    expect(csv).toContain('Gdańsk')
    expect(csv).toContain('Źródło archiwalne')
    expect(csv).not.toContain('schemaVersion')
    expect(csv).not.toContain('projectId')
    expect(csv).not.toContain('projectDescription')
    expect(csv).not.toContain('trackDescription')
    expect(csv).not.toContain('trackSubjectType')
    expect(csv).not.toContain('eventSourceLicense')
  })

  it('refreshes projectUpdatedAt when JSON or CSV is exported', async () => {
    const jsonText = await createJsonBlob(project).text()
    const jsonDocument = JSON.parse(jsonText)
    expect(jsonDocument.project.updatedAt).not.toBe(project.updatedAt)
    expect(jsonDocument.project.createdAt).toBe(project.createdAt)

    const csvText = await createCsvBlob(project).text()
    const csvResult = parseProjectCsv(csvText.replace(/^\uFEFF/, '').trim())
    expect(csvResult.project?.updatedAt).not.toBe(project.updatedAt)
    expect(csvResult.project?.createdAt).toBe(project.createdAt)
  })

  it('round trips JSON and CSV project data', () => {
    const jsonResult = parseProjectJson(serializeProjectJson(project))
    expect(jsonResult.issues).toEqual([])
    expect(jsonResult.project?.tracks[0].events[0].title).toBe('Założenie')
    expect(jsonResult.project?.tracks[0].color).toBe('#315f7d')
    expect(jsonResult.project?.tracks[0].fontFamily).toBe('Georgia, serif')
    expect(jsonResult.project?.tracks[0].bold).toBe(false)
    expect(jsonResult.project?.tracks[0].italic).toBe(true)

    const csvResult = parseProjectCsv(serializeProjectCsv(project))
    expect(csvResult.issues).toEqual([])
    expect(csvResult.project?.tracks[0].title).toBe('Gdańsk')
    expect(csvResult.project?.tracks[0].color).toBe('#315f7d')
    expect(csvResult.project?.tracks[0].fontFamily).toBe('Georgia, serif')
    expect(csvResult.project?.tracks[0].bold).toBe(false)
    expect(csvResult.project?.tracks[0].italic).toBe(true)
  })

  it('ignores a legacy trackSubjectType column in CSV imports', () => {
    const csv = serializeProjectCsv(project)
    const lines = csv.split('\r\n')
    lines[0] = `${lines[0]},trackSubjectType`
    for (let index = 1; index < lines.length; index += 1) {
      lines[index] = `${lines[index]},country`
    }

    const csvResult = parseProjectCsv(lines.join('\r\n'))
    expect(csvResult.issues).toEqual([])
    expect(csvResult.project?.tracks[0].title).toBe('Gdańsk')
  })

  it('round trips negative BCE years in JSON and CSV', () => {
    const bceProject: ComparisonProject = {
      ...project,
      tracks: [{
        ...project.tracks[0],
        events: [{
          ...project.tracks[0].events[0],
          id: 'bce-event',
          title: 'Early event',
          startDate: '-0438',
          startDatePrecision: 'year',
          endDate: '-0437',
          endDatePrecision: 'year',
        }],
      }],
    }

    const jsonResult = parseProjectJson(serializeProjectJson(bceProject))
    expect(jsonResult.issues).toEqual([])
    expect(jsonResult.project?.tracks[0].events[0].startDate).toBe('-438')

    const csvResult = parseProjectCsv(serializeProjectCsv(bceProject))
    expect(csvResult.issues).toEqual([])
    expect(csvResult.project?.tracks[0].events[0].startDate).toBe('-438')
  })

  it('ignores unknown JSON fields', () => {
    const withExtraFields = JSON.parse(serializeProjectJson(project))
    withExtraFields.extraProjectField = 'ignored'
    withExtraFields.project.extraProjectField = 'ignored'
    withExtraFields.project.tracks[0].extraTrackField = 'ignored'
    withExtraFields.project.tracks[0].events[0].extraEventField = 'ignored'

    const result = parseProjectJson(JSON.stringify(withExtraFields))

    expect(result.issues).toEqual([])
    expect(result.project?.title).toBe(project.title)
    expect(result.project?.tracks[0].title).toBe(project.tracks[0].title)
  })

  it('ignores unknown CSV columns', () => {
    const csv = serializeProjectCsv(project)
    const [headers, ...rows] = csv.split('\r\n')
    const csvWithExtraColumn = [
      `${headers},unusedColumn`,
      ...rows.map((row) => `${row},"ignored value"`),
    ].join('\r\n')

    const result = parseProjectCsv(csvWithExtraColumn)

    expect(result.issues).toEqual([])
    expect(result.project?.title).toBe(project.title)
    expect(result.project?.tracks[0].title).toBe(project.tracks[0].title)
  })

  it('imports older CSV files without track appearance columns', () => {
    const rows = Papa.parse<string[]>(serializeProjectCsv(project), { skipEmptyLines: true }).data
    const appearanceColumns = ['trackColor', 'trackFontFamily', 'trackBold', 'trackItalic']
      .map((column) => rows[0].indexOf(column))
    const legacyCsv = Papa.unparse(rows.map((row) =>
      row.filter((_, columnIndex) => !appearanceColumns.includes(columnIndex)),
    ))

    const result = parseProjectCsv(legacyCsv)

    expect(result.issues).toEqual([])
    expect(result.project?.tracks[0].color).toBe('#b54732')
    expect(result.project?.tracks[0].fontFamily).toBe('Arial, Helvetica, sans-serif')
    expect(result.project?.tracks[0].bold).toBe(true)
    expect(result.project?.tracks[0].italic).toBe(false)
  })

  it('assigns default appearance to older JSON tracks without appearance fields', () => {
    const legacy = JSON.parse(serializeProjectJson(project))
    delete legacy.project.tracks[0].color
    delete legacy.project.tracks[0].fontFamily
    delete legacy.project.tracks[0].bold
    delete legacy.project.tracks[0].italic

    const result = parseProjectJson(JSON.stringify(legacy))

    expect(result.issues).toEqual([])
    expect(result.project?.tracks[0].color).toBe('#b54732')
    expect(result.project?.tracks[0].fontFamily).toBe('Arial, Helvetica, sans-serif')
    expect(result.project?.tracks[0].bold).toBe(true)
    expect(result.project?.tracks[0].italic).toBe(false)
  })
})
