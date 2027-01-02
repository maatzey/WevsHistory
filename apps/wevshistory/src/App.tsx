import { useEffect, useState, type FormEvent } from 'react'
import { Timeline } from './components/Timeline'
import { TrackEditor } from './components/TrackEditor'
import { EventForm } from './components/EventForm'
import { ImportExportPanel } from './components/ImportExportPanel'
import { StartScreen } from './components/StartScreen'
import showcaseData from './data/showcases.generated.json'
import type { Track } from './types/track'
import type { TimelineEvent } from './types/event'
import type { ComparisonProject } from './types/project'
import type { MediaAsset } from './types/media'
import {
  addMedia,
  createProject,
  deleteMediaByIds,
  deleteProject,
  deleteUnreferencedMedia,
  readAllProjects,
  syncMediaAssets,
  updateProject,
} from './services/storage'
import { getTrackColor, getTrackFontFamily } from './utils/trackAppearance'
import { localizeProject } from './utils/showcaseLocalization'
import { useI18n } from './i18n'
import { LandingPage } from './components/LandingPage'
import { LegalPage } from './components/LegalPage'
import './App.css'
function WorkspaceApp({ initialShowcaseId }: { initialShowcaseId?: string } = {}) {
  const { t, language, setLanguage } = useI18n()
  const [projectTitle, setProjectTitle] = useState('')
  const [tracks, setTracks] = useState<Track[]>([])
  const [trackName, setTrackName] = useState('')
  const [trackNameError, setTrackNameError] = useState('')
  const [message, setMessage] = useState('')
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | undefined>()
  const [mediaVersion, setMediaVersion] = useState(0)
  const [projectId, setProjectId] = useState<string>(() => crypto.randomUUID())
  const [createdAt, setCreatedAt] = useState(() => new Date().toISOString())
  const [projectPersisted, setProjectPersisted] = useState(false)
  const [storageState, setStorageState] = useState<'loading' | 'empty' | 'ready' | 'error'>('loading')
  const [storageMessage, setStorageMessage] = useState('')
  const [showStartScreen, setShowStartScreen] = useState(!initialShowcaseId)
  const [readOnlyExample, setReadOnlyExample] = useState(false)
  const [showcaseDatasetVersion, setShowcaseDatasetVersion] = useState<string | undefined>()
  const [isEditorCollapsed, setIsEditorCollapsed] = useState(true)
  const [hiddenTrackIds, setHiddenTrackIds] = useState<Set<string>>(new Set())
  const [leadingTrackId, setLeadingTrackId] = useState<string | undefined>()
  const [savedProjects, setSavedProjects] = useState<ComparisonProject[]>([])
  useEffect(() => {
    readAllProjects()
      .then((projects) => {
        setSavedProjects(projects)
        if (!initialShowcaseId && projects.length) {
          const project = projects[0]
          setProjectId(project.id)
          setProjectTitle(project.title)
          setTracks(project.tracks)
          setCreatedAt(project.createdAt)
          setProjectPersisted(true)
          setStorageState('ready')
          setStorageMessage(t('projectRestored'))
        } else {
          setStorageState('empty')
          setStorageMessage(t('noSavedProjects'))
        }
      })
      .catch((error: unknown) => {
        setStorageState('error')
        setStorageMessage(
          error instanceof Error
            ? error.message
            : t('storageUnavailable'),
        )
      })
  }, [t])

  useEffect(() => {
    if (initialShowcaseId) openShowcase(false, initialShowcaseId)
  }, [initialShowcaseId, language])

  function resumeProject(project: ComparisonProject) {
    setProjectId(project.id)
    setProjectTitle(project.title)
    setCreatedAt(project.createdAt)
    setTracks(project.tracks)
    setProjectPersisted(true)
    setReadOnlyExample(false)
    setShowcaseDatasetVersion(undefined)
    setHiddenTrackIds(new Set())
    setLeadingTrackId(undefined)
    setShowStartScreen(false)
    setStorageState('ready')
    setStorageMessage(t('projectRestored'))
  }

  async function closeProject() {
    if (!window.confirm(t('closeProjectConfirm'))) return
    try {
      await deleteProject(projectId)
    } catch (error) {
      setStorageState('error')
      setStorageMessage(error instanceof Error ? error.message : t('projectSaveFailed'))
    }

    setProjectId(crypto.randomUUID())
    setProjectTitle('')
    setCreatedAt(new Date().toISOString())
    setTracks([])
    setEditingEvent(undefined)
    setHiddenTrackIds(new Set())
    setLeadingTrackId(undefined)
    setReadOnlyExample(false)
    setShowcaseDatasetVersion(undefined)
    setProjectPersisted(false)
    setShowStartScreen(true)
    setMessage('')
    window.location.hash = '/app'
    try {
      setSavedProjects(await readAllProjects())
    } catch {
      setSavedProjects([])
    }
  }

  async function persistProject(title: string, nextTracks: Track[]) {
    const project: ComparisonProject = {
      id: projectId,
      title: title.trim() || t('untitledComparison'),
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
      setStorageState('ready')
      setStorageMessage(t('savedLocally'))
      return true
    } catch (error) {
      setStorageState('error')
      setStorageMessage(error instanceof Error ? error.message : t('projectSaveFailed'))
      return false
    }
  }

  async function importProject(
    importedProject: ComparisonProject,
    mode: 'new' | 'append',
    mediaAssets: MediaAsset[] = [],
  ) {
    setReadOnlyExample(false)
    setShowStartScreen(false)
    setShowcaseDatasetVersion(undefined)
    const addedMediaIds: string[] = []
    try {
      for (const mediaAsset of mediaAssets) {
        await addMedia(mediaAsset)
        addedMediaIds.push(mediaAsset.id)
      }
    } catch (error) {
      await deleteMediaByIds(addedMediaIds).catch(() => undefined)
      setStorageState('error')
      setStorageMessage(error instanceof Error ? error.message : t('projectSaveFailed'))
      setMessage(t('projectSaveFailed'))
      return
    }
    if (mode === 'new') {
      setLeadingTrackId(undefined)
      setHiddenTrackIds(new Set())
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
        setStorageMessage(t('importedSaved'))
      } catch (error) {
        await deleteMediaByIds(addedMediaIds).catch(() => undefined)
        setStorageState('error')
        setStorageMessage(error instanceof Error ? error.message : t('projectSaveFailed'))
      }
      setMessage(t('importedLoaded'))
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
    const saved = await persistProject(projectTitle, nextTracks)
    if (!saved) {
      await deleteMediaByIds(addedMediaIds).catch(() => undefined)
      return
    }
    setTracks(nextTracks)
    setMessage(t('importedTracksAdded', { count: appendedTracks.length }))
  }

  function openShowcase(editable: boolean, showcaseId = 'showcase-discoveries') {
    const showcase = showcaseData
      .find((item) => item.project.id === showcaseId) ?? showcaseData[0]
    const showcaseMedia = ('media' in showcase ? showcase.media : []) as MediaAsset[]
    void syncMediaAssets(showcaseMedia).catch(() => undefined)
    setHiddenTrackIds(new Set())
    setLeadingTrackId(undefined)
    const project = localizeProject(showcase.project as ComparisonProject, language)
    setShowcaseDatasetVersion(showcase.datasetVersion)
    setProjectTitle(project.title)
    setProjectId(editable ? crypto.randomUUID() : project.id)
    setCreatedAt(project.createdAt)
    setTracks(project.tracks)
    setReadOnlyExample(!editable)
    setProjectPersisted(editable)
    if (!editable) {
      const nextPath = `/WevsHistory/app/${encodeURIComponent(showcase.project.id)}/`
      if (window.location.pathname !== nextPath) {
        window.history.replaceState({}, '', nextPath)
      }
    } else if (window.location.hash.startsWith('#/app/')) {
      window.location.hash = '/app'
    }
    setShowStartScreen(false)
    setMessage(editable
      ? t('editableCopyOpened')
      : t('reviewedReadOnly'))
  }

  function createBlankProject() {
    window.location.hash = '/app'
    setShowcaseDatasetVersion(undefined)
    setProjectId(crypto.randomUUID())
    setProjectTitle(t('untitledComparison'))
    setCreatedAt(new Date().toISOString())
    setTracks([])
    setReadOnlyExample(false)
    setProjectPersisted(false)
    setShowStartScreen(false)
    setHiddenTrackIds(new Set())
    setLeadingTrackId(undefined)
  }

  function addShowcaseTracks(showcaseId: string) {
    const showcase = showcaseData
      .find((item) => item.project.id === showcaseId)
    if (!showcase) return

    const showcaseMedia = ('media' in showcase ? showcase.media : []) as MediaAsset[]
    void syncMediaAssets(showcaseMedia).catch(() => undefined)
    const project = localizeProject(showcase.project as ComparisonProject, language)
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
    setMessage(t('readyHistoryAdded', { title: showcase.topic }))
  }

  function mergeTracks(trackIds: string[]) {
    if (trackIds.length < 2) return
    const selected = tracks.filter((track) => trackIds.includes(track.id))
    if (selected.length < 2) return
    const mergedTrackId = crypto.randomUUID()
    const mergedEvents = selected.flatMap((track) =>
      track.events.map((event) => ({ ...event, trackId: mergedTrackId })),
    )
    const mergedTrack: Track = {
      id: mergedTrackId,
      title: t('mergedTrackTitle'),
      sortOrder: 0,
      color: getTrackColor(undefined, tracks.length),
      fontFamily: getTrackFontFamily(undefined),
      bold: true,
      italic: false,
      events: mergedEvents,
    }
    const remaining = tracks.filter((track) => !trackIds.includes(track.id))
      .map((track, index) => ({ ...track, sortOrder: index + 1 }))
    const nextTracks = [mergedTrack, ...remaining]
    setTracks(nextTracks)
    setHiddenTrackIds((hidden) => {
      const next = new Set(hidden)
      trackIds.forEach((trackId) => next.delete(trackId))
      return next
    })
    void persistProject(projectTitle, nextTracks)
    if (leadingTrackId && trackIds.includes(leadingTrackId)) {
      setLeadingTrackId(mergedTrackId)
    }
    setMessage(t('tracksMerged', { count: selected.length }))
  }

  function addTrack(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const title = trackName.trim()
    if (!title) {
      setMessage(t('enterTrackName'))
      setTrackNameError(t('enterTrackName'))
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
    setMessage(t('trackAdded', { title }))
  }

  async function addEvent(event: TimelineEvent) {
    const nextTracks = tracks.map((track) =>
        track.id === event.trackId
          ? { ...track, events: [...track.events, event] }
          : track,
    )
    if (!event.mediaIds?.length) setTracks(nextTracks)
    const saved = await persistProject(projectTitle, nextTracks)
    if (!saved && event.mediaIds?.length) return false
    if (event.mediaIds?.length) setTracks(nextTracks)
    setMessage(t('eventAdded', { title: event.title }))
    return true
  }

  async function updateEvent(event: TimelineEvent) {
    const previousEvent = tracks.flatMap((track) => track.events)
      .find((item) => item.id === event.id)
    const removedMediaIds = (previousEvent?.mediaIds ?? [])
      .filter((mediaId) => !(event.mediaIds ?? []).includes(mediaId))
    const nextTracks = tracks.map((track) => ({
        ...track,
        events: track.id === event.trackId
          ? [...track.events.filter((item) => item.id !== event.id), event]
          : track.events.filter((item) => item.id !== event.id),
      }))
    if (!event.mediaIds?.length) setTracks(nextTracks)
    const saved = await persistProject(projectTitle, nextTracks)
    if (!saved) {
      if (event.mediaIds?.length) return false
      setEditingEvent(undefined)
      setMessage(t('eventUpdated', { title: event.title }))
      return true
    }
    if (event.mediaIds?.length) setTracks(nextTracks)
    setMediaVersion((version) => version + 1)
    try {
      await deleteUnreferencedMedia(removedMediaIds, nextTracks)
    } catch (error) {
      setStorageState('error')
      setStorageMessage(
        `${t('mediaCleanupFailed')}${error instanceof Error ? ` ${error.message}` : ''}`,
      )
    }
    setEditingEvent(undefined)
    setMessage(t('eventUpdated', { title: event.title }))
    return true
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

  async function deleteEvent(event: TimelineEvent) {
    const nextTracks = tracks.map((track) => ({
        ...track,
        events: track.events.filter((item) => item.id !== event.id),
      }))
    setTracks(nextTracks)
    setMessage(t('eventDeleted', { title: event.title }))
    const saved = await persistProject(projectTitle, nextTracks)
    if (!saved) return
    await deleteUnreferencedMedia(event.mediaIds ?? [], nextTracks)
    if (editingEvent?.id === event.id) setEditingEvent(undefined)
    setMessage(t('eventDeleted', { title: event.title }))
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <a className="brand" href={`${import.meta.env.BASE_URL}#/`} aria-label="We vs History home">
          <span>We vs History</span>
        </a>
        <div className="header-actions">
          <div className="language-switch" role="group" aria-label={t('languageLabel')}>
            <button
              type="button"
              className={language === 'pl' ? 'language-switch-button is-active' : 'language-switch-button'}
              aria-pressed={language === 'pl'}
              onClick={() => setLanguage('pl')}
            >
              PL
            </button>
            <button
              type="button"
              className={language === 'en' ? 'language-switch-button is-active' : 'language-switch-button'}
              aria-pressed={language === 'en'}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
          </div>
        </div>
      </header>

      <main className="wrap">
        {showStartScreen ? (
          <StartScreen
            onOpenExample={(showcaseId) => openShowcase(false, showcaseId)}
            onCopyExample={(showcaseId) => openShowcase(true, showcaseId)}
            onCreateBlank={createBlankProject}
            localProjects={savedProjects}
            onResumeProject={resumeProject}
          />
        ) : (
          <>
        <section className="workspace-intro" aria-labelledby="page-title">
          <div className="intro-copy">
            <p className="eyebrow">{t('comparativeHistory')}</p>
            <h1 id="page-title">{t('workspaceTitle')}</h1>
            <p className="intro-description">{t('workspaceDescription')}</p>
          </div>
          <label className="project-field">
            <span>{t('projectName')}</span>
            <input
              aria-label={t('projectName')}
              value={projectTitle}
              onChange={(event) => setProjectTitle(event.target.value)}
              onBlur={() => void persistProject(projectTitle, tracks)}
              disabled={readOnlyExample}
            />
          </label>
          <button type="button" className="close-project-button" onClick={() => void closeProject()}>
            {t('closeProject')}
          </button>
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
                <p className="eyebrow">{t('yourComparison')}</p>
                <h2 id="tracks-heading">{t('historyTracks')}</h2>
              </div>
              <span
                className="count-badge"
                aria-label={t('tracksCount', {
                  count: tracks.length,
                  trackWord: tracks.length === 1 ? t('trackSingular') : t('trackPlural'),
                })}
              >
                {String(tracks.length).padStart(2, '0')}
              </span>
            </div>

            <TrackEditor
              trackName={trackName}
              tracks={tracks}
              error={trackNameError}
              showcaseOptions={[
                ...showcaseData,
              ].map((showcase) => ({
                id: showcase.project.id,
                title: language === 'pl'
                  ? (showcase.topicPl || showcase.project.titlePl || showcase.topic)
                  : (showcase.topicEn || showcase.project.titleEn || showcase.topic),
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
              hiddenTrackIds={hiddenTrackIds}
              onToggleTrackVisibility={(trackId, visible) => {
                setHiddenTrackIds((hidden) => {
                  const next = new Set(hidden)
                  if (visible) next.delete(trackId)
                  else next.add(trackId)
                  return next
                })
              }}
              onMergeTracks={readOnlyExample ? undefined : mergeTracks}
              leadingTrackId={leadingTrackId}
              onSetLeadingTrack={setLeadingTrackId}
            />
            {tracks.length > 0 && !readOnlyExample && (
              <div className="event-editor">
                <h3>{editingEvent ? t('editEvent') : t('addEvent')}</h3>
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
              {storageState === 'loading' && t('storageLoading')}
              {storageState === 'empty' && t('storageEmpty')}
              {(storageState === 'ready' || storageState === 'error') && storageMessage}
            </p>
          </section>

          <section className="timeline-panel" aria-labelledby="timeline-heading">
            <div className="panel-heading timeline-heading">
              <div>
                <p className="eyebrow">{t('sharedTimeScale')}</p>
                <h2 id="timeline-heading">{projectTitle || t('untitledComparison')}</h2>
              </div>
              <div className="timeline-heading-actions">
                <span className="timeline-status">{readOnlyExample ? t('showcaseReadOnly') : t('editMode')}</span>
                <button
                  type="button"
                  className="editor-toggle"
                  aria-controls="tracks-panel"
                  aria-expanded={!isEditorCollapsed}
                  onClick={() => setIsEditorCollapsed((collapsed) => !collapsed)}
                >
                  {isEditorCollapsed ? t('showEditor') : t('hideEditor')}
                </button>
              </div>
            </div>
            <Timeline
              tracks={tracks}
              mediaVersion={mediaVersion}
              datasetVersion={showcaseDatasetVersion}
              editingEventId={editingEvent?.id}
              hiddenTrackIds={hiddenTrackIds}
              leadingTrackId={leadingTrackId}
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
        <span>We vs History</span>
        <span>{t('footerTagline')}</span>
      </footer>
    </div>
  )
}

type PublicRoute = '/' | '/app' | '/privacy' | '/terms' | '/license' | `/app/${string}`

function readPublicRoute(): PublicRoute {
  const hash = window.location.hash.replace(/^#/, '')
  if (!hash) {
    const path = window.location.pathname
    const directPrefix = '/WevsHistory/app/'
    if (path.startsWith(directPrefix)) {
      const showcaseId = path.slice(directPrefix.length).replace(/\/$/, '')
      return showcaseId ? `/app/${encodeURIComponent(decodeURIComponent(showcaseId))}` : '/app'
    }
    if (path.startsWith('/app/')) {
      const showcaseId = path.slice('/app/'.length).replace(/\/$/, '')
      return showcaseId ? `/app/${encodeURIComponent(decodeURIComponent(showcaseId))}` : '/app'
    }
  }
  if (hash.startsWith('/app/')) return hash as `/app/${string}`
  if (hash === '/app') return '/app'
  if (hash === '/privacy') return '/privacy'
  if (hash === '/terms') return '/terms'
  if (hash === '/license') return '/license'
  return '/'
}

function App() {
  const { language } = useI18n()
  const [route, setRoute] = useState<PublicRoute>(() => readPublicRoute())

  useEffect(() => {
    const handleHashChange = () => setRoute(readPublicRoute())
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
    const descriptions: Record<string, string> = {
      '/': language === 'pl'
        ? 'Odkrywaj tematyczne linie czasu i dodawaj własne perspektywy w prostym pliku tekstowym.'
        : 'Explore thematic timelines and add your own perspectives in a plain text file.',
      '/app': language === 'pl'
        ? 'Twórz i porównuj własne linie historii.'
        : 'Create and compare your own history timelines.',
      '/privacy': language === 'pl'
        ? 'Dowiedz się, jak We vs History traktuje dane i prywatność.'
        : 'Learn how We vs History handles data and privacy.',
      '/terms': language === 'pl'
        ? 'Regulamin korzystania z We vs History.'
        : 'Terms of Service for We vs History.',
      '/license': language === 'pl'
        ? 'Informacje o licencji i prawach autorskich We vs History.'
        : 'License and copyright information for We vs History.',
    }
    const titles: Record<string, string> = {
      '/': 'We vs History',
      '/app': language === 'pl' ? 'Aplikacja — We vs History' : 'Application — We vs History',
      '/privacy': language === 'pl' ? 'Polityka prywatności — We vs History' : 'Privacy Policy — We vs History',
      '/terms': language === 'pl' ? 'Regulamin — We vs History' : 'Terms of Service — We vs History',
      '/license': language === 'pl' ? 'Licencja i prawa autorskie — We vs History' : 'License and Copyright — We vs History',
    }
    document.title = titles[route]
      ?? (route.startsWith('/app/')
        ? (language === 'pl' ? 'Timetrack — We vs History' : 'Timetrack — We vs History')
        : titles['/app'])
    const description = document.querySelector('meta[name="description"]')
    if (description) {
      description.setAttribute(
        'content',
        descriptions[route]
          ?? (route.startsWith('/app/') ? descriptions['/app'] : descriptions['/']),
      )
    }

    const analytics = (window as typeof window & {
      goatcounter?: {
        count: (options: { path: string; title?: string }) => void
      }
    }).goatcounter
    analytics?.count({
      path: route,
      title: document.title,
    })
  }, [language, route])

  function startExploring() {
    window.location.hash = '/app'
    window.scrollTo({ top: 0, left: 0 })
  }

  if (route === '/') {
    return <LandingPage onStart={startExploring} />
  }
  if (route === '/privacy') {
    return <LegalPage kind="privacy" onStart={startExploring} />
  }
  if (route === '/terms') {
    return <LegalPage kind="terms" onStart={startExploring} />
  }
  if (route === '/license') {
    return <LegalPage kind="license" onStart={startExploring} />
  }
  if (route.startsWith('/app/')) {
    const showcaseId = decodeURIComponent(route.slice('/app/'.length))
    return <WorkspaceApp initialShowcaseId={showcaseId} />
  }
  return <WorkspaceApp />
}

export default App
