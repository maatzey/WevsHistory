import type { FormEvent } from 'react'
import type { Track } from '../types/track'

interface TrackEditorProps {
  trackName: string
  tracks: Track[]
  onTrackNameChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
}

export function TrackEditor({
  trackName,
  tracks,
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
        />
        <button type="submit">Add history track</button>
      </form>

      {tracks.length > 0 && (
        <ul className="track-list" aria-label="History tracks">
          {tracks.map((track) => (
            <li key={track.id}>
              <span className="track-marker" aria-hidden="true" />
              <span>{track.title}</span>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
