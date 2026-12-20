import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate'
import type { ComparisonProject } from '../types/project'
import type {
  MediaAsset,
  RemoteMediaAsset,
  SupportedMediaMimeType,
} from '../types/media'
import { MAX_MEDIA_BYTES, SUPPORTED_MEDIA_MIME_TYPES } from '../types/media'
import { validateProject } from '../utils/validation'
import { validateMediaAsset } from '../utils/validation'
import { serializeProjectJson, parseProjectJson } from './importExport'

export const ARCHIVE_FORMAT = 'wvh'
export const ARCHIVE_VERSION = 1
export const MAX_ARCHIVE_BYTES = 100 * 1024 * 1024

export interface ProjectArchivePreview {
  project: ComparisonProject
  media: MediaAsset[]
}

export interface ProjectArchiveIssue {
  field: string
  message: string
}

function safeExtension(mimeType: string): 'jpg' | 'png' {
  return mimeType === 'image/png' ? 'png' : 'jpg'
}

function mediaPath(mediaId: string, mimeType: string): string {
  return `media/${encodeURIComponent(mediaId)}.${safeExtension(mimeType)}`
}

export async function createProjectArchive(
  project: ComparisonProject,
  mediaAssets: readonly MediaAsset[],
): Promise<Blob> {
  const mediaIds = new Set(project.tracks.flatMap((track) =>
    track.events.flatMap((event) => event.mediaIds ?? []),
  ))
  if ([...mediaIds].some((mediaId) => !mediaAssets.some((asset) => asset.id === mediaId))) {
    throw new Error('The project references a media asset that is unavailable.')
  }

  const files: Record<string, Uint8Array> = {}
  const manifestMedia = await Promise.all(mediaAssets.map(async (asset) => {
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
    if (asset.type === 'local') {
      if (asset.blob.size > MAX_MEDIA_BYTES) {
        throw new Error(`Local photograph "${asset.id}" exceeds 5 MB.`)
      }
      if (!SUPPORTED_MEDIA_MIME_TYPES.includes(asset.mimeType)) {
        throw new Error(`Local photograph "${asset.id}" is not JPG or PNG.`)
      }
      files[mediaPath(asset.id, asset.mimeType)] = new Uint8Array(
        await asset.blob.arrayBuffer(),
      )
    }
    return metadata
  }))

  const projectDocument = {
    archiveFormat: ARCHIVE_FORMAT,
    archiveVersion: ARCHIVE_VERSION,
    dataFormat: 2,
    project: JSON.parse(serializeProjectJson(project, mediaAssets)).project,
    media: manifestMedia,
  }
  files['project.json'] = strToU8(JSON.stringify(projectDocument, null, 2))
  const zipped = zipSync(files, { level: 6 })
  return new Blob([zipped], { type: 'application/vnd.wevshistory.archive' })
}

export function downloadProjectArchive(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `${filename || 'project'}.wvh`
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function parseProjectArchive(
  archive: Blob,
): Promise<{ project?: ComparisonProject; media: MediaAsset[]; issues: ProjectArchiveIssue[] }> {
  const issues: ProjectArchiveIssue[] = []
  if (archive.size > MAX_ARCHIVE_BYTES) {
    return { media: [], issues: [{ field: 'archive', message: 'The archive exceeds 100 MB.' }] }
  }

  let entries: Record<string, Uint8Array>
  try {
    entries = unzipSync(new Uint8Array(await archive.arrayBuffer()), {
      filter: (entry) => entry.size <= MAX_ARCHIVE_BYTES,
    })
  } catch (error) {
    return {
      media: [],
      issues: [{
        field: 'archive',
        message: 'The archive is malformed or could not be decompressed.',
      }],
    }
  }

  const entryNames = Object.keys(entries)
  let totalSize = 0
  for (const name of entryNames) {
    totalSize += entries[name].length
    if (
      name !== 'project.json'
      && (
        name.startsWith('../')
        || name.includes('/../')
        || name.includes('\\')
        || !name.startsWith('media/')
      )
    ) {
      issues.push({ field: name, message: 'The archive entry is outside the allowed media directory.' })
    }
  }
  if (totalSize > MAX_ARCHIVE_BYTES) {
    issues.push({ field: 'archive', message: 'The uncompressed archive exceeds 100 MB.' })
  }
  if (!Object.prototype.hasOwnProperty.call(entries, 'project.json')) {
    issues.push({ field: 'project.json', message: 'The archive does not contain project.json.' })
  }

  if (issues.length) return { media: [], issues }

  let manifest: unknown
  try {
    manifest = JSON.parse(strFromU8(entries['project.json']))
  } catch {
    return { media: [], issues: [{ field: 'project.json', message: 'project.json is not valid JSON.' }] }
  }
  if (
    !manifest
    || typeof manifest !== 'object'
    || (manifest as { archiveFormat?: unknown }).archiveFormat !== ARCHIVE_FORMAT
    || (manifest as { archiveVersion?: unknown }).archiveVersion !== ARCHIVE_VERSION
  ) {
    return { media: [], issues: [{ field: 'project.json', message: 'Unsupported WVH archive format.' }] }
  }

  const document = manifest as Record<string, unknown>
  const parsed = parseProjectJson(JSON.stringify(document))
  issues.push(...parsed.issues.map((issue) => ({ field: `project.${issue.field}`, message: issue.message })))
  if (!parsed.project) return { media: [], issues }

  const projectIssues = validateProject(parsed.project)
  issues.push(...projectIssues.map((issue) => ({ field: `project.${issue.field}`, message: issue.message })))

  const mediaManifest = document.media
  if (!Array.isArray(mediaManifest)) {
    issues.push({ field: 'media', message: 'The archive media manifest is missing.' })
    return { project: parsed.project, media: [], issues }
  }

  const media: MediaAsset[] = []
  const mediaIds = new Set<string>()
  const referencedIds = new Set(parsed.project.tracks.flatMap((track) =>
    track.events.flatMap((event) => event.mediaIds ?? []),
  ))

  for (const [index, value] of mediaManifest.entries()) {
    if (!value || typeof value !== 'object') {
      issues.push({ field: `media.${index}`, message: 'A media manifest entry is invalid.' })
      continue
    }
    const item = value as Record<string, unknown>
    const id = typeof item.id === 'string' ? item.id : ''
    const type = item.type
    const mimeType = item.mimeType
    if (!id) {
      issues.push({ field: `media.${index}.id`, message: 'A media ID is required.' })
      continue
    }
    if (mediaIds.has(id)) {
      issues.push({ field: `media.${index}.id`, message: 'Media IDs must be unique.' })
      continue
    }
    mediaIds.add(id)
    if (!referencedIds.has(id)) {
      issues.push({ field: `media.${id}`, message: 'Media metadata is not referenced by an event.' })
    }
    if (type !== 'local' && type !== 'remote') {
      issues.push({ field: `media.${id}.type`, message: 'Media type must be local or remote.' })
      continue
    }
    if (mimeType !== 'image/jpeg' && mimeType !== 'image/png') {
      issues.push({ field: `media.${id}.mimeType`, message: 'Only JPG and PNG media are supported.' })
      continue
    }
    const common = {
      id,
      filename: typeof item.filename === 'string' ? item.filename : undefined,
      mimeType: mimeType as SupportedMediaMimeType,
      caption: typeof item.caption === 'string' ? item.caption : undefined,
      credit: typeof item.credit === 'string' ? item.credit : undefined,
      author: typeof item.author === 'string' ? item.author : undefined,
      license: typeof item.license === 'string' ? item.license : undefined,
      sourcePageUrl: typeof item.sourcePageUrl === 'string' ? item.sourcePageUrl : undefined,
      sortOrder: typeof item.sortOrder === 'number' ? item.sortOrder : index,
      isPrimary: typeof item.isPrimary === 'boolean' ? item.isPrimary : index === 0,
    }
    if (type === 'remote') {
      const url = typeof item.url === 'string' ? item.url : ''
      if (!/^https?:\/\//i.test(url)) {
        issues.push({ field: `media.${id}.url`, message: 'Remote media URL must use HTTP or HTTPS.' })
        continue
      }
      const asset: MediaAsset = { ...common, type: 'remote', url }
      const validation = validateMediaAsset(asset)
      issues.push(...validation.map((issue) => ({ field: `media.${id}.${issue.field}`, message: issue.message })))
      media.push(asset)
      continue
    }

    const path = mediaPath(id, mimeType)
    if (!Object.prototype.hasOwnProperty.call(entries, path)) {
      issues.push({ field: `media.${id}`, message: 'A referenced local photograph is missing from the archive.' })
      continue
    }
    const bytes = entries[path]
    if (bytes.length > MAX_MEDIA_BYTES) {
      issues.push({ field: `media.${id}`, message: 'A local photograph exceeds 5 MB.' })
      continue
    }
    const asset: MediaAsset = {
      ...common,
      type: 'local',
      blob: new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
        type: mimeType,
      }),
    }
    const validation = validateMediaAsset(asset)
    issues.push(...validation.map((issue) => ({ field: `media.${id}.${issue.field}`, message: issue.message })))
    media.push(asset)
  }

  for (const mediaId of referencedIds) {
    if (!mediaIds.has(mediaId)) {
      issues.push({ field: `mediaIds.${mediaId}`, message: 'An event references missing media metadata.' })
    }
  }

  if (issues.length) return { project: parsed.project, media, issues }
  return { project: parsed.project, media, issues: [] }
}
