import { useState, type FormEvent } from 'react'
import type { Track } from '../types/track'
import {
  getTrackColor,
  getTrackFontFamily,
  getTrackFontStyle,
  getTrackFontWeight,
  TRACK_FONTS,
} from '../utils/trackAppearance'
import { useI18n } from '../i18n'

interface TrackEditorProps {
  trackName: string
  tracks: Track[]
  error?: string
  onEditEvent?: (event: Track['events'][number]) => void
  onDeleteEvent?: (event: Track['events'][number]) => void
  editingEventId?: string
  onTrackAppearanceChange?: (
    trackId: string,
    appearance: Partial<Pick<Track, 'color' | 'fontFamily' | 'bold' | 'italic'>>,
  ) => void
  onTrackNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  showcaseOptions?: Array<{ id: string; title: string; trackCount: number }>
  onAddShowcase?: (showcaseId: string) => void
  hiddenTrackIds?: Set<string>
  onToggleTrackVisibility?: (trackId: string, visible: boolean) => void
  onMergeTracks?: (trackIds: string[]) => void
  leadingTrackId?: string
  onSetLeadingTrack?: (trackId: string | undefined) => void
}

export function TrackEditor({
  trackName,
  tracks,
  error,
  onEditEvent,
  onDeleteEvent,
  editingEventId,
  onTrackAppearanceChange,
  onTrackNameChange,
  onSubmit,
  showcaseOptions = [],
  onAddShowcase,
  hiddenTrackIds = new Set(),
  onToggleTrackVisibility,
  onMergeTracks,
  leadingTrackId,
  onSetLeadingTrack,
}: TrackEditorProps) {
  const { t, language } = useI18n()
  const showcaseTitle = (option: { id: string; title: string }) => {
    if (option.id === 'showcase-poland-modern') {
      return language === 'pl' ? 'Nowoczesna historia Polski' : 'Modern history of Poland'
    }
    if (option.id === 'showcase-discoveries') {
      return language === 'pl' ? 'Odkrycia' : 'Discoveries'
    }
    if (option.id === 'showcase-music-art') {
      return language === 'pl' ? 'Muzyka i sztuka' : 'Music and art'
    }
    if (option.id === 'showcase-world-wars') {
      return language === 'pl' ? 'Wojny światowe' : 'World wars'
    }
    return option.title
  }
  const [selectedShowcaseId, setSelectedShowcaseId] = useState(
    showcaseOptions.find((option) => option.id === 'showcase-poland-modern')?.id
      ?? showcaseOptions[0]?.id
      ?? '',
  )
  const [mergeTrackIds, setMergeTrackIds] = useState<Set<string>>(new Set())

  return (
    <>
      <form className="track-form" onSubmit={onSubmit}>
        <label htmlFor="track-name">{t('historyPerspective')}</label>
        <input
          id="track-name"
          name="trackName"
          value={trackName}
          onChange={(event) => onTrackNameChange(event.target.value)}
          placeholder={t('trackPlaceholder')}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'track-name-error' : undefined}
        />
        {error && <p id="track-name-error" className="field-error">{error}</p>}
        <button type="submit">{t('addHistoryPerspective')}</button>
      </form>

      {showcaseOptions.length > 0 && onAddShowcase && (
        <div className="showcase-track-adder">
          <label htmlFor="showcase-track-select">{t('addFromReady')}</label>
          <select
            id="showcase-track-select"
            value={selectedShowcaseId}
            onChange={(event) => setSelectedShowcaseId(event.target.value)}
          >
            {showcaseOptions.map((option) => (
              <option value={option.id} key={option.id}>
                {showcaseTitle(option)} · {option.trackCount} {
                  option.trackCount === 1 ? t('lineSingular') : t('linePlural')
                }
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => selectedShowcaseId && onAddShowcase(selectedShowcaseId)}
            disabled={!selectedShowcaseId}
          >
            {t('addReadyHistory')}
          </button>
        </div>
      )}

      {tracks.length > 0 && (
        <ul className="track-list" aria-label={t('historyTracksAria')}>
          {tracks.map((track, index) => (
            <li key={track.id}>
              <span
                className="track-marker"
                style={{ backgroundColor: getTrackColor(track.color, index) }}
                aria-hidden="true"
              />
              <span className="track-item-copy">
                <span
                  className="track-item-title"
                  style={{
                    fontWeight: getTrackFontWeight(index, track.bold),
                    fontStyle: getTrackFontStyle(index, track.italic),
                    fontFamily: getTrackFontFamily(track.fontFamily),
                  }}
                >
                  {track.title}
                </span>
                {track.events.some((event) => event.category) && (
                  <span className="track-categories">
                    {[...new Set(track.events.map((event) => event.category).filter(Boolean))].join(', ')}
                  </span>
                )}
                {track.events.length > 0 && (
                  <details className="track-events">
                    <summary>
                      {t('trackEventsSummary', {
                        count: track.events.length,
                        eventWord: track.events.length === 1 ? t('eventSingular') : t('eventPlural'),
                      })}
                    </summary>
                    <div className="track-events-list">
                      {track.events.map((event) => (
                        <span
                          className={`track-event-actions${editingEventId === event.id ? ' track-event-actions--editing' : ''}`}
                          key={event.id}
                        >
                          <span>{event.title}</span>
                          {(onEditEvent || onDeleteEvent) && (
                            <span className="track-event-buttons">
                              {onEditEvent && (
                                <button type="button" onClick={() => onEditEvent(event)}>{t('edit')}</button>
                              )}
                              {onDeleteEvent && (
                                <button type="button" onClick={() => onDeleteEvent(event)}>{t('delete')}</button>
                              )}
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </details>
                )}
              </span>
              <div className="track-appearance-controls">
                <label className="track-color-control">
                  <span>{t('color')}</span>
                  <input
                    type="color"
                    aria-label={t('colorFor', { color: t('color'), title: track.title })}
                    value={getTrackColor(track.color, index)}
                    disabled={!onTrackAppearanceChange}
                    onChange={(event) => onTrackAppearanceChange?.(track.id, { color: event.target.value })}
                  />
                </label>
                <label className="track-font-family-control">
                  <span>{t('font')}</span>
                  <select
                    aria-label={t('fontFor', { font: t('font'), title: track.title })}
                    value={getTrackFontFamily(track.fontFamily)}
                    disabled={!onTrackAppearanceChange}
                    onChange={(event) => onTrackAppearanceChange?.(track.id, { fontFamily: event.target.value })}
                  >
                    {TRACK_FONTS.map((font) => (
                      <option key={font.label} value={font.value} style={{ fontFamily: font.value }}>
                        {font.label}
                      </option>
                    ))}
                  </select>
                </label>
                <div className="track-font-flags" role="group" aria-label={t('fontStyleFor', { title: track.title })}>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={t('boldFor', { bold: t('bold'), title: track.title })}
                      checked={getTrackFontWeight(index, track.bold) === 700}
                      disabled={!onTrackAppearanceChange}
                      onChange={(event) => onTrackAppearanceChange?.(track.id, { bold: event.target.checked })}
                    />
                    {t('bold')}
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={t('italicFor', { italic: t('italic'), title: track.title })}
                      checked={getTrackFontStyle(index, track.italic) === 'italic'}
                      disabled={!onTrackAppearanceChange}
                      onChange={(event) => onTrackAppearanceChange?.(track.id, { italic: event.target.checked })}
                    />
                    {t('italic')}
                  </label>
                </div>
              </div>
              {(onToggleTrackVisibility || onMergeTracks) && (
                <div className="track-view-controls">
                  {onSetLeadingTrack && (
                    <label>
                      <input
                        type="radio"
                        name="leading-track"
                        checked={leadingTrackId === track.id}
                        disabled={track.events.length === 0}
                        onChange={(event) => onSetLeadingTrack(event.target.checked ? track.id : undefined)}
                      />
                      {t('setAsLeading')}
                    </label>
                  )}
                  {onToggleTrackVisibility && (
                    <label>
                      <input
                        type="checkbox"
                        checked={!hiddenTrackIds.has(track.id)}
                        onChange={(event) => onToggleTrackVisibility(track.id, event.target.checked)}
                      />
                      {hiddenTrackIds.has(track.id) ? t('showTrack') : t('hideTrack')}
                    </label>
                  )}
                  {onMergeTracks && (
                    <label>
                      <input
                        type="checkbox"
                        checked={mergeTrackIds.has(track.id)}
                        onChange={(event) => {
                          setMergeTrackIds((selected) => {
                            const next = new Set(selected)
                            if (event.target.checked) next.add(track.id)
                            else next.delete(track.id)
                            return next
                          })
                        }}
                      />
                      {t('selectForMerge')}
                    </label>
                  )}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {onMergeTracks && mergeTrackIds.size >= 2 && (
        <button
          type="button"
          className="merge-tracks-button"
          onClick={() => {
            onMergeTracks([...mergeTrackIds])
            setMergeTrackIds(new Set())
          }}
        >
          {t('mergeTracks')}
        </button>
      )}
    </>
  )
}
