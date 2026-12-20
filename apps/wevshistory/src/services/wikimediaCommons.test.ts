import { describe, expect, it, vi } from 'vitest'
import {
  searchWikimediaCommons,
  WikimediaCommonsError,
} from './wikimediaCommons'

describe('Wikimedia Commons search', () => {
  it('searches files through the official API and maps attribution metadata', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: vi.fn().mockResolvedValue({
        query: {
          pages: {
            123: {
              pageid: 123,
              title: 'File:Historical photograph.jpg',
              imageinfo: [{
                thumburl: 'https://upload.wikimedia.org/thumb/photo.jpg/320px-photo.jpg',
                url: 'https://upload.wikimedia.org/photo.jpg',
                extmetadata: {
                  ImageDescription: { value: '<p>Historical photograph</p>' },
                  Artist: { value: 'Example photographer' },
                  Credit: { value: 'Archive' },
                  LicenseShortName: { value: 'CC BY-SA 4.0' },
                  LicenseUrl: { value: 'https://creativecommons.org/licenses/by-sa/4.0/' },
                },
              }],
            },
          },
        },
      }),
    }))

    const results = await searchWikimediaCommons('historical photograph')

    expect(results).toEqual([
      expect.objectContaining({
        pageId: 123,
        title: 'File:Historical photograph.jpg',
        thumbnailUrl: 'https://upload.wikimedia.org/thumb/photo.jpg/320px-photo.jpg',
        imageUrl: 'https://upload.wikimedia.org/photo.jpg',
        filePageUrl: 'https://commons.wikimedia.org/wiki/File:Historical_photograph.jpg',
        caption: 'Historical photograph',
        author: 'Example photographer',
        credit: 'Archive',
        license: 'CC BY-SA 4.0',
      }),
    ])
    const fetchMock = vi.mocked(fetch)
    const requestUrl = String(fetchMock.mock.calls[0][0])
    expect(requestUrl).toContain('commons.wikimedia.org/w/api.php')
    expect(requestUrl).toContain('gsrsearch=file%3Ahistorical')
  })

  it('returns an empty list for blank keywords', async () => {
    await expect(searchWikimediaCommons('   ')).resolves.toEqual([])
  })

  it('reports network and HTTP failures', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')))
    await expect(searchWikimediaCommons('history')).rejects.toBeInstanceOf(WikimediaCommonsError)

    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
    }))
    await expect(searchWikimediaCommons('history')).rejects.toThrow(/503/)
  })
})
