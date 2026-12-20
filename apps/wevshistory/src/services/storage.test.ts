import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { ComparisonProject } from '../types/project'
import type { LocalMediaAsset, RemoteMediaAsset } from '../types/media'

const { openDbMock } = vi.hoisted(() => ({
  openDbMock: vi.fn(),
}))

vi.mock('idb', () => ({
  openDB: openDbMock,
}))

const project: ComparisonProject = {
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

  it('defines a version 2 projects and media object stores during migration', async () => {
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
      2,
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
    expect(createObjectStore).toHaveBeenCalledWith('media', { keyPath: 'id' })
  })

  it('creates, updates, reads, and deletes projects', async () => {
    const database = {
      getAll: vi.fn().mockResolvedValue([project]),
      get: vi.fn().mockResolvedValue(project),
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

  it('adds, reads, updates, and deletes local and remote media assets', async () => {
    const blob = new Blob(['png'], { type: 'image/png' })
    const local: LocalMediaAsset = {
      id: 'media-local',
      type: 'local',
      blob,
      mimeType: 'image/png',
      filename: 'photo.png',
      sortOrder: 0,
      isPrimary: true,
    }
    const remote: RemoteMediaAsset = {
      id: 'media-remote',
      type: 'remote',
      url: 'https://example.test/photo.jpg',
      mimeType: 'image/jpeg',
      sourcePageUrl: 'https://example.test/photo',
      sortOrder: 1,
      isPrimary: false,
    }
    const deletedIds: string[] = []
    const store = {
      delete: vi.fn((id: string) => {
        deletedIds.push(id)
        return Promise.resolve()
      }),
    }
    const database = {
      getAll: vi.fn().mockResolvedValue([]),
      add: vi.fn().mockResolvedValue(undefined),
      put: vi.fn().mockResolvedValue(undefined),
      get: vi.fn((_storeName: string, id: string) => Promise.resolve(
        id === 'media-local' ? local : id === 'media-remote' ? remote : undefined,
      )),
      delete: vi.fn().mockResolvedValue(undefined),
      transaction: vi.fn().mockReturnValue({ store, done: Promise.resolve() }),
    }
    openDbMock.mockResolvedValue(database)
    const storage = await import('./storage')

    await storage.addMedia(local)
    await storage.addMedia(remote)
    await storage.updateMedia(local)
    await expect(storage.getMedia('media-local')).resolves.toBe(local)
    await expect(storage.getMediaByIds(['media-local', 'missing', 'media-remote']))
      .resolves.toEqual([local, remote])
    await storage.deleteMedia('media-local')
    await storage.deleteMediaByIds(['media-local', 'media-remote'])

    expect(database.add).toHaveBeenCalledWith('media', local)
    expect(database.add).toHaveBeenCalledWith('media', remote)
    expect(database.put).toHaveBeenCalledWith('media', local)
    expect(deletedIds).toEqual(['media-local', 'media-remote'])
  })

  it('deletes media only when no remaining event references it', async () => {
    const deleteMedia = vi.fn().mockResolvedValue(undefined)
    const database = {
      transaction: vi.fn().mockReturnValue({
        store: {
          delete: deleteMedia,
        },
        done: Promise.resolve(),
      }),
    }
    openDbMock.mockResolvedValue(database)
    const storage = await import('./storage')
    const remainingTracks = [{
      id: 'track-1',
      title: 'Track',
      sortOrder: 0,
      events: [{
        id: 'event-1',
        trackId: 'track-1',
        title: 'Shared',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year' as const,
        mediaIds: ['shared-media'],
      }],
    }]

    await storage.deleteUnreferencedMedia(
      ['shared-media', 'orphan-media'],
      remainingTracks,
    )

    expect(deleteMedia).toHaveBeenCalledOnce()
    expect(deleteMedia).toHaveBeenCalledWith('orphan-media')
  })

  it('synchronizes remote showcase media without downloading binaries', async () => {
    const put = vi.fn().mockResolvedValue(undefined)
    const database = {
      transaction: vi.fn().mockReturnValue({
        store: { put },
        done: Promise.resolve(),
      }),
    }
    openDbMock.mockResolvedValue(database)
    const storage = await import('./storage')
    const remoteMedia = {
      id: 'commons-westerplatte',
      type: 'remote' as const,
      url: 'https://commons.wikimedia.org/wiki/Special:Redirect/file/00565_Westerplatte_barrakcks_basement.jpg',
      mimeType: 'image/jpeg' as const,
      caption: 'Westerplatte',
      license: 'CC BY-SA 4.0',
      sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:00565_Westerplatte_barrakcks_basement.jpg',
      sortOrder: 0,
      isPrimary: true,
    }

    await storage.syncMediaAssets([remoteMedia])

    expect(put).toHaveBeenCalledWith(remoteMedia)
  })

  it('reports failed reads and writes explicitly', async () => {
    openDbMock.mockRejectedValue(new Error('quota exceeded'))
    const storage = await import('./storage')

    await expect(storage.readAllProjects()).rejects.toThrow(/IndexedDB|database/i)
    await expect(storage.createProject(project)).rejects.toThrow(/storage|IndexedDB/i)
  })
})
