import { useEffect, useState, type FormEvent } from 'react'
import { Timeline } from './components/Timeline'
import { TrackEditor } from './components/TrackEditor'
import { EventForm } from './components/EventForm'
import { ImportExportPanel } from './components/ImportExportPanel'
import { StartScreen } from './components/StartScreen'
import showcaseData from './data/showcase-tracks.json'
import musicArtData from './data/showcase-music-art.json'
import buildingsData from './data/showcase-buildings.json'
import worldWarsData from './data/showcase-world-wars.json'
import type { Track } from './types/track'
import type { TimelineEvent } from './types/event'
import type { ComparisonProject } from './types/project'
import { createProject, readAllProjects, updateProject } from './services/storage'
import { getTrackColor, getTrackFontFamily } from './utils/trackAppearance'
import './App.css'

function App() {
  const [projectTitle, setProjectTitle] = useState('Untitled comparison')
  const [tracks, setTracks] = useState<Track[]>([])
  const [trackName, setTrackName] = useState('')
  const [trackNameError, setTrackNameError] = useState('')
  const [message, setMessage] = useState('')
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | undefined>()
  const [projectId, setProjectId] = useState<string>(() => crypto.randomUUID())
  const [createdAt, setCreatedAt] = useState(() => new Date().toISOString())
  const [projectPersisted, setProjectPersisted] = useState(false)
  const [storageState, setStorageState] = useState<'loading' | 'empty' | 'ready' | 'error'>('loading')
  const [storageMessage, setStorageMessage] = useState('')
  const [showStartScreen, setShowStartScreen] = useState(true)
  const [readOnlyExample, setReadOnlyExample] = useState(false)
  const [showcaseDatasetVersion, setShowcaseDatasetVersion] = useState<string | undefined>()
  const [isEditorCollapsed, setIsEditorCollapsed] = useState(false)
  const [savedProjects, setSavedProjects] = useState<ComparisonProject[]>([])

  useEffect(() => {
    readAllProjects()
      .then((projects) => {
        setSavedProjects(projects)
        if (projects.length) {
          const project = projects[0]
          setProjectId(project.id)
          setProjectTitle(project.title)
          setTracks(project.tracks)
          setCreatedAt(project.createdAt)
          setProjectPersisted(true)
          setStorageState('ready')
          setStorageMessage('Project restored from local browser storage.')
        } else {
          setStorageState('empty')
          setStorageMessage('No saved projects yet.')
        }
      })
      .catch((error: unknown) => {
        setStorageState('error')
        setStorageMessage(
          error instanceof Error
            ? error.message
            : 'Local project storage is unavailable.',
        )
      })
  }, [])

  async function persistProject(title: string, nextTracks: Track[]) {
    const project: ComparisonProject = {
      id: projectId,
      title: title.trim() || 'Untitled comparison',
      createdAt,
      updatedAt: new Date().toISOString(),
      tracks: nextTracks,
    }

    try {
      if (projectPersisted) {
        await updateProject(project)
      } else {
        await createProject(project)
        setProjectPersisted(true)
      }
      setSavedProjects((projects) => {
        const remaining = projects.filter((item) => item.id !== project.id)
        return [project, ...remaining].sort((left, right) =>
          right.updatedAt.localeCompare(left.updatedAt),
        )
      })
      setStorageState('ready')
      setStorageMessage('Saved locally in this browser.')
    } catch (error) {
      setStorageState('error')
      setStorageMessage(error instanceof Error ? error.message : 'The project could not be saved.')
    }
  }

  async function importProject(importedProject: ComparisonProject, mode: 'new' | 'append') {
    setReadOnlyExample(false)
    setShowStartScreen(false)
    setShowcaseDatasetVersion(undefined)
    if (mode === 'new') {
      const tracksWithAppearance = importedProject.tracks.map((track, index) => ({
        ...track,
        color: getTrackColor(track.color, index),
        fontFamily: getTrackFontFamily(track.fontFamily),
        bold: track.bold ?? index % 3 === 0,
        italic: track.italic ?? index % 3 === 2,
      }))
      const projectWithAppearance = { ...importedProject, tracks: tracksWithAppearance }
      setProjectId(importedProject.id)
      setProjectTitle(importedProject.title)
      setTracks(tracksWithAppearance)
      setCreatedAt(importedProject.createdAt)
      setProjectPersisted(true)
      try {
        await updateProject(projectWithAppearance)
        setStorageState('ready')
        setStorageMessage('Imported project saved locally.')
      } catch (error) {
        setStorageState('error')
        setStorageMessage(error instanceof Error ? error.message : 'The imported project could not be saved.')
      }
      setMessage('Imported project loaded.')
      return
    }

    const existingIds = new Set(tracks.map((track) => track.id))
    const appendedTracks = importedProject.tracks.map((track, index) => {
      let trackId = track.id
      if (existingIds.has(trackId)) trackId = crypto.randomUUID()
      existingIds.add(trackId)
      return {
        ...track,
        id: trackId,
        color: getTrackColor(track.color, tracks.length + index),
        fontFamily: getTrackFontFamily(track.fontFamily),
        events: track.events.map((event) => ({ ...event, trackId })),
      }
    })
    const nextTracks = [...tracks, ...appendedTracks]
    setTracks(nextTracks)
    await persistProject(projectTitle, nextTracks)
    setMessage(`Added ${appendedTracks.length} tracks from the imported project.`)
  }

  function openShowcase(editable: boolean, showcaseId = 'showcase-inventions') {
    const showcase = [showcaseData, musicArtData, buildingsData, worldWarsData]
      .find((item) => item.project.id === showcaseId) ?? showcaseData
    const project = showcase.project as ComparisonProject
    setShowcaseDatasetVersion(showcase.datasetVersion)
    setProjectTitle(project.title)
    setProjectId(editable ? crypto.randomUUID() : project.id)
    setCreatedAt(project.createdAt)
    setTracks(project.tracks)
    setReadOnlyExample(!editable)
    setProjectPersisted(editable)
    setShowStartScreen(false)
    setMessage(editable
      ? 'A separate editable local copy of the example is open.'
      : 'The reviewed example is open read-only.')
  }

  function createBlankProject() {
    setShowcaseDatasetVersion(undefined)
    setProjectId(crypto.randomUUID())
    setProjectTitle('Untitled comparison')
    setCreatedAt(new Date().toISOString())
    setTracks([])
    setReadOnlyExample(false)
    setProjectPersisted(false)
    setShowStartScreen(false)
  }

  function addShowcaseTracks(showcaseId: string) {
    const showcase = [showcaseData, musicArtData, buildingsData, worldWarsData]
      .find((item) => item.project.id === showcaseId)
    if (!showcase) return

    const project = showcase.project as ComparisonProject
    const existingIds = new Set(tracks.map((track) => track.id))
    const appendedTracks = project.tracks.map((track, index) => {
      let trackId = track.id
      if (existingIds.has(trackId)) trackId = crypto.randomUUID()
      existingIds.add(trackId)
      return {
        ...track,
        id: trackId,
        sortOrder: tracks.length + index,
        color: getTrackColor(track.color, tracks.length + index),
        fontFamily: getTrackFontFamily(track.fontFamily),
        bold: track.bold ?? ((tracks.length + index) % 3 === 0),
        italic: track.italic ?? ((tracks.length + index) % 3 === 2),
        events: track.events.map((event) => ({ ...event, trackId })),
      }
    })
    const nextTracks = [...tracks, ...appendedTracks]
    setTracks(nextTracks)
    setReadOnlyExample(false)
    setShowcaseDatasetVersion(undefined)
    void persistProject(projectTitle, nextTracks)
    setMessage(`Dodano gotową historię: ${showcase.topic}.`)
  }

  function openSavedProject(project: ComparisonProject) {
    setProjectId(project.id)
    setProjectTitle(project.title)
    setCreatedAt(project.createdAt)
    setTracks(project.tracks)
    setReadOnlyExample(false)
    setProjectPersisted(true)
    setShowcaseDatasetVersion(undefined)
    setShowStartScreen(false)
    setStorageState('ready')
    setStorageMessage('Saved project restored from local browser storage.')
  }

  function addTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = trackName.trim()
    if (!title) {
      setMessage('Enter a name for this history.')
      setTrackNameError('Enter a name for this history.')
      return
    }
    setTrackNameError('')

    const newTrack: Track = {
      id: crypto.randomUUID(),
      title,
      sortOrder: tracks.length,
      color: getTrackColor(undefined, tracks.length),
      events: [],
    }
    const nextTracks = [
      ...tracks,
      newTrack,
    ]
    setTracks(nextTracks)
    void persistProject(projectTitle, nextTracks)
    setTrackName('')
    setMessage(`${title} added to this comparison.`)
  }

  function addEvent(event: TimelineEvent) {
    const nextTracks = tracks.map((track) =>
        track.id === event.trackId
          ? { ...track, events: [...track.events, event] }
          : track,
    )
    setTracks(nextTracks)
    void persistProject(projectTitle, nextTracks)
    setMessage(`${event.title} added to the comparison.`)
  }

  function updateEvent(event: TimelineEvent) {
    const nextTracks = tracks.map((track) => ({
        ...track,
        events: track.id === event.trackId
          ? [...track.events.filter((item) => item.id !== event.id), event]
          : track.events.filter((item) => item.id !== event.id),
      }))
    setTracks(nextTracks)
    void persistProject(projectTitle, nextTracks)
    setEditingEvent(undefined)
    setMessage(`${event.title} updated in the comparison.`)
  }

  function updateTrackAppearance(
    trackId: string,
    appearance: Partial<Pick<Track, 'color' | 'fontFamily' | 'bold' | 'italic'>>,
  ) {
    const nextTracks = tracks.map((track) =>
      track.id === trackId ? { ...track, ...appearance } : track,
    )
    setTracks(nextTracks)
    void persistProject(projectTitle, nextTracks)
  }

  function deleteEvent(event: TimelineEvent) {
    const nextTracks = tracks.map((track) => ({
        ...track,
        events: track.events.filter((item) => item.id !== event.id),
      }))
    setTracks(nextTracks)
    void persistProject(projectTitle, nextTracks)
    if (editingEvent?.id === event.id) setEditingEvent(undefined)
    setMessage(`${event.title} deleted from the comparison.`)
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href={import.meta.env.BASE_URL} aria-label="WevsHistory home">
          <span className="brand-mark" aria-hidden="true">W</span>
          <span>WevsHistory</span>
        </a>
        <button
          type="button"
          className="header-projects-button"
          onClick={() => setShowStartScreen(true)}
        >
          My projects
        </button>
      </header>

      <main>
        {showStartScreen ? (
          <StartScreen
            onOpenExample={(showcaseId) => openShowcase(false, showcaseId)}
            onCopyExample={(showcaseId) => openShowcase(true, showcaseId)}
            onCreateBlank={createBlankProject}
            savedProjects={savedProjects}
            onOpenProject={openSavedProject}
          />
        ) : (
          <>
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
              onBlur={() => void persistProject(projectTitle, tracks)}
              disabled={readOnlyExample}
            />
          </label>
        </section>

        <div className={`workspace-grid${isEditorCollapsed ? ' workspace-grid--editor-collapsed' : ''}`}>
          <section
            id="tracks-panel"
            className="tracks-panel"
            aria-labelledby="tracks-heading"
            hidden={isEditorCollapsed}
          >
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
              error={trackNameError}
              showcaseOptions={[
                showcaseData,
                musicArtData,
                buildingsData,
                worldWarsData,
              ].map((showcase) => ({
                id: showcase.project.id,
                title: showcase.topic,
                trackCount: showcase.project.tracks.length,
              }))}
              onAddShowcase={readOnlyExample ? undefined : addShowcaseTracks}
              onTrackNameChange={(value) => {
                setTrackName(value)
                if (value.trim()) setTrackNameError('')
              }}
              onSubmit={readOnlyExample ? (event) => event.preventDefault() : addTrack}
              onEditEvent={readOnlyExample ? undefined : setEditingEvent}
              editingEventId={editingEvent?.id}
              onDeleteEvent={readOnlyExample ? undefined : deleteEvent}
              onTrackAppearanceChange={readOnlyExample ? undefined : updateTrackAppearance}
            />
            {tracks.length > 0 && !readOnlyExample && (
              <div className="event-editor">
                <h3>{editingEvent ? 'Edit event' : 'Add an event'}</h3>
                <EventForm
                  key={editingEvent?.id ?? 'new-event'}
                  tracks={tracks}
                  initialEvent={editingEvent}
                  onCancel={editingEvent ? () => setEditingEvent(undefined) : undefined}
                  onSubmit={editingEvent ? updateEvent : addEvent}
                />
              </div>
            )}
            <ImportExportPanel
              project={{
                id: projectId,
                title: projectTitle,
                createdAt,
                updatedAt: new Date().toISOString(),
                tracks,
              }}
              existingTracks={tracks}
              onImport={(project, mode) => void importProject(project, mode)}
            />
            <p className="storage-note">
              {storageState === 'loading' && 'Loading local projects...'}
              {storageState === 'empty' && 'No saved projects yet. Changes will be saved locally.'}
              {(storageState === 'ready' || storageState === 'error') && storageMessage}
            </p>
          </section>

          <section className="timeline-panel" aria-labelledby="timeline-heading">
            <div className="panel-heading timeline-heading">
              <div>
                <p className="eyebrow">SHARED TIME SCALE</p>
                <h2 id="timeline-heading">{projectTitle || 'Untitled comparison'}</h2>
              </div>
              <div className="timeline-heading-actions">
                <span className="timeline-status">{readOnlyExample ? 'SHOWCASE · READ-ONLY' : 'DRAFT'}</span>
                <button
                  type="button"
                  className="editor-toggle"
                  aria-controls="tracks-panel"
                  aria-expanded={!isEditorCollapsed}
                  onClick={() => setIsEditorCollapsed((collapsed) => !collapsed)}
                >
                  {isEditorCollapsed ? 'Show editor' : 'Hide editor'}
                </button>
              </div>
            </div>
            <Timeline
              tracks={tracks}
              datasetVersion={showcaseDatasetVersion}
              editingEventId={editingEvent?.id}
            />
          </section>
        </div>

        <p className="visually-hidden" role="status" aria-live="polite">
          {message}
        </p>
          </>
        )}
      </main>

      <footer className="app-footer">
        <span>WevsHistory</span>
        <span>Keep the dates. See the connections.</span>
      </footer>
    </div>
  )
}

export default App
