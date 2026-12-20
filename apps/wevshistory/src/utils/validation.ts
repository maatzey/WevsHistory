import type { TimelineEvent } from '../types/event'
import type { ComparisonProject } from '../types/project'
import type { Track } from '../types/track'
import type { MediaAsset } from '../types/media'
import {
  MAX_MEDIA_BYTES,
  SUPPORTED_MEDIA_MIME_TYPES,
} from '../types/media'
import { compareDateParts, parseDateValue } from './date'
import { isTrackColor, isTrackFontFamily } from './trackAppearance'

export interface ValidationIssue {
  field: string
  message: string
}

export function validateDate(
  value: string,
  precision: TimelineEvent['startDatePrecision'],
  field = 'date',
): ValidationIssue[] {
  if (!value.trim()) {
    return [{ field, message: 'A date is required.' }]
  }
  if (!parseDateValue(value, precision)) {
    return [{ field, message: `Enter a valid ${precision}-precision date.` }]
  }
  return []
}

export function validateDateRange(
  startValue: string,
  startPrecision: TimelineEvent['startDatePrecision'],
  endValue: string,
  endPrecision: TimelineEvent['startDatePrecision'],
): ValidationIssue[] {
  const issues = [
    ...validateDate(startValue, startPrecision, 'startDate'),
    ...validateDate(endValue, endPrecision, 'endDate'),
  ]
  if (issues.length) return issues

  const comparison = compareDateParts(
    startValue,
    startPrecision,
    endValue,
    endPrecision,
  )
  if (comparison !== null && comparison > 0) {
    return [{ field: 'endDate', message: 'The end date must not be earlier than the start date.' }]
  }
  return issues
}

export function validateTrack(track: Track): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!track.id.trim()) issues.push({ field: 'id', message: 'A stable track ID is required.' })
  if (!track.title.trim()) issues.push({ field: 'title', message: 'A track title is required.' })
  if (track.color !== undefined && !isTrackColor(track.color)) {
    issues.push({ field: 'color', message: 'Track color must be a six-digit hexadecimal color.' })
  }
  if (track.fontFamily !== undefined && !isTrackFontFamily(track.fontFamily)) {
    issues.push({ field: 'fontFamily', message: 'Track font must be one of the supported fonts.' })
  }
  if (track.bold !== undefined && typeof track.bold !== 'boolean') {
    issues.push({ field: 'bold', message: 'Track bold style must be a boolean.' })
  }
  if (track.italic !== undefined && typeof track.italic !== 'boolean') {
    issues.push({ field: 'italic', message: 'Track italic style must be a boolean.' })
  }
  if (!Number.isInteger(track.sortOrder) || track.sortOrder < 0) {
    issues.push({ field: 'sortOrder', message: 'Track sort order must be a non-negative integer.' })
  }
  for (const event of track.events) {
    issues.push(...validateEvent(event, new Set([track.id])))
  }
  return issues
}

export function validateMediaAsset(media: MediaAsset): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!media.id.trim()) {
    issues.push({ field: 'id', message: 'A stable media asset ID is required.' })
  }
  if (!SUPPORTED_MEDIA_MIME_TYPES.includes(media.mimeType)) {
    issues.push({ field: 'mimeType', message: 'Only JPG and PNG images are supported.' })
  }
  if (!Number.isInteger(media.sortOrder) || media.sortOrder < 0) {
    issues.push({ field: 'sortOrder', message: 'Media sort order must be a non-negative integer.' })
  }
  if (typeof media.isPrimary !== 'boolean') {
    issues.push({ field: 'isPrimary', message: 'Media primary status must be a boolean.' })
  }
  if (media.sourcePageUrl) {
    try {
      const url = new URL(media.sourcePageUrl)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        issues.push({ field: 'sourcePageUrl', message: 'The source page URL must use HTTP or HTTPS.' })
      }
    } catch {
      issues.push({ field: 'sourcePageUrl', message: 'The source page URL is invalid.' })
    }
  }
  if (media.type === 'local') {
    if (!(media.blob instanceof Blob)) {
      issues.push({ field: 'blob', message: 'A local media asset requires an image Blob.' })
    } else {
      if (media.blob.size > MAX_MEDIA_BYTES) {
        issues.push({ field: 'blob', message: 'A local image may not exceed 5 MB.' })
      }
      if (media.blob.type && media.blob.type !== media.mimeType) {
        issues.push({ field: 'blob', message: 'The image Blob type does not match its MIME type.' })
      }
    }
  } else {
    try {
      const url = new URL(media.url)
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        issues.push({ field: 'url', message: 'The remote image URL must use HTTP or HTTPS.' })
      }
    } catch {
      issues.push({ field: 'url', message: 'The remote image URL is invalid.' })
    }
  }
  return issues
}

export function validateEvent(
  event: TimelineEvent,
  validTrackIds: ReadonlySet<string>,
): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!event.id.trim()) issues.push({ field: 'id', message: 'A stable event ID is required.' })
  if (!validTrackIds.has(event.trackId)) {
    issues.push({ field: 'trackId', message: 'The selected track does not belong to this project.' })
  }
  if (!event.title.trim()) issues.push({ field: 'title', message: 'An event title is required.' })

  issues.push(...validateDate(event.startDate, event.startDatePrecision, 'startDate'))
  if ('endDate' in event && event.endDate !== undefined) {
    issues.push(...validateDateRange(
      event.startDate,
      event.startDatePrecision,
      event.endDate,
      event.endDatePrecision,
    ))
  }
  if (event.mediaIds !== undefined) {
    if (!Array.isArray(event.mediaIds)) {
      issues.push({ field: 'mediaIds', message: 'Media IDs must be an array.' })
    } else {
      const seen = new Set<string>()
      event.mediaIds.forEach((mediaId, index) => {
        if (typeof mediaId !== 'string' || !mediaId.trim()) {
          issues.push({ field: `mediaIds.${index}`, message: 'A media ID must be a non-empty string.' })
        } else if (seen.has(mediaId)) {
          issues.push({ field: `mediaIds.${index}`, message: 'Media IDs must not be duplicated on an event.' })
        } else {
          seen.add(mediaId)
        }
      })
    }
  }
  for (const [index, source] of event.sources.entries()) {
    if (!source.citation.trim()) {
      issues.push({ field: `sources.${index}.citation`, message: 'A source citation is required.' })
    }
  }
  return issues
}

export function validateProject(project: ComparisonProject): ValidationIssue[] {
  const issues: ValidationIssue[] = []
  if (!project.id.trim()) issues.push({ field: 'id', message: 'A stable project ID is required.' })
  if (!project.title.trim()) issues.push({ field: 'title', message: 'A project title is required.' })
  if (!project.createdAt.trim()) {
    issues.push({ field: 'createdAt', message: 'A project creation timestamp is required.' })
  }
  if (!project.updatedAt.trim()) {
    issues.push({ field: 'updatedAt', message: 'A project update timestamp is required.' })
  }

  const trackIds = new Set<string>()
  for (const track of project.tracks) {
    if (trackIds.has(track.id)) {
      issues.push({ field: `tracks.${track.id}.id`, message: 'Track IDs must be unique.' })
    }
    trackIds.add(track.id)
  }
  const eventIds = new Set<string>()
  for (const track of project.tracks) {
    for (const event of track.events) {
      if (eventIds.has(event.id)) {
        issues.push({ field: `events.${event.id}.id`, message: 'Event IDs must be unique.' })
      }
      eventIds.add(event.id)
    }
  }
  const trackIdsForEvents = new Set(project.tracks.map((track) => track.id))
  for (const [index, track] of project.tracks.entries()) {
    for (const issue of validateTrack(track)) {
      issues.push({ field: `tracks.${index}.${issue.field}`, message: issue.message })
    }
  }
  for (const [trackIndex, track] of project.tracks.entries()) {
    for (const [eventIndex, event] of track.events.entries()) {
      if (!trackIdsForEvents.has(event.trackId)) {
        issues.push({
          field: `tracks.${trackIndex}.events.${eventIndex}.trackId`,
          message: 'The event track ID must match a project track.',
        })
      }
    }
  }
  return issues
}
