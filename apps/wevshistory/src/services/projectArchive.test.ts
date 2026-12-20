import { describe, expect, it } from 'vitest'
import { zipSync, strToU8 } from 'fflate'
import type { ComparisonProject } from '../types/project'
import type { LocalMediaAsset, RemoteMediaAsset } from '../types/media'
import {
  createProjectArchive,
  parseProjectArchive,
} from './projectArchive'

const project: ComparisonProject = {
  id: 'project-1',
  title: 'Media round trip',
  createdAt: '2026-12-20T00:00:00Z',
  updatedAt: '2026-12-20T00:00:00Z',
  tracks: [{
    id: 'track-1',
    title: 'History',
    sortOrder: 0,
    events: [{
      id: 'event-1',
      trackId: 'track-1',
      title: 'Photographed event',
      sources: [],
      startDate: '1900',
      startDatePrecision: 'year',
      mediaIds: ['local-1', 'remote-1'],
    }],
  }],
}

describe('WVH project archive', () => {
  it('round trips local and remote media without Base64 project JSON', async () => {
    const local: LocalMediaAsset = {
      id: 'local-1',
      type: 'local',
      filename: 'photo.png',
      mimeType: 'image/png',
      caption: 'Local caption',
      sortOrder: 0,
      isPrimary: true,
      blob: new Blob(['png-data'], { type: 'image/png' }),
    }
    const remote: RemoteMediaAsset = {
      id: 'remote-1',
      type: 'remote',
      url: 'https://example.test/photo.jpg',
      mimeType: 'image/jpeg',
      caption: 'Remote caption',
      author: 'Example Archive',
      license: 'CC BY 4.0',
      sourcePageUrl: 'https://example.test/file',
      sortOrder: 1,
      isPrimary: false,
    }

    const archive = await createProjectArchive(project, [local, remote])
    expect(archive.type).toBe('application/vnd.wevshistory.archive')
    const result = await parseProjectArchive(archive)

    expect(result.issues).toEqual([])
    expect(result.project?.id).toBe(project.id)
    expect(result.project?.tracks[0].events[0].mediaIds)
      .toEqual(['local-1', 'remote-1'])
    expect(result.media).toHaveLength(2)
    expect(result.media.find((asset) => asset.id === 'local-1')?.type).toBe('local')
    expect(result.media.find((asset) => asset.id === 'remote-1')).toEqual(
      expect.objectContaining({ type: 'remote', url: remote.url }),
    )
  })

  it('rejects path traversal and malformed archives', async () => {
    const archive = new Blob([
      zipSync({
        '../project.json': strToU8('{}'),
        'project.json': strToU8('{}'),
      }),
    ])
    const result = await parseProjectArchive(archive)
    expect(result.issues.length).toBeGreaterThan(0)
  })

  it('reports missing local photographs and broken media references', async () => {
    const archiveDocument = {
      archiveFormat: 'wvh',
      archiveVersion: 1,
      dataFormat: 2,
      project: {
        id: 'project-1',
        title: 'Missing media',
        createdAt: '2026-12-20T00:00:00Z',
        updatedAt: '2026-12-20T00:00:00Z',
        tracks: [{
          id: 'track-1',
          title: 'History',
          sortOrder: 0,
          events: [{
            id: 'event-1',
            trackId: 'track-1',
            title: 'Event',
            sources: [],
            startDate: '1900',
            startDatePrecision: 'year',
            mediaIds: ['missing-local'],
          }],
        }],
      },
      media: [{
        id: 'missing-local',
        type: 'local',
        mimeType: 'image/png',
        sortOrder: 0,
        isPrimary: true,
      }],
    }
    const archive = new Blob([
      zipSync({
        'project.json': strToU8(JSON.stringify(archiveDocument)),
      }),
    ])
    const result = await parseProjectArchive(archive)

    expect(result.issues).toContainEqual(
      expect.objectContaining({ message: expect.stringContaining('missing') }),
    )
  })
})
