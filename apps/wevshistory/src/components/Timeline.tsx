import type { Track } from '../types/track'

interface TimelineProps {
  tracks: Track[]
}

export function Timeline({ tracks }: TimelineProps) {
  if (tracks.length === 0) {
    return (
      <div className="timeline-empty">
        <div className="timeline-empty-inner">
          <svg
            className="timeline-glyph"
            viewBox="0 0 54 54"
            role="img"
            aria-labelledby="timeline-glyph-title"
          >
            <title id="timeline-glyph-title">Two histories share one time scale</title>
            <path d="M7 17h40M7 37h40M14 12v10m13-10v10m13-10v10M14 32v10m13-10v10m13-10v10" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="27" cy="17" r="3" fill="currentColor" />
            <circle cx="40" cy="37" r="3" fill="currentColor" />
          </svg>
          <h3>Your shared timeline starts here</h3>
          <p>Add a history track to prepare the comparison. Events and dates will appear here.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="timeline-lanes" role="list" aria-label="Tracks on the shared timeline">
      {tracks.map((track) => (
        <div className="timeline-lane" role="listitem" key={track.id}>
          <span className="lane-label">{track.title}</span>
          <span className="lane-line" aria-hidden="true" />
        </div>
      ))}
    </div>
  )
}
