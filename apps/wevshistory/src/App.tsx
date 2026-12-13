import { useState, type FormEvent } from 'react'
import { Timeline } from './components/Timeline'
import { TrackEditor } from './components/TrackEditor'
import type { Track } from './types/track'
import './App.css'

function App() {
  const [projectTitle, setProjectTitle] = useState('Untitled comparison')
  const [tracks, setTracks] = useState<Track[]>([])
  const [trackName, setTrackName] = useState('')
  const [message, setMessage] = useState('')

  function addTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = trackName.trim()
    if (!title) {
      setMessage('Enter a name for this history.')
      return
    }

    setTracks((currentTracks) => [
      ...currentTracks,
      {
        id: crypto.randomUUID(),
        title,
        sortOrder: currentTracks.length,
        events: [],
      },
    ])
    setTrackName('')
    setMessage(`${title} added to this comparison.`)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href="/" aria-label="WevsHistory home">
          <span className="brand-mark" aria-hidden="true">W</span>
          <span>WevsHistory</span>
        </a>
        <span className="header-note">A workspace for comparing histories</span>
      </header>

      <main>
        <section className="workspace-intro" aria-labelledby="page-title">
          <div className="intro-copy">
            <p className="eyebrow">COMPARATIVE HISTORY · PHASE 1</p>
            <h1 id="page-title">See histories in the same moment.</h1>
            <p className="intro-description">
              Build parallel tracks for places, people, organizations, or ideas.
              Every history will share one time scale.
            </p>
          </div>
          <label className="project-field">
            <span>Project name</span>
            <input
              aria-label="Project name"
              value={projectTitle}
              onChange={(event) => setProjectTitle(event.target.value)}
            />
          </label>
        </section>

        <div className="workspace-grid">
          <section className="tracks-panel" aria-labelledby="tracks-heading">
            <div className="panel-heading">
              <div>
                <p className="eyebrow">YOUR COMPARISON</p>
                <h2 id="tracks-heading">History tracks</h2>
              </div>
              <span
                className="count-badge"
                aria-label={`${tracks.length} ${tracks.length === 1 ? 'track' : 'tracks'}`}
              >
                {String(tracks.length).padStart(2, '0')}
              </span>
            </div>

            <TrackEditor
              trackName={trackName}
              tracks={tracks}
              onTrackNameChange={setTrackName}
              onSubmit={addTrack}
            />
            <p className="storage-note">
              This early workspace does not save changes yet.
            </p>
          </section>

          <section className="timeline-panel" aria-labelledby="timeline-heading">
            <div className="panel-heading timeline-heading">
              <div>
                <p className="eyebrow">SHARED TIME SCALE</p>
                <h2 id="timeline-heading">{projectTitle || 'Untitled comparison'}</h2>
              </div>
              <span className="timeline-status">DRAFT</span>
            </div>
            <Timeline tracks={tracks} />
          </section>
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {message}
        </p>
      </main>

      <footer className="app-footer">
        <span>WevsHistory</span>
        <span>Keep the dates. See the connections.</span>
      </footer>
    </div>
  )
}

export default App
