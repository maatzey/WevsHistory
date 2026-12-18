import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'
import { serializeProjectJson } from './services/importExport'
import type { ComparisonProject } from './types/project'

describe('application shell', () => {
  it('collapses and restores the history editor panel', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))

    await user.click(screen.getByRole('button', { name: 'Hide editor' }))
    expect(screen.getByRole('button', { name: 'Show editor' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('heading', { name: 'History tracks' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show editor' }))
    expect(screen.getByRole('heading', { name: 'History tracks' })).toBeInTheDocument()
  })

  it('collapses and restores the project data import and export tools', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.type(screen.getByPlaceholderText('This is going to be the history of...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add new history perspective' }))

    await user.click(screen.getByRole('button', { name: 'Hide project tools' }))
    expect(screen.getByRole('button', { name: 'Show project tools' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Export CSV' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'PNG · 72 DPI' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Show project tools' }))
    expect(screen.getByRole('button', { name: 'Export CSV' })).toBeInTheDocument()
    expect(screen.getByLabelText('Import JSON or CSV')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'PNG · 72 DPI' })).toBeInTheDocument()
  })

  it('makes imported projects editable even after opening the read-only example', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Open example read-only copy' }))

    expect(screen.getByLabelText('Color for Writing and mechanics')).toBeDisabled()

    const importedProject: ComparisonProject = {
      id: 'imported-project',
      title: 'Imported comparison',
      createdAt: '2026-12-16T00:00:00Z',
      updatedAt: '2026-12-16T00:00:00Z',
      tracks: [{
        id: 'imported-track',
        title: 'Imported track',
        sortOrder: 0,
        events: [{
          id: 'imported-event',
          trackId: 'imported-track',
          title: 'Imported event',
          sources: [{ citation: 'Imported source', url: 'https://example.test/source' }],
          startDate: '2026',
          startDatePrecision: 'year',
        }],
      }],
    }

    const file = new File([serializeProjectJson(importedProject)], 'project.json', {
      type: 'application/json',
    })
    await user.upload(screen.getByLabelText('Import JSON or CSV'), file)
    await user.click(screen.getByRole('button', { name: 'Confirm import' }))

    expect(await screen.findByRole('textbox', { name: 'Project name' })).not.toBeDisabled()
    expect(screen.getByLabelText('Color for Imported track')).not.toBeDisabled()
  })

  it('lets the user add a history track to the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))

    await user.type(screen.getByPlaceholderText('This is going to be the history of...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add new history perspective' }))

    expect(
      within(screen.getByRole('list', { name: 'History tracks' })).getByText('Gdansk'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Gdansk added to this comparison.')
  })

  it('adds a ready-made Polish history to a custom comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))

    await user.selectOptions(
      screen.getByLabelText('Dodaj do porównania z gotowych'),
      'showcase-poland-modern',
    )
    await user.click(screen.getByRole('button', { name: 'Dodaj gotową historię' }))

    expect(
      within(screen.getByRole('list', { name: 'History tracks' })).getByText('Polska 1918–dziś'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Dodano gotową historię: Nowoczesna historia Polski.')
  })

  it('lets the user change track color and font styling in the left panel', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.type(screen.getByPlaceholderText('This is going to be the history of...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add new history perspective' }))

    const colorInput = screen.getByLabelText('Color for Gdansk')
    fireEvent.change(colorInput, { target: { value: '#123456' } })

    expect(colorInput).toHaveValue('#123456')
    expect(document.querySelector('.svg-lane-line')).toHaveAttribute('stroke', '#123456')

    const fontSelect = screen.getByLabelText('Font for Gdansk')
    expect(fontSelect).toHaveValue('Arial, Helvetica, sans-serif')
    expect(fontSelect.querySelectorAll('option')).toHaveLength(5)
    fireEvent.change(fontSelect, { target: { value: 'Georgia, serif' } })
    await user.click(screen.getByLabelText('Bold for Gdansk'))
    await user.click(screen.getByLabelText('Italic for Gdansk'))

    expect(document.querySelector('.svg-lane-label')).toHaveAttribute('font-family', 'Georgia, serif')
    expect(document.querySelector('.svg-lane-label')).toHaveAttribute('font-weight', '400')
    expect(document.querySelector('.svg-lane-label')).toHaveAttribute('font-style', 'italic')
  })

  it('keeps an empty track name out of the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))

    await user.click(screen.getByRole('button', { name: 'Add new history perspective' }))

    expect(screen.getByRole('status')).toHaveTextContent('Enter a name for this history.')
    expect(screen.getByLabelText('0 tracks')).toHaveTextContent('00')
  })

  it('adds a point event to the selected track', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))

    await user.type(screen.getByPlaceholderText('This is going to be the history of...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add new history perspective' }))
    await user.type(screen.getByLabelText('Event title'), 'Founding')
    await user.type(screen.getByLabelText('Start date'), '1260')
    await user.click(screen.getByRole('button', { name: 'Add event' }))

    expect(screen.getByRole('status')).toHaveTextContent('Founding added to the comparison.')
  })

  it('edits and deletes an existing event', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))

    await user.type(screen.getByPlaceholderText('This is going to be the history of...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add new history perspective' }))
    await user.type(screen.getByLabelText('Event title'), 'Founding')
    await user.type(screen.getByLabelText('Start date'), '1260')
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await user.click(screen.getByRole('button', { name: 'Edit' }))

    expect(screen.getByRole('heading', { name: 'Edit event' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Update' })).toBeInTheDocument()
    expect(document.querySelector('.track-event-actions--editing')).toBeInTheDocument()

    const eventTitle = screen.getByLabelText('Event title')
    await user.clear(eventTitle)
    await user.type(eventTitle, 'Charter granted')
    await user.click(screen.getByRole('button', { name: 'Update' }))

    expect(screen.getByRole('status')).toHaveTextContent('Charter granted updated in the comparison.')

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('status')).toHaveTextContent('deleted from the comparison.')
  })
})
