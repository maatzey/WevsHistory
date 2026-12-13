import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { ComparisonProject } from '../types/project'

interface WevsHistoryDatabase extends DBSchema {
  projects: {
    key: string
    value: ComparisonProject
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
    databasePromise = openDB<WevsHistoryDatabase>('wevshistory', 1, {
      upgrade(database) {
        if (!database.objectStoreNames.contains('projects')) {
          database.createObjectStore('projects', { keyPath: 'id' })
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
    await database.delete('projects', projectId)
  } catch (error) {
    if (error instanceof StorageError) throw error
    throw new StorageError('The project could not be deleted from local storage.', { cause: error as Error })
  }
}
