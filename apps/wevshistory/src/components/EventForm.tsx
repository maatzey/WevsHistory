import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import type { DatePrecision, TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import type { MediaAsset, SupportedMediaMimeType } from '../types/media'
import { MAX_MEDIA_BYTES, SUPPORTED_MEDIA_MIME_TYPES } from '../types/media'
import { validateEvent, type ValidationIssue } from '../utils/validation'
import { useI18n } from '../i18n'
import {
  addMedia,
  deleteMediaByIds,
  getMediaByIds,
  updateMedia,
} from '../services/storage'
import {
  searchWikimediaCommons,
  type WikimediaCommonsSearchResult,
} from '../services/wikimediaCommons'

interface EventFormProps {
  tracks: Track[]
  initialEvent?: TimelineEvent
  onCancel?: () => void
  onSubmit: (event: TimelineEvent, removedMediaIds?: string[]) => Promise<boolean>
}

function isDatePrecision(value: string): value is DatePrecision {
  return value === 'year' || value === 'month' || value === 'day'
}

function datePlaceholder(precision: DatePrecision) {
  if (precision === 'year') return 'YYYY'
  if (precision === 'month') return 'YYYY-MM'
  return 'YYYY-MM-DD'
}

export function EventForm({ tracks, initialEvent, onCancel, onSubmit }: EventFormProps) {
  const { t } = useI18n()
  const initialEndDate =
    initialEvent && 'endDate' in initialEvent
      ? initialEvent.endDate
      : undefined
  const initialEndDatePrecision =
    initialEvent && 'endDatePrecision' in initialEvent
      ? initialEvent.endDatePrecision
      : undefined
  const [trackId, setTrackId] = useState(initialEvent?.trackId ?? tracks[0]?.id ?? '')
  const [title, setTitle] = useState(initialEvent?.title ?? '')
  const [description, setDescription] = useState(initialEvent?.description ?? '')
  const [category, setCategory] = useState(initialEvent?.category ?? '')
  const [citation, setCitation] = useState(initialEvent?.sources[0]?.citation ?? '')
  const [eventType, setEventType] = useState<'point' | 'period'>(
    initialEndDate !== undefined ? 'period' : 'point',
  )
  const [startDate, setStartDate] = useState(initialEvent?.startDate ?? '')
  const [startDatePrecision, setStartDatePrecision] = useState<DatePrecision>(
    initialEvent ? initialEvent.startDatePrecision : 'year',
  )
  const [endDate, setEndDate] = useState(initialEndDate ?? '')
  const [endDatePrecision, setEndDatePrecision] = useState<DatePrecision>(
    initialEndDatePrecision ?? 'year',
  )
  const [issues, setIssues] = useState<ValidationIssue[]>([])
  const [mediaAssets, setMediaAssets] = useState<MediaAsset[]>([])
  const [newMediaIds, setNewMediaIds] = useState<Set<string>>(new Set())
  const [mediaError, setMediaError] = useState('')
  const [formMessage, setFormMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const [remoteUrl, setRemoteUrl] = useState('')
  const [remoteCaption, setRemoteCaption] = useState('')
  const [remoteAuthor, setRemoteAuthor] = useState('')
  const [remoteCredit, setRemoteCredit] = useState('')
  const [remoteLicense, setRemoteLicense] = useState('')
  const [remoteSourcePageUrl, setRemoteSourcePageUrl] = useState('')
  const [lightboxAsset, setLightboxAsset] = useState<MediaAsset | null>(null)
  const [commonsKeywords, setCommonsKeywords] = useState(initialEvent?.title ?? '')
  const [commonsResults, setCommonsResults] = useState<WikimediaCommonsSearchResult[]>([])
  const [commonsLoading, setCommonsLoading] = useState(false)
  const [commonsError, setCommonsError] = useState('')
  const [commonsFailedIds, setCommonsFailedIds] = useState<Set<number>>(new Set())

  useEffect(() => {
    let cancelled = false
    setMediaError('')
    if (!initialEvent?.mediaIds?.length) {
      setMediaAssets([])
      return
    }
    void getMediaByIds(initialEvent.mediaIds)
      .then((assets) => {
        if (!cancelled) {
          setMediaAssets(assets.sort((left, right) => left.sortOrder - right.sortOrder))
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setMediaError(error instanceof Error ? error.message : t('mediaLoadFailed'))
        }
      })
    return () => {
      cancelled = true
    }
  }, [initialEvent, t])

  function issueFor(field: string) {
    return issues.find((issue) => issue.field === field)?.message
  }

  const localUrls = useMemo(() => {
    const urls = new Map<string, string>()
    for (const asset of mediaAssets) {
      if (asset.type === 'local' && typeof URL.createObjectURL === 'function') {
        urls.set(asset.id, URL.createObjectURL(asset.blob))
      }
    }
    return urls
  }, [mediaAssets])

  useEffect(() => () => {
    localUrls.forEach((url) => {
      if (typeof URL.revokeObjectURL === 'function') URL.revokeObjectURL(url)
    })
  }, [localUrls])

  function normalizeMediaOrder(nextAssets: MediaAsset[]) {
    return nextAssets.map((asset, index) => ({ ...asset, sortOrder: index }))
  }

  function isHttpUrl(value: string) {
    try {
      const url = new URL(value)
      return url.protocol === 'http:' || url.protocol === 'https:'
    } catch {
      return false
    }
  }

  function remoteMimeType(url: string): SupportedMediaMimeType {
    const pathname = url.split(/[?#]/)[0].toLowerCase()
    return pathname.endsWith('.png') ? 'image/png' : 'image/jpeg'
  }

  function addLocalFiles(event: ChangeEvent<HTMLInputElement>) {
    setMediaError('')
    const files = Array.from(event.target.files ?? [])
    if (!files.length) return
    const nextAssets = [...mediaAssets]
    const addedIds = new Set(newMediaIds)
    for (const file of files) {
      if (!SUPPORTED_MEDIA_MIME_TYPES.includes(file.type as SupportedMediaMimeType)) {
        setMediaError(t('invalidImageType'))
        continue
      }
      if (file.size > MAX_MEDIA_BYTES) {
        setMediaError(t('imageTooLarge'))
        continue
      }
      const id = crypto.randomUUID()
      const asset: MediaAsset = {
        id,
        type: 'local',
        filename: file.name,
        mimeType: file.type as SupportedMediaMimeType,
        blob: file,
        sortOrder: nextAssets.length,
        isPrimary: nextAssets.length === 0,
      }
      nextAssets.push(asset)
      addedIds.add(id)
    }
    setMediaAssets(normalizeMediaOrder(nextAssets))
    setNewMediaIds(addedIds)
    event.target.value = ''
  }

  function addRemoteMedia() {
    setMediaError('')
    const url = remoteUrl.trim()
    if (!isHttpUrl(url)) {
      setMediaError(t('invalidRemoteImageUrl'))
      return
    }
    const id = crypto.randomUUID()
    const asset: MediaAsset = {
      id,
      type: 'remote',
      url,
      mimeType: remoteMimeType(url),
      caption: remoteCaption.trim() || undefined,
      author: remoteAuthor.trim() || undefined,
      credit: remoteCredit.trim() || undefined,
      license: remoteLicense.trim() || undefined,
      sourcePageUrl: remoteSourcePageUrl.trim() || undefined,
      sortOrder: mediaAssets.length,
      isPrimary: mediaAssets.length === 0,
    }
    setMediaAssets(normalizeMediaOrder([...mediaAssets, asset]))
    setNewMediaIds((ids) => new Set([...ids, id]))
    setRemoteUrl('')
    setRemoteCaption('')
    setRemoteAuthor('')
    setRemoteCredit('')
    setRemoteLicense('')
    setRemoteSourcePageUrl('')
  }

  async function searchCommons() {
    const keywords = commonsKeywords.trim()
    if (!keywords) {
      setCommonsError(t('commonsKeywordsRequired'))
      return
    }
    setCommonsLoading(true)
    setCommonsError('')
    setCommonsResults([])
    setCommonsFailedIds(new Set())
    try {
      const results = await searchWikimediaCommons(keywords)
      setCommonsResults(results)
      if (!results.length) setCommonsError(t('commonsNoResults'))
    } catch (error) {
      setCommonsError(error instanceof Error ? error.message : t('commonsNetworkError'))
    } finally {
      setCommonsLoading(false)
    }
  }

  function attachCommonsResult(result: WikimediaCommonsSearchResult) {
    const id = crypto.randomUUID()
    const isPng = result.imageUrl.split(/[?#]/)[0].toLowerCase().endsWith('.png')
      || result.thumbnailUrl.split(/[?#]/)[0].toLowerCase().endsWith('.png')
    const asset: MediaAsset = {
      id,
      type: 'remote',
      url: result.thumbnailUrl,
      filename: result.title.replace(/^File:/, ''),
      mimeType: isPng ? 'image/png' : 'image/jpeg',
      caption: result.caption,
      author: result.author,
      credit: result.credit,
      license: result.license,
      sourcePageUrl: result.filePageUrl,
      sortOrder: mediaAssets.length,
      isPrimary: mediaAssets.length === 0,
    }
    setMediaAssets(normalizeMediaOrder([...mediaAssets, asset]))
    setNewMediaIds((ids) => new Set([...ids, id]))
    setMediaError('')
    setFormMessage(t('photoAttachedSaveEvent'))
  }

  function moveMedia(assetId: string, offset: number) {
    const currentIndex = mediaAssets.findIndex((asset) => asset.id === assetId)
    const nextIndex = currentIndex + offset
    if (currentIndex < 0 || nextIndex < 0 || nextIndex >= mediaAssets.length) return
    const reordered = [...mediaAssets]
    const [moved] = reordered.splice(currentIndex, 1)
    reordered.splice(nextIndex, 0, moved)
    setMediaAssets(normalizeMediaOrder(reordered))
  }

  function setPrimary(assetId: string) {
    setMediaAssets(mediaAssets.map((asset) => ({
      ...asset,
      isPrimary: asset.id === assetId,
    })))
  }

  function removeMedia(asset: MediaAsset) {
    if (!window.confirm(t('confirmDeletePhotograph'))) return
    setMediaAssets((assets) => {
      const remaining = assets.filter((item) => item.id !== asset.id)
      if (asset.isPrimary && remaining.length) {
        remaining[0] = { ...remaining[0], isPrimary: true }
      }
      return normalizeMediaOrder(remaining)
    })
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setFormMessage('')
    const base = {
      id: initialEvent?.id ?? crypto.randomUUID(),
      trackId,
      title: title.trim(),
      description: description.trim() || undefined,
      category: category.trim() || undefined,
      sources: citation.trim() ? [{ citation: citation.trim() }] : [],
      mediaIds: mediaAssets.map((asset) => asset.id),
      startDate,
      startDatePrecision,
    }

    if (eventType === 'period' && !endDate.trim()) {
      setIssues([{ field: 'endDate', message: t('endDateRequired') }])
      return
    }

    let candidate: TimelineEvent
    if (eventType === 'period' && endDate) {
      candidate = {
        ...base,
        endDate,
        endDatePrecision,
      }
    } else if (eventType === 'point') {
      candidate = base
    } else {
      return
    }

    const validationIssues = validateEvent(candidate, new Set(tracks.map((track) => track.id)))
    if (validationIssues.length) {
      setIssues(validationIssues)
      return
    }

    setMediaError('')
    setSaving(true)
    const addedAssets = mediaAssets.filter((asset) => newMediaIds.has(asset.id))
    const existingAssets = mediaAssets.filter((asset) => !newMediaIds.has(asset.id))
    const addedSuccessfully: string[] = []
    try {
      for (const asset of existingAssets) {
        await updateMedia(asset)
      }
      for (const asset of addedAssets) {
        await addMedia(asset)
        addedSuccessfully.push(asset.id)
      }
    } catch (mediaOperationError) {
      if (addedSuccessfully.length) {
        await deleteMediaByIds(addedSuccessfully).catch((cleanupError: unknown) => {
          console.error('Could not remove unsaved media.', cleanupError)
        })
      }
      setMediaError(mediaOperationError instanceof Error
        ? mediaOperationError.message
        : t('mediaSaveFailed'))
      setSaving(false)
      return
    }

    const removedMediaIds = (initialEvent?.mediaIds ?? [])
      .filter((mediaId) => !mediaAssets.some((asset) => asset.id === mediaId))
    setIssues([])
    let saved: boolean
    try {
      saved = await onSubmit(candidate, removedMediaIds)
    } catch (submitError) {
      if (addedSuccessfully.length) {
        await deleteMediaByIds(addedSuccessfully).catch((cleanupError: unknown) => {
          console.error('Could not remove unsaved media.', cleanupError)
        })
      }
      setMediaError(submitError instanceof Error ? submitError.message : t('mediaSaveFailed'))
      setSaving(false)
      return
    }
    if (!saved) {
      if (addedSuccessfully.length) {
        await deleteMediaByIds(addedSuccessfully).catch((cleanupError: unknown) => {
          console.error('Could not remove unsaved media.', cleanupError)
        })
      }
      setMediaError(t('mediaSaveFailed'))
      setSaving(false)
      return
    }
    setSaving(false)
    setFormMessage(t('eventSavedConfirmation', { title: candidate.title }))
    setTitle('')
    setDescription('')
    setCategory('')
    setCitation('')
    setStartDate('')
    setEndDate('')
    setMediaAssets([])
    setNewMediaIds(new Set())
  }

  return (
    <form
      className="event-form"
      onSubmit={submit}
      noValidate
      aria-label={initialEvent ? t('editEvent') : t('addEvent')}
    >
      <label htmlFor="event-track">{t('historyTrack')}</label>
      <select
        id="event-track"
        value={trackId}
        onChange={(event) => setTrackId(event.target.value)}
        aria-invalid={Boolean(issueFor('trackId'))}
        aria-describedby={issueFor('trackId') ? 'event-track-error' : undefined}
      >
        <option value="">{t('selectTrack')}</option>
        {tracks.map((track) => (
          <option value={track.id} key={track.id}>{track.title}</option>
        ))}
      </select>
      {issueFor('trackId') && <p id="event-track-error" className="field-error">{issueFor('trackId')}</p>}

      <label htmlFor="event-title">{t('eventTitle')}</label>
      <input
        id="event-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-invalid={Boolean(issueFor('title'))}
        aria-describedby={issueFor('title') ? 'event-title-error' : undefined}
      />
      {issueFor('title') && <p id="event-title-error" className="field-error">{issueFor('title')}</p>}

      <label htmlFor="event-description">{t('description')}</label>
      <textarea
        id="event-description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      <label htmlFor="event-category">{t('category')}</label>
      <input
        id="event-category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      />

      <label htmlFor="event-citation">{t('sourceCitation')}</label>
      <input
        id="event-citation"
        value={citation}
        onChange={(event) => setCitation(event.target.value)}
      />

      <fieldset>
        <legend>{t('dateType')}</legend>
        <label>
          <input
            type="radio"
            name="event-type"
            value="point"
            checked={eventType === 'point'}
            onChange={() => setEventType('point')}
          />
          {t('pointEvent')}
        </label>
        <label>
          <input
            type="radio"
            name="event-type"
            value="period"
            checked={eventType === 'period'}
            onChange={() => setEventType('period')}
          />
          {t('dateRangeEvent')}
        </label>
      </fieldset>

      <label htmlFor="event-start-date">{t('startDate')}</label>
      <input
        id="event-start-date"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        placeholder={datePlaceholder(startDatePrecision)}
        aria-invalid={Boolean(issueFor('startDate'))}
        aria-describedby={issueFor('startDate') ? 'event-start-date-error' : undefined}
      />
      {issueFor('startDate') && <p id="event-start-date-error" className="field-error">{issueFor('startDate')}</p>}
      <label htmlFor="event-start-precision">{t('startPrecision')}</label>
      <select
        id="event-start-precision"
        value={startDatePrecision}
        onChange={(event) => {
          if (isDatePrecision(event.target.value)) {
            setStartDatePrecision(event.target.value)
          }
        }}
      >
        <option value="year">{t('year')}</option>
        <option value="month">{t('yearMonth')}</option>
        <option value="day">{t('fullDate')}</option>
      </select>

      {eventType === 'period' && (
        <>
          <label htmlFor="event-end-date">{t('endDate')}</label>
          <input
            id="event-end-date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            placeholder={datePlaceholder(endDatePrecision)}
            aria-invalid={Boolean(issueFor('endDate'))}
            aria-describedby={issueFor('endDate') ? 'event-end-date-error' : undefined}
          />
          {issueFor('endDate') && <p id="event-end-date-error" className="field-error">{issueFor('endDate')}</p>}
          <label htmlFor="event-end-precision">{t('endPrecision')}</label>
          <select
            id="event-end-precision"
            value={endDatePrecision}
            onChange={(event) => {
              if (isDatePrecision(event.target.value)) {
                setEndDatePrecision(event.target.value)
              }
            }}
          >
            <option value="year">{t('year')}</option>
            <option value="month">{t('yearMonth')}</option>
            <option value="day">{t('fullDate')}</option>
          </select>
        </>
      )}

      <section className="event-media-editor" aria-label={t('photographs')}>
        <h4>{t('photographs')}</h4>
        {mediaError && <p className="media-error">{mediaError}</p>}

        <label htmlFor="event-local-media">{t('addLocalPhotographs')}</label>
        <input
          id="event-local-media"
          type="file"
          accept="image/jpeg,image/png,.jpg,.jpeg,.png"
          multiple
          onChange={addLocalFiles}
        />

        <fieldset className="remote-media-fields">
          <legend>{t('addRemotePhotograph')}</legend>
          <label htmlFor="remote-media-url">{t('imageUrl')}</label>
          <input id="remote-media-url" type="url" value={remoteUrl} onChange={(event) => setRemoteUrl(event.target.value)} />
          <label htmlFor="remote-media-caption">{t('caption')}</label>
          <input id="remote-media-caption" value={remoteCaption} onChange={(event) => setRemoteCaption(event.target.value)} />
          <label htmlFor="remote-media-author">{t('author')}</label>
          <input id="remote-media-author" value={remoteAuthor} onChange={(event) => setRemoteAuthor(event.target.value)} />
          <label htmlFor="remote-media-credit">{t('credit')}</label>
          <input id="remote-media-credit" value={remoteCredit} onChange={(event) => setRemoteCredit(event.target.value)} />
          <label htmlFor="remote-media-license">{t('license')}</label>
          <input id="remote-media-license" value={remoteLicense} onChange={(event) => setRemoteLicense(event.target.value)} />
          <label htmlFor="remote-media-source">{t('commonsFilePage')}</label>
          <input id="remote-media-source" type="url" value={remoteSourcePageUrl} onChange={(event) => setRemoteSourcePageUrl(event.target.value)} />
          <button type="button" onClick={addRemoteMedia}>{t('addPhotograph')}</button>
        </fieldset>

        <fieldset className="commons-media-search">
          <legend>{t('commonsSearch')}</legend>
          <p className="commons-privacy-note">{t('commonsPrivacyNote')}</p>
          <label htmlFor="commons-search-keywords">{t('searchKeywords')}</label>
          <input
            id="commons-search-keywords"
            value={commonsKeywords}
            onChange={(event) => setCommonsKeywords(event.target.value)}
          />
          <button type="button" disabled={commonsLoading} onClick={() => void searchCommons()}>
            {commonsLoading ? t('searchingCommons') : t('searchCommons')}
          </button>
          {commonsError && <p className="media-error" role="alert">{commonsError}</p>}
          {commonsResults.length > 0 && (
            <div className="commons-results" aria-live="polite">
              {commonsResults.map((result) => (
                <article className="commons-result" key={result.pageId || result.filePageUrl}>
                  {commonsFailedIds.has(result.pageId) ? (
                    <div className="commons-image-unavailable">{t('imageUnavailable')}</div>
                  ) : (
                    <img
                      src={result.thumbnailUrl}
                      alt={result.caption || result.title}
                      onError={() => setCommonsFailedIds((ids) => new Set([...ids, result.pageId]))}
                    />
                  )}
                  <strong>{result.caption || result.title}</strong>
                  {(result.author || result.credit) && (
                    <span>{result.author || result.credit}</span>
                  )}
                  {result.license && <span>{t('license')}: {result.license}</span>}
                  <a href={result.filePageUrl} target="_blank" rel="noreferrer">
                    {t('commonsFilePage')}
                  </a>
                  <button
                    type="button"
                    disabled={mediaAssets.some((asset) => asset.sourcePageUrl === result.filePageUrl)}
                    onClick={() => attachCommonsResult(result)}
                  >
                    {mediaAssets.some((asset) => asset.sourcePageUrl === result.filePageUrl)
                      ? t('photographAttached')
                      : t('attachPhotograph')}
                  </button>
                </article>
              ))}
            </div>
          )}
        </fieldset>

        {mediaAssets.length > 0 && (
          <div className="media-editor-list">
            {mediaAssets.map((asset, index) => {
              const url = asset.type === 'local' ? localUrls.get(asset.id) : asset.url
              function updateAsset(patch: Partial<MediaAsset>) {
                setMediaAssets((assets) => assets.map((item) =>
                  item.id === asset.id ? { ...item, ...patch } as MediaAsset : item,
                ))
              }
              return (
                <article className="media-editor-item" key={asset.id}>
                  <span className="media-source-badge">
                    {asset.type === 'local' ? t('localPhotograph') : t('remotePhotograph')}
                  </span>
                  {url && (
                    <button type="button" className="media-preview-button" onClick={() => setLightboxAsset(asset)} aria-label={t('openPhotograph')}>
                      <img src={url} alt={asset.caption || asset.filename || t('photograph')} />
                    </button>
                  )}
                  {asset.type === 'remote' && (
                    <label>
                      {t('imageUrl')}
                      <input value={asset.url} type="url" onChange={(event) => updateAsset({ url: event.target.value })} />
                    </label>
                  )}
                  <label>
                    {t('caption')}
                    <input value={asset.caption ?? ''} onChange={(event) => updateAsset({ caption: event.target.value || undefined })} />
                  </label>
                  <label>
                    {t('author')}
                    <input value={asset.author ?? ''} onChange={(event) => updateAsset({ author: event.target.value || undefined })} />
                  </label>
                  <label>
                    {t('credit')}
                    <input value={asset.credit ?? ''} onChange={(event) => updateAsset({ credit: event.target.value || undefined })} />
                  </label>
                  <label>
                    {t('license')}
                    <input value={asset.license ?? ''} onChange={(event) => updateAsset({ license: event.target.value || undefined })} />
                  </label>
                  <label>
                    {t('commonsFilePage')}
                    <input value={asset.sourcePageUrl ?? ''} type="url" onChange={(event) => updateAsset({ sourcePageUrl: event.target.value || undefined })} />
                  </label>
                  <label className="media-primary-control">
                    <input type="radio" name={`primary-media-${initialEvent?.id ?? 'new'}`} checked={asset.isPrimary} onChange={() => setPrimary(asset.id)} />
                    {t('primaryPhotograph')}
                  </label>
                  <div className="media-order-actions">
                    <button type="button" disabled={index === 0} onClick={() => moveMedia(asset.id, -1)}>{t('moveEarlier')}</button>
                    <button type="button" disabled={index === mediaAssets.length - 1} onClick={() => moveMedia(asset.id, 1)}>{t('moveLater')}</button>
                    <button type="button" className="media-delete-button" onClick={() => removeMedia(asset)}>{t('deletePhotograph')}</button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>
      {lightboxAsset && (
        <div className="media-lightbox" role="dialog" aria-modal="true" aria-label={t('photographPreview')}>
          <button type="button" className="media-lightbox-close" onClick={() => setLightboxAsset(null)}>{t('close')}</button>
          <img
            src={lightboxAsset.type === 'local' ? localUrls.get(lightboxAsset.id) : lightboxAsset.url}
            alt={lightboxAsset.caption || t('photograph')}
          />
        </div>
      )}

      {issues.length > 0 && (
        <p className="field-error" role="alert">{t('eventFormCheckFields')}</p>
      )}
      {mediaError && <p className="media-error" role="alert">{mediaError}</p>}
      {formMessage && <p className="event-form-message" role="status">{formMessage}</p>}
      <button type="submit" disabled={!tracks.length || saving}>
        {saving ? t('savingEvent') : initialEvent ? t('update') : t('add')}
      </button>
      {onCancel && (
        <button type="button" className="secondary-button" onClick={onCancel}>
          {t('cancelEditing')}
        </button>
      )}
    </form>
  )
}
