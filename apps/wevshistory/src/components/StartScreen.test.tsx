import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StartScreen } from './StartScreen'
import type { ComparisonProject } from '../types/project'

describe('StartScreen', () => {
  it('shows the reviewed example and all start actions', async () => {
    const user = userEvent.setup()
    const onOpenExample = vi.fn()
    const onCopyExample = vi.fn()
    const onCreateBlank = vi.fn()
    render(
      <StartScreen
        onOpenExample={onOpenExample}
        onCopyExample={onCopyExample}
        onCreateBlank={onCreateBlank}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Porównuj historie na jednej wspólnej osi czasu.' })).toBeInTheDocument()
    expect(screen.getByText('Wybierz Timetrack')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Odkrycia' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Muzyka i sztuka' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Nowoczesna historia Polski' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Wojny światowe' })).toBeInTheDocument()
    expect(screen.getByLabelText('Statystyka dostępnych timetracków')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Otwórz' })[0])
    await user.click(screen.getAllByRole('button', { name: 'Edytuj kopię' })[0])
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    expect(onOpenExample).toHaveBeenCalledOnce()
    expect(onCopyExample).toHaveBeenCalledOnce()
    expect(onCreateBlank).toHaveBeenCalledOnce()
  })

  it('searches ready-made timelines by name, period and track title', async () => {
    const user = userEvent.setup()
    render(
      <StartScreen
        onOpenExample={vi.fn()}
        onCopyExample={vi.fn()}
        onCreateBlank={vi.fn()}
      />,
    )

    const search = screen.getByRole('searchbox', { name: 'Szukaj osi czasu' })
    await user.type(search, 'Polski')
    expect(screen.getByRole('heading', { name: 'Nowoczesna historia Polski' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: 'Odkrycia' })).not.toBeInTheDocument()

    await user.clear(search)
    await user.type(search, '1945')
    expect(screen.getByRole('heading', { name: 'Wojny światowe' })).toBeInTheDocument()
  })

  it('resumes a saved local project', async () => {
    const user = userEvent.setup()
    const project: ComparisonProject = {
      id: 'saved-project',
      title: 'Saved history',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z',
      tracks: [{
        id: 'track',
        title: 'Track',
        sortOrder: 0,
        events: [],
      }],
    }
    const onResumeProject = vi.fn()
    render(
      <StartScreen
        onOpenExample={vi.fn()}
        onCopyExample={vi.fn()}
        onCreateBlank={vi.fn()}
        localProjects={[project]}
        onResumeProject={onResumeProject}
      />,
    )

    expect(screen.getByText('Lokalne projekty')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Kontynuuj porównanie' }))
    expect(onResumeProject).toHaveBeenCalledWith(project)
  })
})
