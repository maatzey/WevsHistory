import { useState, type ChangeEvent } from 'react'
import type { ComparisonProject } from '../types/project'
import type { ImportIssue } from '../services/importExport'
import {
  createCsvBlob,
  createMediaJsonBlob,
  downloadProjectFile,
  parseProjectCsv,
  parseProjectJson,
} from '../services/importExport'
import { ExportPanel } from './ExportPanel'
import { useI18n } from '../i18n'
import type { MediaAsset } from '../types/media'
import { getMediaByIds } from '../services/storage'
import {
  createProjectArchive,
  downloadProjectArchive,
  parseProjectArchive,
} from '../services/projectArchive'

interface ImportExportPanelProps {
  project: ComparisonProject
  existingTracks: ComparisonProject['tracks']
  onImport: (
    project: ComparisonProject,
    mode: 'new' | 'append',
    mediaAssets?: MediaAsset[],
  ) => void
}

export function ImportExportPanel({
  project,
  existingTracks,
  onImport,
}: ImportExportPanelProps) {
  const { t } = useI18n()
  const [preview, setPreview] = useState<ComparisonProject | null>(null)
  const [issues, setIssues] = useState<ImportIssue[]>([])
  const [mode, setMode] = useState<'new' | 'append'>('new')
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [previewMedia, setPreviewMedia] = useState<MediaAsset[]>([])

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    setPreviewMedia([])
    if (file.name.toLowerCase().endsWith('.wvh')) {
      const result = await parseProjectArchive(file)
      setIssues(result.issues.map((issue) => ({
        field: issue.field,
        message: issue.message,
      })))
      setPreview(result.project ?? null)
      setPreviewMedia(result.media)
      return
    }
    const text = await file.text()
    const result = file.name.toLowerCase().endsWith('.csv')
      ? parseProjectCsv(text)
      : parseProjectJson(text)
    setIssues(result.issues)
    setPreview(result.project ?? null)
  }

  const conflictCount = preview
    ? preview.tracks.filter((track) =>
        existingTracks.some((existing) =>
          existing.id === track.id || existing.title.trim().toLowerCase() === track.title.trim().toLowerCase(),
        ),
      ).length
    : 0

  async function exportMediaJson() {
    const mediaIds = project.tracks.flatMap((track) =>
      track.events.flatMap((event) => event.mediaIds ?? []),
    )
    const mediaAssets = await getMediaByIds([...new Set(mediaIds)])
    downloadProjectFile(createMediaJsonBlob(project, mediaAssets), `${project.title || 'project'}.json`)
  }

  async function exportFullArchive() {
    const mediaIds = project.tracks.flatMap((track) =>
      track.events.flatMap((event) => event.mediaIds ?? []),
    )
    const mediaAssets = await getMediaByIds([...new Set(mediaIds)])
    const archive = await createProjectArchive(project, mediaAssets)
    downloadProjectArchive(archive, project.title || 'project')
  }

  return (
    <section className="import-export-panel" aria-labelledby="data-tools-heading">
      <div className="import-export-heading">
        <h3 id="data-tools-heading">{t('projectTools')}</h3>
        <button
          type="button"
          className="data-tools-toggle"
          aria-controls="project-tools-content"
          aria-expanded={!isCollapsed}
          aria-label={isCollapsed ? t('showProjectTools') : t('hideProjectTools')}
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
        >
          {isCollapsed ? t('showProjectTools') : t('hideProjectTools')}
        </button>
      </div>

      <div id="project-tools-content" className="import-export-content" hidden={isCollapsed}>
        <h4 className="project-files-heading">{t('projectFiles')}</h4>
        <div className="file-actions">
          <button
            type="button"
            onClick={() => void exportMediaJson()}
          >
            {t('exportJson')}
          </button>
          <button
            type="button"
            onClick={() => downloadProjectFile(createCsvBlob(project), `${project.title || 'project'}.csv`)}
          >
            {t('exportCsv')}
          </button>
          <button type="button" onClick={() => void exportFullArchive()}>
            {t('exportArchive')}
          </button>
          <label className="import-file-label" htmlFor="project-file">{t('importJsonCsv')}</label>
          <input
            id="project-file"
            type="file"
            className="visually-hidden-file"
            accept=".json,.csv,.wvh,application/json,text/csv,application/vnd.wevshistory.archive"
            onChange={(event) => void chooseFile(event)}
          />
          <p className="import-format-hint">{t('importFormatHint')}</p>
        </div>

        {issues.length > 0 && (
          <div className="import-report" role="alert">
            {issues.map((issue) => (
              <p key={`${issue.field}-${issue.message}`}><strong>{issue.field}:</strong> {issue.message}</p>
            ))}
          </div>
        )}

        {preview && issues.length === 0 && (
          <div className="import-preview" aria-live="polite">
            <strong>{preview.title}</strong>
            <span>
              {preview.tracks.length} {t('tracks')} · {' '}
              {preview.tracks.reduce((total, track) => total + track.events.length, 0)} {t('events')}
            </span>
            {mode === 'append' && conflictCount > 0 && (
              <p>
                {t('importConflict', {
                  count: conflictCount,
                  plural: conflictCount === 1 ? '' : 's',
                })}
              </p>
            )}
            <fieldset>
              <legend>{t('importMode')}</legend>
              <label>
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'new'}
                  onChange={() => setMode('new')}
                />
                {t('importAsNew')}
              </label>
              <label>
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'append'}
                  onChange={() => setMode('append')}
                />
                {t('addTracksToCurrent')}
              </label>
            </fieldset>
            {previewMedia.length > 0 && (
              <span>{previewMedia.length} {t('mediaAssets')}</span>
            )}
            <button type="button" onClick={() => onImport(preview, mode, previewMedia)}>
              {t('confirmImport')}
            </button>
          </div>
        )}

        {project.tracks.length > 0 && <ExportPanel project={project} />}
      </div>
    </section>
  )
}
