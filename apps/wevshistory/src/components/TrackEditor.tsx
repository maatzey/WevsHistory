import type { FormEvent } from 'react'
import type { Track } from '../types/track'

interface TrackEditorProps {
  trackName: string
  tracks: Track[]
  error?: string
  onEditEvent?: (event: Track['events'][number]) => void
  onDeleteEvent?: (event: Track['events'][number]) => void
  onTrackNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function TrackEditor({
  trackName,
  tracks,
  error,
  onEditEvent,
  onDeleteEvent,
  onTrackNameChange,
  onSubmit,
}: TrackEditorProps) {
  return (
    <>
      <form className="track-form" onSubmit={onSubmit}>
        <label htmlFor="track-name">Name a history to compare</label>
        <input
          id="track-name"
          name="trackName"
          value={trackName}
          onChange={(event) => onTrackNameChange(event.target.value)}
          placeholder="For example, a city or company"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? 'track-name-error' : undefined}
        />
        {error && <p id="track-name-error" className="field-error">{error}</p>}
        <button type="submit">Add history track</button>
      </form>

      {tracks.length > 0 && (
        <ul className="track-list" aria-label="History tracks">
          {tracks.map((track) => (
            <li key={track.id}>
              <span className="track-marker" aria-hidden="true" />
              <span className="track-item-copy">
                <span>{track.title}</span>
                {track.events.some((event) => event.category) && (
                  <span className="track-categories">
                    {[...new Set(track.events.map((event) => event.category).filter(Boolean))].join(', ')}
                  </span>
                )}
                {track.events.map((event) => (
                  <span className="track-event-actions" key={event.id}>
                    <span>{event.title}</span>
                    {onEditEvent && (
                      <button type="button" onClick={() => onEditEvent(event)}>Edit</button>
                    )}
                    {onDeleteEvent && (
                      <button type="button" onClick={() => onDeleteEvent(event)}>Delete</button>
                    )}
                  </span>
                ))}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
