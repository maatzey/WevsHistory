import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { serializeProjectJson } from './services/importExport'
import type { ComparisonProject } from './types/project'
import { I18nProvider } from './i18n'

describe('application shell', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    window.history.replaceState({}, '', '/')
    window.location.hash = '/app'
    localStorage.setItem('wevshistory-language', 'pl')
  })

  it('opens a read-only showcase through a shareable app link', async () => {
    window.location.hash = '/app/showcase-poland-modern'
    render(<App />)

    expect(await screen.findByText('PRZYKŁAD · TYLKO ODCZYT')).toBeInTheDocument()
    expect(window.location.pathname).toBe('/WevsHistory/app/showcase-poland-modern/')
  })

  it('opens a showcase directly from a generated social path', async () => {
    window.history.replaceState({}, '', '/WevsHistory/app/year-2026/')
    window.location.hash = ''
    render(<App />)

    expect(await screen.findByText('PRZYKŁAD · TYLKO ODCZYT')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Kalendarium 2026' })).toBeInTheDocument()
  })

  it('switches the interface between Polish and English', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <App />
      </I18nProvider>,
    )

    await user.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByRole('heading', { name: 'Many axes, many perspectives.' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Create your own history line' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'We vs History home' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'PL' }))
    expect(screen.getByRole('heading', { name: 'Wiele osi, wiele perspektyw.' })).toBeInTheDocument()
  })

  it('closes the active project and returns to the start screen', async () => {
    const user = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Temporary')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))
    await user.click(screen.getByRole('button', { name: 'Zamknij projekt' }))

    expect(screen.getByRole('heading', { name: 'Wiele osi, wiele perspektyw.' })).toBeInTheDocument()
    expect(screen.queryByText('Temporary')).not.toBeInTheDocument()
  })

  it('collapses and restores the history editor panel', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    expect(screen.getByText('TRYB EDYCJI')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pokaż edytor' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('heading', { name: 'Linie historii' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    expect(screen.getByRole('heading', { name: 'Linie historii' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Ukryj edytor' }))
    expect(screen.queryByRole('heading', { name: 'Linie historii' })).not.toBeInTheDocument()
  })

  it('collapses and restores the project data import and export tools', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))

    await user.click(screen.getByRole('button', { name: 'Ukryj narzędzia projektu' }))
    expect(screen.getByRole('button', { name: 'Pokaż narzędzia projektu' })).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('button', { name: 'Eksportuj CSV' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'PNG · 72 DPI' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Pokaż narzędzia projektu' }))
    expect(screen.getByRole('button', { name: 'Eksportuj CSV' })).toBeInTheDocument()
    expect(screen.getByLabelText('Importuj JSON lub CSV')).toBeInTheDocument()
    expect(screen.getByText(/Import działa w formacie eksportowanego pliku JSON, CSV lub pełnej kopii .wvh/i)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'PNG · 72 DPI' })).toBeInTheDocument()
  })

  it('makes imported projects editable even after opening the read-only example', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: 'Otwórz' })[0])
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))

    expect(screen.getByLabelText('Kolor dla Fizyka i kosmos')).toBeDisabled()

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
    await user.upload(screen.getByLabelText('Importuj JSON lub CSV'), file)
    await user.click(screen.getByRole('button', { name: 'Potwierdź import' }))

    expect(await screen.findByRole('textbox', { name: 'Nazwa projektu' })).not.toBeDisabled()
    expect(screen.getByLabelText('Kolor dla Imported track')).not.toBeDisabled()
  })

  it('lets the user add a history track to the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))

    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))

    expect(
      within(screen.getByRole('list', { name: 'Linie historii' })).getByText('Gdansk'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Gdansk dodano do porównania.')
  })

  it('adds a ready-made Polish history to a custom comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))

    await user.selectOptions(
      screen.getByLabelText('Dodaj do porównania z gotowych'),
      'showcase-poland-modern',
    )
    await user.click(screen.getByRole('button', { name: 'Dodaj gotową historię' }))

    expect(
      within(screen.getByRole('list', { name: 'Linie historii' })).getByText('Polska 1918–dziś'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Dodano gotową historię: Nowoczesna historia Polski.')
  })

  it('hides and merges selected tracks from the left editor', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))
    await user.selectOptions(
      screen.getByLabelText('Dodaj do porównania z gotowych'),
      'showcase-poland-modern',
    )
    await user.click(screen.getByRole('button', { name: 'Dodaj gotową historię' }))

    const hideCheckboxes = screen.getAllByRole('checkbox', { name: 'Ukryj linię' })
    await user.click(hideCheckboxes[0])
    expect(hideCheckboxes[0]).not.toBeChecked()

    const mergeCheckboxes = screen.getAllByRole('checkbox', { name: 'Zaznacz do połączenia' })
    await user.click(mergeCheckboxes[0])
    await user.click(mergeCheckboxes[1])
    await user.click(screen.getByRole('button', { name: 'Połącz zaznaczone linie' }))

    expect(screen.getAllByText('Połączone linie').length).toBeGreaterThan(0)
    expect(screen.getByRole('status')).toHaveTextContent('Połączono 2 zaznaczonych linii.')
  })

  it('lets the user select a leading track', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Rodzina')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Narodziny')
    await user.type(screen.getByLabelText('Data początku'), '1950')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    const leadingRadio = screen.getByRole('radio', { name: 'Ustaw jako linię prowadzącą' })
    await user.click(leadingRadio)
    expect(leadingRadio).toBeChecked()
  })

  it('lets the user change track color and font styling in the left panel', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))

    const colorInput = screen.getByLabelText('Kolor dla Gdansk')
    fireEvent.change(colorInput, { target: { value: '#123456' } })

    expect(colorInput).toHaveValue('#123456')
    expect(document.querySelector('.svg-lane-line')).toHaveAttribute('stroke', '#123456')

    const fontSelect = screen.getByLabelText('Czcionka dla Gdansk')
    expect(fontSelect).toHaveValue('Arial, Helvetica, sans-serif')
    expect(fontSelect.querySelectorAll('option')).toHaveLength(5)
    fireEvent.change(fontSelect, { target: { value: 'Georgia, serif' } })
    await user.click(screen.getByLabelText('Pogrubienie dla Gdansk'))
    await user.click(screen.getByLabelText('Pochylenie dla Gdansk'))

    expect(document.querySelector('.svg-lane-label')).toHaveAttribute('font-family', 'Georgia, serif')
    expect(document.querySelector('.svg-lane-label')).toHaveAttribute('font-weight', '400')
    expect(document.querySelector('.svg-lane-label')).toHaveAttribute('font-style', 'italic')
  })

  it('keeps an empty track name out of the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))

    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))

    expect(screen.getByRole('status')).toHaveTextContent('Wpisz nazwę tej historii.')
    expect(screen.getByLabelText('0 linie')).toHaveTextContent('00')
  })

  it('adds a point event to the selected track', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))

    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Founding')
    await user.type(screen.getByLabelText('Data początku'), '1260')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    await waitFor(() => {
      expect(screen.getByText('Founding dodano do porównania.')).toBeInTheDocument()
    })
  })

  it('edits and deletes an existing event', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))

    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Founding')
    await user.type(screen.getByLabelText('Data początku'), '1260')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    await user.click(screen.getByText('1 zdarzenie'))
    await user.click(screen.getByRole('button', { name: 'Edytuj' }))

    expect(screen.getByRole('heading', { name: 'Edytuj zdarzenie' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Zaktualizuj' })).toBeInTheDocument()
    expect(document.querySelector('.track-event-actions--editing')).toBeInTheDocument()

    const eventTitle = screen.getByLabelText('Nazwa zdarzenia')
    await user.clear(eventTitle)
    await user.type(eventTitle, 'Charter granted')
    await user.click(screen.getByRole('button', { name: 'Zaktualizuj' }))

    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('Charter granted zaktualizowano w porównaniu.')
    })

    await user.click(screen.getByRole('button', { name: 'Usuń' }))
    await waitFor(() => {
      expect(screen.getByRole('status')).toHaveTextContent('usunięto z porównania.')
    })
  })

  it('keeps each track event list collapsed by default', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    await user.click(screen.getByRole('button', { name: 'Pokaż edytor' }))
    await user.type(screen.getByPlaceholderText('Historia będzie dotyczyć...'), 'Rodzina')
    await user.click(screen.getByRole('button', { name: 'Dodaj nową perspektywę historii' }))
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Narodziny')
    await user.type(screen.getByLabelText('Data początku'), '1950')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    const summary = screen.getByText('1 zdarzenie').closest('details')
    expect(summary).not.toHaveAttribute('open')
    await user.click(screen.getByText('1 zdarzenie'))
    expect(summary).toHaveAttribute('open')
  })
})
