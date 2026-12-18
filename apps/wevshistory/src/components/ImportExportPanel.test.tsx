import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { ComparisonProject } from '../types/project'
import { serializeProjectJson } from '../services/importExport'
import { ImportExportPanel } from './ImportExportPanel'

const existingTrack: ComparisonProject['tracks'][number] = {
  id: 'track-1',
  title: 'Gdansk',
  sortOrder: 0,
  events: [],
}

const project: ComparisonProject = {
  id: 'project-1',
  title: 'Gdansk comparison',
  createdAt: '2026-12-13T18:00:00Z',
  updatedAt: '2026-12-13T18:00:00Z',
  tracks: [existingTrack],
}

describe('ImportExportPanel', () => {
  it('shows track conflicts only when adding to the current project', async () => {
    const user = userEvent.setup()
    render(
      <ImportExportPanel
        project={project}
        existingTracks={[existingTrack]}
        onImport={vi.fn()}
      />,
    )

    const file = new File([serializeProjectJson(project)], 'project.json', {
      type: 'application/json',
    })
    await user.upload(screen.getByLabelText('Importuj JSON lub CSV'), file)
    await screen.findByRole('group', { name: 'Tryb importu' })

    expect(screen.queryByText(/match existing track titles or IDs/)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Dodaj linie do bieżącego projektu'))
    expect(screen.getByText(/zaimportowanych linii ma zgodne nazwy/i)).toBeInTheDocument()
    expect(screen.getByText(/zduplikowane nazwy mogą pozostać/i)).toBeInTheDocument()
  })
})
