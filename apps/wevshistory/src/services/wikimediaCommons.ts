export interface WikimediaCommonsSearchResult {
  pageId: number
  title: string
  filePageUrl: string
  thumbnailUrl: string
  imageUrl: string
  caption?: string
  author?: string
  credit?: string
  license?: string
  licenseUrl?: string
}

export class WikimediaCommonsError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'WikimediaCommonsError'
  }
}

function textValue(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const normalized = value.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/gi, ' ').trim()
  if (!normalized) return undefined
  const textarea = typeof document !== 'undefined' ? document.createElement('textarea') : null
  if (!textarea) return normalized
  textarea.innerHTML = normalized
  return textarea.value.trim() || undefined
}

function metadataValue(metadata: unknown, names: string[]): string | undefined {
  if (!metadata || typeof metadata !== 'object') return undefined
  const record = metadata as Record<string, unknown>
  for (const name of names) {
    const entry = record[name]
    if (entry && typeof entry === 'object' && 'value' in entry) {
      const value = textValue((entry as { value?: unknown }).value)
      if (value) return value
    }
  }
  return undefined
}

export async function searchWikimediaCommons(
  keywords: string,
  signal?: AbortSignal,
): Promise<WikimediaCommonsSearchResult[]> {
  const search = keywords.trim()
  if (!search) return []

  const params = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: `file:${search}`,
    gsrnamespace: '6',
    gsrlimit: '20',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiurlwidth: '320',
    format: 'json',
    origin: '*',
  })

  let response: Response
  try {
    response = await fetch(`https://commons.wikimedia.org/w/api.php?${params.toString()}`, {
      signal,
      headers: { Accept: 'application/json' },
    })
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    throw new WikimediaCommonsError('The Wikimedia Commons request failed.', {
      cause: error instanceof Error ? error : undefined,
    })
  }
  if (!response.ok) {
    throw new WikimediaCommonsError(`Wikimedia Commons returned HTTP ${response.status}.`)
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    throw new WikimediaCommonsError('Wikimedia Commons returned invalid JSON.', {
      cause: error instanceof Error ? error : undefined,
    })
  }
  if (!payload || typeof payload !== 'object') {
    throw new WikimediaCommonsError('Wikimedia Commons returned an invalid response.')
  }
  const pages = (payload as { query?: { pages?: Record<string, unknown> } }).query?.pages
  if (!pages) return []

  return Object.values(pages).flatMap((page) => {
    if (!page || typeof page !== 'object') return []
    const record = page as Record<string, unknown>
    const title = typeof record.title === 'string' ? record.title : ''
    const pageId = typeof record.pageid === 'number' ? record.pageid : 0
    const imageinfo = Array.isArray(record.imageinfo) ? record.imageinfo : []
    const info = imageinfo[0]
    if (!title || !info || typeof info !== 'object') return []
    const imageInfo = info as Record<string, unknown>
    const thumbnailUrl = typeof imageInfo.thumburl === 'string' ? imageInfo.thumburl : ''
    const imageUrl = typeof imageInfo.url === 'string' ? imageInfo.url : ''
    if (!thumbnailUrl || !imageUrl) return []
    const metadata = imageInfo.extmetadata
    const licenseUrl = metadataValue(metadata, ['LicenseUrl'])
    const fileName = title.replace(/^File:/, '').replace(/ /g, '_')
    return [{
      pageId,
      title,
      filePageUrl: `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(fileName)}`,
      thumbnailUrl,
      imageUrl,
      caption: metadataValue(metadata, ['ImageDescription', 'ObjectName']),
      author: metadataValue(metadata, ['Artist']),
      credit: metadataValue(metadata, ['Credit']),
      license: metadataValue(metadata, ['LicenseShortName', 'UsageTerms']),
      licenseUrl,
    }]
  })
}
