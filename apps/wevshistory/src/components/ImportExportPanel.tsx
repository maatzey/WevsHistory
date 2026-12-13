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
      <h3 id="data-tools-heading">Project files</h3>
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
          {conflictCount > 0 && (
            <p>{conflictCount} track title or ID conflict(s). Add mode will keep existing tracks unchanged.</p>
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
    </section>
  )
}
