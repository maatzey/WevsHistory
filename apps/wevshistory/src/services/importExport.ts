import Papa from 'papaparse'
import type { ComparisonProject } from '../types/project'
import type { TimelineEvent, DatePrecision } from '../types/event'
import type { Track } from '../types/track'
import type { CsvProjectRow } from '../types/dataSchema'
import { CSV_COLUMNS, DATA_FORMAT_VERSION } from '../types/dataSchema'
import { validateProject } from '../utils/validation'

export interface ImportIssue {
  field: string
  message: string
}

export function serializeProjectJson(project: ComparisonProject): string {
  return JSON.stringify({
    dataFormat: DATA_FORMAT_VERSION,
    project,
  }, null, 2)
}

export function serializeProjectCsv(project: ComparisonProject): string {
  const rows: CsvProjectRow[] = []
  for (const track of project.tracks) {
    const events = track.events
    for (const event of events) {
      const sources = event.sources.length ? event.sources : [null]
      const endDate =
        'endDate' in event && event.endDate !== undefined
          ? event.endDate
          : ''
      const endDatePrecision =
        'endDatePrecision' in event && event.endDatePrecision !== undefined
          ? event.endDatePrecision
          : ''
      for (const source of sources) {
        rows.push({
          schemaVersion: DATA_FORMAT_VERSION,
          projectId: project.id,
          projectTitle: project.title,
          projectDescription: project.description ?? '',
          projectCreatedAt: project.createdAt,
          projectUpdatedAt: project.updatedAt,
          trackId: track.id,
          trackTitle: track.title,
          trackDescription: track.description ?? '',
          trackSubjectType: track.subjectType ?? '',
          trackSortOrder: track.sortOrder,
          eventId: event.id,
          eventTitle: event.title,
          eventDescription: event.description ?? '',
          eventCategory: event.category ?? '',
          eventStartDate: event.startDate,
          eventStartDatePrecision: event.startDatePrecision,
          eventEndDate: endDate,
          eventEndDatePrecision: endDatePrecision,
          eventSourceCitation: source?.citation ?? '',
          eventSourceUrl: source?.url ?? '',
          eventSourceLicense: source?.license ?? '',
        })
      }
    }
  }
  return Papa.unparse({
    fields: [...CSV_COLUMNS],
    data: rows,
  }, {
    quotes: false,
    newline: '\r\n',
  })
}

export function createJsonBlob(project: ComparisonProject) {
  return new Blob([serializeProjectJson(project)], {
    type: 'application/json;charset=utf-8',
  })
}

export function createCsvBlob(project: ComparisonProject) {
  return new Blob([`\uFEFF${serializeProjectCsv(project)} `], {
    type: 'text/csv;charset=utf-8',
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDatePrecision(value: unknown): value is DatePrecision {
  return value === 'year' || value === 'month' || value === 'day'
}

function requiredString(
  record: Record<string, unknown>,
  field: string,
): string | null {
  return typeof record[field] === 'string' ? record[field] : null
}

export function parseProjectJson(text: string): {
  project?: ComparisonProject
  issues: ImportIssue[]
} {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    return { issues: [{ field: 'file', message: 'The JSON file contains invalid JSON.' }] }
  }
  if (!isRecord(parsed) || parsed.dataFormat !== DATA_FORMAT_VERSION) {
    return { issues: [{ field: 'dataFormat', message: 'Unsupported or missing JSON data format version.' }] }
  }
  if (!isRecord(parsed.project)) {
    return { issues: [{ field: 'project', message: 'The JSON document does not contain a project.' }] }
  }

  const raw = parsed.project
  const id = requiredString(raw, 'id')
  const title = requiredString(raw, 'title')
  const createdAt = requiredString(raw, 'createdAt')
  const updatedAt = requiredString(raw, 'updatedAt')
  const tracksValue = raw.tracks
  if (!id || !title || !createdAt || !updatedAt || !Array.isArray(tracksValue)) {
    return { issues: [{ field: 'project', message: 'Required project fields or tracks are missing.' }] }
  }

  const tracks: Track[] = []
  for (const [trackIndex, trackValue] of tracksValue.entries()) {
    if (!isRecord(trackValue)) {
      return { issues: [{ field: `tracks.${trackIndex}`, message: 'A track has an invalid structure.' }] }
    }
    const trackId = requiredString(trackValue, 'id')
    const trackTitle = requiredString(trackValue, 'title')
    const sortOrder = trackValue.sortOrder
    const eventsValue = trackValue.events
    if (!trackId || !trackTitle || typeof sortOrder !== 'number' || !Array.isArray(eventsValue)) {
      return { issues: [{ field: `tracks.${trackIndex}`, message: 'Required track fields are missing.' }] }
    }

    const events: TimelineEvent[] = []
    for (const [eventIndex, eventValue] of eventsValue.entries()) {
      if (!isRecord(eventValue)) {
        return { issues: [{ field: `tracks.${trackIndex}.events.${eventIndex}`, message: 'An event has an invalid structure.' }] }
      }
      const eventId = requiredString(eventValue, 'id')
      const eventTrackId = requiredString(eventValue, 'trackId')
      const eventTitle = requiredString(eventValue, 'title')
      const startDate = requiredString(eventValue, 'startDate')
      const startPrecision = eventValue.startDatePrecision
      if (
        !eventId
        || !eventTrackId
        || !eventTitle
        || !startDate
        || !isDatePrecision(startPrecision)
      ) {
        return { issues: [{ field: `tracks.${trackIndex}.events.${eventIndex}`, message: 'Required event fields are missing or invalid.' }] }
      }

      const sourcesValue = eventValue.sources
      const sources = Array.isArray(sourcesValue)
        ? sourcesValue.filter(isRecord).map((source) => ({
            citation: requiredString(source, 'citation') ?? '',
            url: requiredString(source, 'url') ?? undefined,
            license: requiredString(source, 'license') ?? undefined,
          })).filter((source) => source.citation)
        : []

      const base = {
        id: eventId,
        trackId: eventTrackId,
        title: eventTitle,
        description: requiredString(eventValue, 'description') ?? undefined,
        category: requiredString(eventValue, 'category') ?? undefined,
        sources,
        startDate,
        startDatePrecision: startPrecision,
      }
      const endDate = requiredString(eventValue, 'endDate')
      const endPrecision = eventValue.endDatePrecision
      if (endDate !== null && isDatePrecision(endPrecision)) {
        events.push({ ...base, endDate, endDatePrecision: endPrecision })
      } else {
        events.push(base)
      }
    }
    tracks.push({
      id: trackId,
      title: trackTitle,
      description: requiredString(trackValue, 'description') ?? undefined,
      subjectType: requiredString(trackValue, 'subjectType') ?? undefined,
      sortOrder,
      events,
    })
  }

  const project: ComparisonProject = {
    schemaVersion: DATA_FORMAT_VERSION,
    id,
    title,
    description: requiredString(raw, 'description') ?? undefined,
    createdAt,
    updatedAt,
    tracks,
  }
  const issues = validateProject(project).map((issue) => ({
    field: issue.field,
    message: issue.message,
  }))
  return issues.length ? { issues } : { project, issues: [] }
}

export function parseProjectCsv(text: string): {
  project?: ComparisonProject
  issues: ImportIssue[]
} {
  const parsed = Papa.parse<CsvProjectRow>(text, {
    header: true,
    skipEmptyLines: true,
  })
  if (parsed.errors.length) {
    return {
      issues: parsed.errors.map((error) => ({
        field: `row ${(error.row ?? 0) + 1}`,
        message: error.message,
      })),
    }
  }
  if (!parsed.data.length) {
    return { issues: [{ field: 'file', message: 'The CSV file contains no project rows.' }] }
  }

  const first = parsed.data[0]
  if (Number(first.schemaVersion) !== DATA_FORMAT_VERSION) {
    return { issues: [{ field: 'schemaVersion', message: 'Unsupported or missing CSV schema version.' }] }
  }

  const tracks = new Map<string, Track>()
  const events = new Map<string, TimelineEvent>()
  for (const [rowIndex, row] of parsed.data.entries()) {
    if (!row.trackId || !row.trackTitle) {
      return { issues: [{ field: `row ${rowIndex + 1}`, message: 'Track ID and title are required.' }] }
    }
    if (!tracks.has(row.trackId)) {
      tracks.set(row.trackId, {
        id: row.trackId,
        title: row.trackTitle,
        description: row.trackDescription || undefined,
        subjectType: row.trackSubjectType || undefined,
        sortOrder: Number(row.trackSortOrder),
        events: [],
      })
    }
    if (!row.eventId || !row.eventTitle || !row.eventStartDate || !isDatePrecision(row.eventStartDatePrecision)) {
      return { issues: [{ field: `row ${rowIndex + 1}`, message: 'Required event fields are missing or invalid.' }] }
    }

    let event = events.get(row.eventId)
    if (!event) {
      const base = {
        id: row.eventId,
        trackId: row.trackId,
        title: row.eventTitle,
        description: row.eventDescription || undefined,
        category: row.eventCategory || undefined,
        sources: [] as Array<{ citation: string; url?: string; license?: string }>,
        startDate: row.eventStartDate,
        startDatePrecision: row.eventStartDatePrecision,
      }
      event = row.eventEndDate && isDatePrecision(row.eventEndDatePrecision)
        ? { ...base, endDate: row.eventEndDate, endDatePrecision: row.eventEndDatePrecision }
        : base
      events.set(row.eventId, event)
    }
    if (row.eventSourceCitation) {
      event.sources.push({
        citation: row.eventSourceCitation,
        url: row.eventSourceUrl || undefined,
        license: row.eventSourceLicense || undefined,
      })
    }
  }

  for (const event of events.values()) {
    const track = tracks.get(event.trackId)
    if (track) track.events.push(event)
  }
  const project: ComparisonProject = {
    schemaVersion: DATA_FORMAT_VERSION,
    id: first.projectId || crypto.randomUUID(),
    title: first.projectTitle || 'Untitled comparison',
    description: first.projectDescription || undefined,
    createdAt: first.projectCreatedAt || new Date().toISOString(),
    updatedAt: first.projectUpdatedAt || new Date().toISOString(),
    tracks: [...tracks.values()].sort((left, right) => left.sortOrder - right.sortOrder),
  }
  const issues = validateProject(project).map((issue) => ({
    field: issue.field,
    message: issue.message,
  }))
  return issues.length ? { issues } : { project, issues: [] }
}

export function downloadProjectFile(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}
