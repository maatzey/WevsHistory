import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComparisonProject } from '../types/project'

const { openDbMock } = vi.hoisted(() => ({
  openDbMock: vi.fn(),
}))

vi.mock('idb', () => ({
  openDB: openDbMock,
}))

const project: ComparisonProject = {
  schemaVersion: 1,
  id: 'project-1',
  title: 'Test project',
  createdAt: '2026-12-13T18:00:00Z',
  updatedAt: '2026-12-13T18:00:00Z',
  tracks: [],
}

describe('storage', () => {
  beforeEach(() => {
    vi.resetModules()
    openDbMock.mockReset()
  })

  it('defines a version 1 projects object store during migration', async () => {
    const database = {
      getAll: vi.fn().mockResolvedValue([]),
      add: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }
    openDbMock.mockResolvedValue(database)
    const storage = await import('./storage')
    await storage.openProjectDatabase()

    expect(openDbMock).toHaveBeenCalledWith(
      'wevshistory',
      1,
      expect.objectContaining({ upgrade: expect.any(Function) }),
    )
    const options = openDbMock.mock.calls[0][2] as {
      upgrade(database: {
        objectStoreNames: { contains(name: string): boolean }
        createObjectStore(name: string, options: object): void
      }): void
    }
    const createObjectStore = vi.fn()
    options.upgrade({
      objectStoreNames: { contains: vi.fn().mockReturnValue(false) },
      createObjectStore,
    })
    expect(createObjectStore).toHaveBeenCalledWith('projects', { keyPath: 'id' })
  })

  it('creates, updates, reads, and deletes projects', async () => {
    const database = {
      getAll: vi.fn().mockResolvedValue([project]),
      add: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
      delete: vi.fn().mockResolvedValue(undefined),
    }
    openDbMock.mockResolvedValue(database)
    const storage = await import('./storage')

    await storage.createProject(project)
    await storage.updateProject(project)
    await expect(storage.readAllProjects()).resolves.toEqual([project])
    await storage.deleteProject(project.id)

    expect(database.add).toHaveBeenCalledWith('projects', project)
    expect(database.put).toHaveBeenCalledWith('projects', project)
    expect(database.delete).toHaveBeenCalledWith('projects', project.id)
  })

  it('reports failed reads and writes explicitly', async () => {
    openDbMock.mockRejectedValue(new Error('quota exceeded'))
    const storage = await import('./storage')

    await expect(storage.readAllProjects()).rejects.toThrow(/IndexedDB|database/i)
    await expect(storage.createProject(project)).rejects.toThrow(/storage|IndexedDB/i)
  })
})
