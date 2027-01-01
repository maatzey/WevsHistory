import { useEffect, useMemo, useState } from 'react'
import type { MediaAsset } from '../types/media'
import { getMediaByIds } from '../services/storage'
import { useI18n } from '../i18n'

interface MediaGalleryProps {
  mediaIds?: string[]
  mediaVersion?: number
}

export function MediaGallery({ mediaIds, mediaVersion = 0 }: MediaGalleryProps) {
  const { t } = useI18n()
  const [assets, setAssets] = useState<MediaAsset[]>([])
  const [lightboxAsset, setLightboxAsset] = useState<MediaAsset | null>(null)
  const [error, setError] = useState('')
  const [failedAssetIds, setFailedAssetIds] = useState<Set<string>>(() => new Set())
  const mediaIdsKey = (mediaIds ?? []).join('\u0000')
  const resolvedMediaIds = Array.from(new Set(mediaIds ?? []))

  useEffect(() => {
    let cancelled = false
    setAssets([])
    setError('')
    setFailedAssetIds(new Set())
    if (!resolvedMediaIds.length) return
    void getMediaByIds(resolvedMediaIds)
      .then((nextAssets) => {
        if (!cancelled) {
          const uniqueAssets = Array.from(
            new Map(nextAssets.map((asset) => [asset.id, asset])).values(),
          )
          setAssets(uniqueAssets.sort((left, right) => left.sortOrder - right.sortOrder))
        }
      })
      .catch((loadError) => {
        if (!cancelled) setError(loadError instanceof Error ? loadError.message : t('mediaLoadFailed'))
      })
    return () => {
      cancelled = true
    }
  }, [mediaIdsKey, mediaVersion, t])

  const localUrls = useMemo(() => {
    const urls = new Map<string, string>()
    for (const asset of assets) {
      if (asset.type === 'local' && typeof URL.createObjectURL === 'function') {
        urls.set(asset.id, URL.createObjectURL(asset.blob))
      }
    }
    return urls
  }, [assets])

  useEffect(() => () => {
    localUrls.forEach((url) => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
    })
  }, [localUrls])

  function assetUrl(asset: MediaAsset) {
    return asset.type === 'local' ? localUrls.get(asset.id) : asset.url
  }

  if (!resolvedMediaIds.length) return null

  return (
    <section className="event-media-section" aria-label={t('photographs')}>
      <h4>{t('photographs')}</h4>
      {error && <p className="media-error" role="alert">{error}</p>}
      {assets.length > 0 && (
        <div className="media-gallery">
          {assets.map((asset) => {
            const url = assetUrl(asset)
            if (!url) return null
            return (
              <figure className="media-gallery-item" key={asset.id}>
                <span className="media-source-badge">
                  {asset.type === 'local' ? t('localPhotograph') : t('remotePhotograph')}
                </span>
                <button
                  type="button"
                  className="media-preview-button"
                  onClick={() => setLightboxAsset(asset)}
                  aria-label={asset.caption || t('openPhotograph')}
                  disabled={failedAssetIds.has(asset.id)}
                >
                  {failedAssetIds.has(asset.id) ? (
                    <span className="media-image-fallback">{t('photoUnavailable')}</span>
                  ) : (
                    <img
                      src={url}
                      alt={asset.caption || asset.filename || t('photograph')}
                      onError={() => setFailedAssetIds((current) => new Set(current).add(asset.id))}
                    />
                  )}
                </button>
                {asset.isPrimary && <span className="media-primary-badge">{t('primaryPhotograph')}</span>}
                {asset.caption && <figcaption>{asset.caption}</figcaption>}
                {(asset.author || asset.credit) && (
                  <p>{t('mediaCredit')}: {asset.author || asset.credit}</p>
                )}
                {asset.license && <p>{t('license')}: {asset.license}</p>}
                {asset.sourcePageUrl && (
                  <a href={asset.sourcePageUrl} target="_blank" rel="noreferrer">
                    {t('sourcePage')}
                  </a>
                )}
              </figure>
            )
          })}
        </div>
      )}
      {lightboxAsset && assetUrl(lightboxAsset) && (
        <div className="media-lightbox" role="dialog" aria-modal="true" aria-label={t('photographPreview')}>
          <button type="button" className="media-lightbox-close" onClick={() => setLightboxAsset(null)}>
            {t('close')}
          </button>
          {failedAssetIds.has(lightboxAsset.id) ? (
            <p className="media-image-fallback">{t('photoUnavailable')}</p>
          ) : (
            <img
              src={assetUrl(lightboxAsset)}
              alt={lightboxAsset.caption || t('photograph')}
              onError={() => setFailedAssetIds((current) => new Set(current).add(lightboxAsset.id))}
            />
          )}
        </div>
      )}
    </section>
  )
}
