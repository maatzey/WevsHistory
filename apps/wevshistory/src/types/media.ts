export const SUPPORTED_MEDIA_MIME_TYPES = ['image/jpeg', 'image/png'] as const
export type SupportedMediaMimeType = (typeof SUPPORTED_MEDIA_MIME_TYPES)[number]

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024

interface MediaAssetDetails {
  id: string
  filename?: string
  mimeType: SupportedMediaMimeType
  caption?: string
  credit?: string
  author?: string
  license?: string
  sourcePageUrl?: string
  sortOrder: number
  isPrimary: boolean
}

export interface LocalMediaAsset extends MediaAssetDetails {
  type: 'local'
  blob: Blob
}

export interface RemoteMediaAsset extends MediaAssetDetails {
  type: 'remote'
  url: string
}

export type MediaAsset = LocalMediaAsset | RemoteMediaAsset
