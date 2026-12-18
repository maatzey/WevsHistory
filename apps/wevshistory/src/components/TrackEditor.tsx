import { useState, type FormEvent } from 'react'
import type { Track } from '../types/track'
import {
  getTrackColor,
  getTrackFontFamily,
  getTrackFontStyle,
  getTrackFontWeight,
  TRACK_FONTS,
} from '../utils/trackAppearance'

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
}: TrackEditorProps) {
  const [selectedShowcaseId, setSelectedShowcaseId] = useState(
    showcaseOptions.find((option) => option.id === 'showcase-poland-modern')?.id
      ?? showcaseOptions[0]?.id
      ?? '',
  )

  return (
    <>
      <form className="track-form" onSubmit={onSubmit}>
        <label htmlFor="track-name">History perspective</label>
        <input
          id="track-name"
          name="trackName"
          value={trackName}
          onChange={(event) => onTrackNameChange(event.target.value)}
          placeholder="This is going to be the history of..."
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'track-name-error' : undefined}
        />
        {error && <p id="track-name-error" className="field-error">{error}</p>}
        <button type="submit">Add new history perspective</button>
      </form>

      {showcaseOptions.length > 0 && onAddShowcase && (
        <div className="showcase-track-adder">
          <label htmlFor="showcase-track-select">Dodaj do porównania z gotowych</label>
          <select
            id="showcase-track-select"
            value={selectedShowcaseId}
            onChange={(event) => setSelectedShowcaseId(event.target.value)}
          >
            {showcaseOptions.map((option) => (
              <option value={option.id} key={option.id}>
                {option.title} · {option.trackCount} {option.trackCount === 1 ? 'linia' : 'linie'}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => selectedShowcaseId && onAddShowcase(selectedShowcaseId)}
            disabled={!selectedShowcaseId}
          >
            Dodaj gotową historię
          </button>
        </div>
      )}

      {tracks.length > 0 && (
        <ul className="track-list" aria-label="History tracks">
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
                {track.events.map((event) => (
                  <span
                    className={`track-event-actions${editingEventId === event.id ? ' track-event-actions--editing' : ''}`}
                    key={event.id}
                  >
                    <span>{event.title}</span>
                    {(onEditEvent || onDeleteEvent) && (
                      <span className="track-event-buttons">
                        {onEditEvent && (
                          <button type="button" onClick={() => onEditEvent(event)}>Edit</button>
                        )}
                        {onDeleteEvent && (
                          <button type="button" onClick={() => onDeleteEvent(event)}>Delete</button>
                        )}
                      </span>
                    )}
                  </span>
                ))}
              </span>
              <div className="track-appearance-controls">
                <label className="track-color-control">
                  <span>Color</span>
                  <input
                    type="color"
                    aria-label={`Color for ${track.title}`}
                    value={getTrackColor(track.color, index)}
                    disabled={!onTrackAppearanceChange}
                    onChange={(event) => onTrackAppearanceChange?.(track.id, { color: event.target.value })}
                  />
                </label>
                <label className="track-font-family-control">
                  <span>Font</span>
                  <select
                    aria-label={`Font for ${track.title}`}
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
                <div className="track-font-flags" role="group" aria-label={`Font style for ${track.title}`}>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Bold for ${track.title}`}
                      checked={getTrackFontWeight(index, track.bold) === 700}
                      disabled={!onTrackAppearanceChange}
                      onChange={(event) => onTrackAppearanceChange?.(track.id, { bold: event.target.checked })}
                    />
                    Bold
                  </label>
                  <label>
                    <input
                      type="checkbox"
                      aria-label={`Italic for ${track.title}`}
                      checked={getTrackFontStyle(index, track.italic) === 'italic'}
                      disabled={!onTrackAppearanceChange}
                      onChange={(event) => onTrackAppearanceChange?.(track.id, { italic: event.target.checked })}
                    />
                    Italic
                  </label>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
