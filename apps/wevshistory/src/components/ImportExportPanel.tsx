import { useState, type ChangeEvent } from 'react'
import type { ComparisonProject } from '../types/project'
import type { ImportIssue } from '../services/importExport'
import {
  createCsvBlob,
  createJsonBlob,
  downloadProjectFile,
  parseProjectCsv,
  parseProjectJson,
} from '../services/importExport'
import { ExportPanel } from './ExportPanel'

interface ImportExportPanelProps {
  project: ComparisonProject
  existingTracks: ComparisonProject['tracks']
  onImport: (project: ComparisonProject, mode: 'new' | 'append') => void
}

export function ImportExportPanel({
  project,
  existingTracks,
  onImport,
}: ImportExportPanelProps) {
  const [preview, setPreview] = useState<ComparisonProject | null>(null)
  const [issues, setIssues] = useState<ImportIssue[]>([])
  const [mode, setMode] = useState<'new' | 'append'>('new')
  const [isCollapsed, setIsCollapsed] = useState(false)

  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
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

  return (
    <section className="import-export-panel" aria-labelledby="data-tools-heading">
      <div className="import-export-heading">
        <h3 id="data-tools-heading">Project tools</h3>
        <button
          type="button"
          className="data-tools-toggle"
          aria-controls="project-tools-content"
          aria-expanded={!isCollapsed}
          aria-label={`${isCollapsed ? 'Show' : 'Hide'} project tools`}
          onClick={() => setIsCollapsed((collapsed) => !collapsed)}
        >
          {isCollapsed ? 'Show tools' : 'Hide tools'}
        </button>
      </div>

      <div id="project-tools-content" className="import-export-content" hidden={isCollapsed}>
        <h4 className="project-files-heading">Project files</h4>
        <div className="file-actions">
          <button
            type="button"
            onClick={() => downloadProjectFile(createJsonBlob(project), `${project.title || 'project'}.json`)}
          >
            Export JSON
          </button>
          <button
            type="button"
            onClick={() => downloadProjectFile(createCsvBlob(project), `${project.title || 'project'}.csv`)}
          >
            Export CSV
          </button>
          <label className="import-file-label" htmlFor="project-file">Import JSON or CSV</label>
          <input
            id="project-file"
            type="file"
            className="visually-hidden-file"
            accept=".json,.csv,application/json,text/csv"
            onChange={(event) => void chooseFile(event)}
          />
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
            <span>{preview.tracks.length} tracks · {preview.tracks.reduce((total, track) => total + track.events.length, 0)} events</span>
            {mode === 'append' && conflictCount > 0 && (
              <p>
                {conflictCount} imported track{conflictCount === 1 ? ' matches' : 's match'} existing track titles or IDs.
                Adding keeps current tracks unchanged. ID conflicts get new IDs; duplicate titles may remain.
              </p>
            )}
            <fieldset>
              <legend>Import mode</legend>
              <label>
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'new'}
                  onChange={() => setMode('new')}
                />
                Import as a new project
              </label>
              <label>
                <input
                  type="radio"
                  name="import-mode"
                  checked={mode === 'append'}
                  onChange={() => setMode('append')}
                />
                Add tracks to the current project
              </label>
            </fieldset>
            <button type="button" onClick={() => onImport(preview, mode)}>
              Confirm import
            </button>
          </div>
        )}

        {project.tracks.length > 0 && <ExportPanel project={project} />}
      </div>
    </section>
  )
}
