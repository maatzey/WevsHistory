import Papa from 'papaparse'
import type { ComparisonProject } from '../types/project'
import type { TimelineEvent, DatePrecision } from '../types/event'
import type { Track } from '../types/track'
import type { CsvProjectRow } from '../types/dataSchema'
import { CSV_COLUMNS, DATA_FORMAT_VERSION, MEDIA_DATA_FORMAT_VERSION } from '../types/dataSchema'
import type { MediaAsset, RemoteMediaAsset } from '../types/media'
import { validateProject } from '../utils/validation'
import { normalizeDateValue } from '../utils/date'
import {
  getTrackColor,
  getTrackFontFamily,
  getTrackFontStyle,
  getTrackFontWeight,
  isTrackColor,
  isTrackFontFamily,
} from '../utils/trackAppearance'

export interface ImportIssue {
  field: string
  message: string
}

export function serializeProjectJson(
  project: ComparisonProject,
  mediaAssets: readonly MediaAsset[] = [],
): string {
  const projectWithTrackAppearance = {
    ...project,
    tracks: project.tracks.map((track, index) => ({
      ...track,
      color: getTrackColor(track.color, index),
      fontFamily: getTrackFontFamily(track.fontFamily),
      bold: getTrackFontWeight(index, track.bold) === 700,
      italic: getTrackFontStyle(index, track.italic) === 'italic',
    })),
  }
  if (mediaAssets.length === 0 && !project.tracks.some((track) =>
    track.events.some((event) => event.mediaIds?.length),
  )) {
    return JSON.stringify({
      dataFormat: DATA_FORMAT_VERSION,
      project: projectWithTrackAppearance,
    }, null, 2)
  }

  const media = mediaAssets.map((asset) => {
    const metadata = {
      id: asset.id,
      type: asset.type,
      filename: asset.filename,
      mimeType: asset.mimeType,
      caption: asset.caption,
      credit: asset.credit,
      author: asset.author,
      license: asset.license,
      sourcePageUrl: asset.sourcePageUrl,
      sortOrder: asset.sortOrder,
      isPrimary: asset.isPrimary,
      ...(asset.type === 'remote' ? { url: (asset as RemoteMediaAsset).url } : {}),
    }
    return metadata
  })
  return JSON.stringify({
    dataFormat: MEDIA_DATA_FORMAT_VERSION,
    project: projectWithTrackAppearance,
    media,
  }, null, 2)
}

export function serializeProjectCsv(project: ComparisonProject): string {
  const rows: CsvProjectRow[] = []
  for (const [trackIndex, track] of project.tracks.entries()) {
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
          projectTitle: project.title,
          projectCreatedAt: project.createdAt,
          projectUpdatedAt: project.updatedAt,
          trackId: track.id,
          trackTitle: track.title,
          trackColor: getTrackColor(track.color, trackIndex),
          trackFontFamily: getTrackFontFamily(track.fontFamily),
          trackBold: getTrackFontWeight(trackIndex, track.bold) === 700,
          trackItalic: getTrackFontStyle(trackIndex, track.italic) === 'italic',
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
  const exportedProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  }
  return new Blob([serializeProjectJson(exportedProject)], {
    type: 'application/json;charset=utf-8',
  })
}

export function createMediaJsonBlob(
  project: ComparisonProject,
  mediaAssets: readonly MediaAsset[],
) {
  const exportedProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  }
  return new Blob([serializeProjectJson(exportedProject, mediaAssets)], {
    type: 'application/json;charset=utf-8',
  })
}

export function createCsvBlob(project: ComparisonProject) {
  const exportedProject = {
    ...project,
    updatedAt: new Date().toISOString(),
  }
  return new Blob([`\uFEFF${serializeProjectCsv(exportedProject)} `], {
    type: 'text/csv;charset=utf-8',
  })
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDatePrecision(value: unknown): value is DatePrecision {
  if (typeof value !== 'string') return false
  const normalized = value.trim().toLowerCase()
  return normalized === 'year' || normalized === 'month' || normalized === 'day'
}

function normalizeDatePrecision(value: unknown): DatePrecision {
  return typeof value === 'string'
    ? value.trim().toLowerCase() as DatePrecision
    : 'year'
}

function parseCsvBoolean(value: string | boolean | undefined): boolean | null | undefined {
  if (value === undefined || value === '') return undefined
  if (typeof value === 'boolean') return value
  if (value.toLowerCase() === 'true') return true
  if (value.toLowerCase() === 'false') return false
  return null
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
  if (!isRecord(parsed) ||
    (parsed.dataFormat !== DATA_FORMAT_VERSION && parsed.dataFormat !== MEDIA_DATA_FORMAT_VERSION)) {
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
    const color = trackValue.color
    const fontFamily = trackValue.fontFamily
    const bold = trackValue.bold
    const italic = trackValue.italic
    const eventsValue = trackValue.events
    if (!trackId || !trackTitle || typeof sortOrder !== 'number' || !Array.isArray(eventsValue)) {
      return { issues: [{ field: `tracks.${trackIndex}`, message: 'Required track fields are missing.' }] }
    }
    if (color !== undefined && !isTrackColor(color)) {
      return { issues: [{ field: `tracks.${trackIndex}.color`, message: 'Track color must be a six-digit hexadecimal color.' }] }
    }
    if (fontFamily !== undefined && !isTrackFontFamily(fontFamily)) {
      return { issues: [{ field: `tracks.${trackIndex}.fontFamily`, message: 'Track font must be one of the supported fonts.' }] }
    }
    if (bold !== undefined && typeof bold !== 'boolean') {
      return { issues: [{ field: `tracks.${trackIndex}.bold`, message: 'Track bold style must be a boolean.' }] }
    }
    if (italic !== undefined && typeof italic !== 'boolean') {
      return { issues: [{ field: `tracks.${trackIndex}.italic`, message: 'Track italic style must be a boolean.' }] }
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
      const mediaIdsValue = eventValue.mediaIds
      if (mediaIdsValue !== undefined && !Array.isArray(mediaIdsValue)) {
        return {
          issues: [{
            field: `tracks.${trackIndex}.events.${eventIndex}.mediaIds`,
            message: 'Media IDs must be an array.',
          }],
        }
      }
      if (Array.isArray(mediaIdsValue) && mediaIdsValue.some((value) =>
        typeof value !== 'string' || !value.trim(),
      )) {
        return {
          issues: [{
            field: `tracks.${trackIndex}.events.${eventIndex}.mediaIds`,
            message: 'Media IDs must be non-empty strings.',
          }],
        }
      }
      const mediaIds = Array.isArray(mediaIdsValue)
        ? [...new Set(mediaIdsValue as string[])]
        : undefined

      const base = {
        id: eventId,
        trackId: eventTrackId,
        title: eventTitle,
        description: requiredString(eventValue, 'description') ?? undefined,
        category: requiredString(eventValue, 'category') ?? undefined,
        sources,
        mediaIds,
        startDate: normalizeDateValue(startDate, normalizeDatePrecision(startPrecision)),
        startDatePrecision: normalizeDatePrecision(startPrecision),
      }
      const endDate = requiredString(eventValue, 'endDate')
      const endPrecision = eventValue.endDatePrecision
      if (endDate !== null && isDatePrecision(endPrecision)) {
        events.push({
          ...base,
          endDate: normalizeDateValue(endDate, normalizeDatePrecision(endPrecision)),
          endDatePrecision: normalizeDatePrecision(endPrecision),
        })
      } else {
        events.push(base)
      }
    }
    tracks.push({
      id: trackId,
      title: trackTitle,
      sortOrder,
      color: getTrackColor(isTrackColor(color) ? color : undefined, trackIndex),
      fontFamily: getTrackFontFamily(isTrackFontFamily(fontFamily) ? fontFamily : undefined),
      bold: typeof bold === 'boolean' ? bold : trackIndex % 3 === 0,
      italic: typeof italic === 'boolean' ? italic : trackIndex % 3 === 2,
      events,
    })
  }

  const project: ComparisonProject = {
    id,
    title,
    createdAt,
    updatedAt,
    tracks,
  }
  const issues: ImportIssue[] = validateProject(project).map((issue) => ({
    field: issue.field,
    message: issue.message,
  }))
  if (parsed.dataFormat === MEDIA_DATA_FORMAT_VERSION) {
    if (parsed.media !== undefined && !Array.isArray(parsed.media)) {
      issues.push({ field: 'media', message: 'The media metadata must be an array.' })
    } else if (Array.isArray(parsed.media)) {
      const mediaIds = new Set<string>()
      for (const [index, mediaValue] of parsed.media.entries()) {
        if (!isRecord(mediaValue)) {
          issues.push({ field: `media.${index}`, message: 'A media entry is invalid.' })
          continue
        }
        const mediaId = requiredString(mediaValue, 'id')
        const mediaType = mediaValue.type
        const mimeType = mediaValue.mimeType
        if (!mediaId) {
          issues.push({ field: `media.${index}.id`, message: 'A media ID is required.' })
        } else if (mediaIds.has(mediaId)) {
          issues.push({ field: `media.${index}.id`, message: 'Media IDs must be unique.' })
        } else {
          mediaIds.add(mediaId)
        }
        if (mediaType !== 'local' && mediaType !== 'remote') {
          issues.push({ field: `media.${index}.type`, message: 'Media type must be local or remote.' })
        }
        if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') {
          issues.push({ field: `media.${index}.mimeType`, message: 'Only JPG and PNG media are supported.' })
        }
        if (mediaType === 'remote') {
          const url = requiredString(mediaValue, 'url')
          if (!url || !/^https?:\/\//i.test(url)) {
            issues.push({ field: `media.${index}.url`, message: 'A remote media URL must use HTTP or HTTPS.' })
          }
        }
      }
      const referencedIds = new Set(project.tracks.flatMap((track) =>
        track.events.flatMap((event) => event.mediaIds ?? []),
      ))
      for (const mediaId of referencedIds) {
        if (!mediaIds.has(mediaId)) {
          issues.push({
            field: `mediaIds.${mediaId}`,
            message: 'An event references missing media metadata.',
          })
        }
      }
    }
  }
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

  const tracks = new Map<string, Track>()
  const events = new Map<string, TimelineEvent>()
  for (const [rowIndex, row] of parsed.data.entries()) {
    if (!row.trackId || !row.trackTitle) {
      return { issues: [{ field: `row ${rowIndex + 1}`, message: 'Track ID and title are required.' }] }
    }
    if (row.trackColor && !isTrackColor(row.trackColor)) {
      return { issues: [{ field: `row ${rowIndex + 1}.trackColor`, message: 'Track color must be a six-digit hexadecimal color.' }] }
    }
    if (row.trackFontFamily && !isTrackFontFamily(row.trackFontFamily)) {
      return { issues: [{ field: `row ${rowIndex + 1}.trackFontFamily`, message: 'Track font must be one of the supported fonts.' }] }
    }
    const trackBold = parseCsvBoolean(row.trackBold)
    if (trackBold === null) {
      return { issues: [{ field: `row ${rowIndex + 1}.trackBold`, message: 'Track bold style must be true or false.' }] }
    }
    const trackItalic = parseCsvBoolean(row.trackItalic)
    if (trackItalic === null) {
      return { issues: [{ field: `row ${rowIndex + 1}.trackItalic`, message: 'Track italic style must be true or false.' }] }
    }
    if (!tracks.has(row.trackId)) {
      tracks.set(row.trackId, {
        id: row.trackId,
        title: row.trackTitle,
        sortOrder: Number(row.trackSortOrder),
        color: getTrackColor(row.trackColor || undefined, tracks.size),
        fontFamily: getTrackFontFamily(row.trackFontFamily),
        bold: trackBold ?? tracks.size % 3 === 0,
        italic: trackItalic ?? tracks.size % 3 === 2,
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
        startDate: normalizeDateValue(
          row.eventStartDate,
          normalizeDatePrecision(row.eventStartDatePrecision),
        ),
        startDatePrecision: normalizeDatePrecision(row.eventStartDatePrecision),
      }
      event = row.eventEndDate && isDatePrecision(row.eventEndDatePrecision)
        ? {
            ...base,
            endDate: normalizeDateValue(
              row.eventEndDate,
              normalizeDatePrecision(row.eventEndDatePrecision),
            ),
            endDatePrecision: normalizeDatePrecision(row.eventEndDatePrecision),
          }
        : base
      events.set(row.eventId, event)
    }
    if (row.eventSourceCitation) {
      event.sources.push({
        citation: row.eventSourceCitation,
        url: row.eventSourceUrl || undefined,
      })
    }
  }

  for (const event of events.values()) {
    const track = tracks.get(event.trackId)
    if (track) track.events.push(event)
  }
  const project: ComparisonProject = {
    id: crypto.randomUUID(),
    title: first.projectTitle || 'Untitled comparison',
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
