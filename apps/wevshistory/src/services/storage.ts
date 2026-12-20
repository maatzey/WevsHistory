import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ComparisonProject } from '../types/project'
import type { Track } from '../types/track'
import type { MediaAsset } from '../types/media'
import { validateMediaAsset } from '../utils/validation'

interface WevsHistoryDatabase extends DBSchema {
  projects: {
    key: string
    value: ComparisonProject
  }
  media: {
    key: string
    value: MediaAsset
  }
}

export class StorageError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'StorageError'
  }
}

let databasePromise: Promise<IDBPDatabase<WevsHistoryDatabase>> | null = null

export function openProjectDatabase() {
  if (!databasePromise) {
    databasePromise = openDB<WevsHistoryDatabase>('wevshistory', 2, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('projects')) {
          database.createObjectStore('projects', { keyPath: 'id' })
        }
        if (!database.objectStoreNames.contains('media')) {
          database.createObjectStore('media', { keyPath: 'id' })
        }
      },
    }).catch((error: unknown) => {
      databasePromise = null
      throw new StorageError(
        'IndexedDB is unavailable or could not open the local project database.',
        error instanceof Error ? { cause: error } : undefined,
      )
    })
  }
  return databasePromise
}

export async function readAllProjects(): Promise<ComparisonProject[]> {
  try {
    const database = await openProjectDatabase()
    return await database.getAll('projects')
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The local projects could not be read.', { cause: error as Error })
  }
}

export async function createProject(project: ComparisonProject): Promise<void> {
  try {
    const database = await openProjectDatabase()
    await database.add('projects', project)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The project could not be created in local storage.', { cause: error as Error })
  }
}

export async function updateProject(project: ComparisonProject): Promise<void> {
  try {
    const database = await openProjectDatabase()
    await database.put('projects', project)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The project could not be updated in local storage.', { cause: error as Error })
  }
}

export async function deleteProject(projectId: string): Promise<void> {
  try {
    const database = await openProjectDatabase()
    const project = await database.get('projects', projectId)
    await database.delete('projects', projectId)
    if (project) {
      const remainingProjects = await database.getAll('projects')
      const candidateIds = project.tracks.flatMap((track) =>
        track.events.flatMap((event) => event.mediaIds ?? []),
      )
      const remainingTracks = remainingProjects.flatMap((item) => item.tracks)
      await deleteUnreferencedMedia(candidateIds, remainingTracks)
    }
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The project could not be deleted from local storage.', { cause: error as Error })
  }
}

export async function addMedia(media: MediaAsset): Promise<void> {
  try {
    const issues = validateMediaAsset(media)
    if (issues.length) {
      throw new StorageError(`The media asset is invalid: ${issues.map((issue) => issue.message).join(' ')}`)
    }
    const database = await openProjectDatabase()
    await database.add('media', media)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The media asset could not be added to local storage.', { cause: error as Error })
  }
}

export async function getMedia(mediaId: string): Promise<MediaAsset | undefined> {
  try {
    const database = await openProjectDatabase()
    return await database.get('media', mediaId)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The media asset could not be read.', { cause: error as Error })
  }
}

export async function getMediaByIds(mediaIds: readonly string[]): Promise<MediaAsset[]> {
  try {
    const database = await openProjectDatabase()
    const assets = await Promise.all(mediaIds.map((mediaId) => database.get('media', mediaId)))
    return assets.filter((asset): asset is MediaAsset => asset !== undefined)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The media assets could not be read.', { cause: error as Error })
  }
}

export async function updateMedia(media: MediaAsset): Promise<void> {
  try {
    const issues = validateMediaAsset(media)
    if (issues.length) {
      throw new StorageError(`The media asset is invalid: ${issues.map((issue) => issue.message).join(' ')}`)
    }
    const database = await openProjectDatabase()
    await database.put('media', media)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The media asset could not be updated in local storage.', { cause: error as Error })
  }
}

export async function deleteMedia(mediaId: string): Promise<void> {
  try {
    const database = await openProjectDatabase()
    await database.delete('media', mediaId)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The media asset could not be deleted from local storage.', { cause: error as Error })
  }
}

export async function deleteMediaByIds(mediaIds: readonly string[]): Promise<void> {
  if (mediaIds.length === 0) return
  try {
    const database = await openProjectDatabase()
    const transaction = database.transaction('media', 'readwrite')
    await Promise.all([
      ...mediaIds.map((mediaId) => transaction.store.delete(mediaId)),
      transaction.done,
    ])
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The media assets could not be deleted from local storage.', { cause: error as Error })
  }
}

export async function syncMediaAssets(mediaAssets: readonly MediaAsset[]): Promise<void> {
  if (!mediaAssets.length) return
  const database = await openProjectDatabase()
  const transaction = database.transaction('media', 'readwrite')
  await Promise.all([
    ...mediaAssets.map((mediaAsset) => {
      const issues = validateMediaAsset(mediaAsset)
      if (issues.length) {
        throw new StorageError(
          `The media asset is invalid: ${issues.map((issue) => issue.message).join(' ')}`,
        )
      }
      return transaction.store.put(mediaAsset)
    }),
    transaction.done,
  ])
}

export async function deleteUnreferencedMedia(
  candidateMediaIds: readonly string[],
  remainingTracks: readonly Track[],
): Promise<void> {
  if (candidateMediaIds.length === 0) return
  const referencedIds = new Set(
    remainingTracks.flatMap((track) =>
      track.events.flatMap((event) => event.mediaIds ?? []),
    ),
  )
  const unreferencedIds = [...new Set(candidateMediaIds)].filter(
    (mediaId) => !referencedIds.has(mediaId),
  )
  await deleteMediaByIds(unreferencedIds)
}
