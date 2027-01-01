import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import type { Track } from '../types/track'
import { Timeline } from './Timeline'

const { getMediaByIdsMock } = vi.hoisted(() => ({
  getMediaByIdsMock: vi.fn(),
}))

vi.mock('../services/storage', () => ({
  getMediaByIds: getMediaByIdsMock,
}))

describe('Timeline', () => {
  beforeEach(() => {
    getMediaByIdsMock.mockReset()
    getMediaByIdsMock.mockResolvedValue([])
    localStorage.removeItem('wevshistory-coincidence-open')
    localStorage.removeItem('wevshistory-photo-mode')
    localStorage.removeItem('wevshistory-timeline-zoom')
    localStorage.removeItem('wevshistory-timeline-pan')
  })

  it('opens the coincidence panel for a selected event and groups results by track', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [
      {
        id: 'track-a',
        title: 'Track A',
        sortOrder: 0,
        events: [{
          id: 'anchor',
          trackId: 'track-a',
          title: 'Selected event',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        }],
      },
      {
        id: 'track-b',
        title: 'Track B',
        sortOrder: 1,
        events: [{
          id: 'match',
          trackId: 'track-b',
          title: 'Matching event',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
          mediaIds: ['photo-a', 'photo-b'],
        }],
      },
    ]
    getMediaByIdsMock.mockResolvedValue([
      {
        id: 'photo-a',
        type: 'remote',
        url: 'https://example.test/photo-a.jpg',
        mimeType: 'image/jpeg',
        sortOrder: 0,
        isPrimary: true,
      },
      {
        id: 'photo-b',
        type: 'remote',
        url: 'https://example.test/photo-b.jpg',
        mimeType: 'image/jpeg',
        sortOrder: 1,
        isPrimary: false,
      },
    ])
    const { container } = render(<Timeline tracks={tracks} />)

    await user.click(screen.getByRole('button', { name: /Selected event, approximate point event/ }))

    expect(screen.getByRole('heading', { name: 'Zdarzenia w tym czasie' })).toBeInTheDocument()
    expect(container.querySelector('.coincidence-table')).toBeInTheDocument()
    expect(within(container.querySelector('.coincidence-table')!).getByRole('button', { name: 'Matching event' })).toBeInTheDocument()
    expect(container.querySelectorAll('.coincidence-table thead th')).toHaveLength(4)
    const dateCell = container.querySelector('.coincidence-table tbody tr td:nth-child(2)')
    expect(dateCell).not.toBeEmptyDOMElement()
    expect(dateCell?.querySelector('small')).toBeInTheDocument()
    expect(container.querySelector('.coincidence-thumbnail')).not.toBeInTheDocument()
    expect(container.querySelector('.coincidence-table-row.match-exact')).toBeInTheDocument()
    expect(container.querySelector('.svg-coincidence-window')).toBeInTheDocument()
    const coincidencePanel = container.querySelector('#coincidence-window')!
    const detailsPanel = container.querySelector('.timeline-details')!
    expect(
      (coincidencePanel.compareDocumentPosition(detailsPanel)
        & Node.DOCUMENT_POSITION_FOLLOWING) !== 0,
    ).toBe(true)
  })

  it('keeps the coincidence window closed when another timeline event is selected', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-a',
      title: 'Track A',
      sortOrder: 0,
      events: ['1900', '1910'].map((startDate, index) => ({
        id: `event-${index}`,
        trackId: 'track-a',
        title: `Event ${index}`,
        sources: [],
        startDate,
        startDatePrecision: 'year' as const,
      })),
    }]
    render(<Timeline tracks={tracks} />)

    await user.click(screen.getByRole('button', { name: /Event 0, approximate point event/ }))
    const coincidencePanel = screen.getByRole('region', { name: 'Zdarzenia w tym czasie' })
    await user.click(within(coincidencePanel).getByRole('button', { name: 'Zamknij okno zbieżności' }))
    await user.click(screen.getByRole('button', { name: /Event 1, approximate point event/ }))

    expect(screen.queryByRole('heading', { name: 'Zdarzenia w tym czasie' })).not.toBeInTheDocument()
    expect(localStorage.getItem('wevshistory-coincidence-open')).toBe('false')

    await user.click(screen.getByRole('button', { name: 'Otwórz okno zbieżności' }))
    expect(screen.getByRole('heading', { name: 'Zdarzenia w tym czasie' })).toBeInTheDocument()
  })

  it('shows exact date and one-day coincidence choices', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-a',
      title: 'Track A',
      sortOrder: 0,
      events: [{
        id: 'anchor',
        trackId: 'track-a',
        title: 'Selected',
        sources: [],
        startDate: '2000-05-10',
        startDatePrecision: 'day',
      }],
    }]
    render(<I18nProvider><Timeline tracks={tracks} /></I18nProvider>)

    await user.click(screen.getByRole('button', { name: /Selected, point event/ }))

    expect(screen.getByRole('radio', { name: 'Dokładna data' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Data ±1 dzień' })).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Data ±1 dzień' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Bliskość w latach' })).not.toBeChecked()
  })

  it('includes generated showcase events in the all available track scope', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'local-track',
      title: 'Local track',
      sortOrder: 0,
      events: [{
        id: 'local-1543',
        trackId: 'local-track',
        title: 'Local 1543',
        sources: [],
        startDate: '1543',
        startDatePrecision: 'year',
      }],
    }]
    render(
      <I18nProvider>
        <Timeline tracks={tracks} />
      </I18nProvider>,
    )

    await user.click(screen.getByRole('button', { name: /Local 1543, approximate point event/ }))
    await user.click(screen.getByRole('radio', { name: 'Wszystkie dostępne linie' }))

    const table = document.querySelector('.coincidence-table')
    expect(table).not.toBeNull()
    expect(table!.querySelectorAll('tbody tr').length).toBeGreaterThan(0)
    expect(screen.getByRole('columnheader', { name: 'Zdarzenie' })).toBeInTheDocument()
    expect(screen.queryByRole('columnheader', { name: 'Oś czasu' })).not.toBeInTheDocument()
  })

  it('filters coincidence results and selects a result on the timeline', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [
      {
        id: 'visible-a',
        title: 'Visible track',
        sortOrder: 0,
        events: [{
          id: 'anchor',
          trackId: 'visible-a',
          title: 'Anchor',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        }],
      },
      {
        id: 'hidden-b',
        title: 'Hidden track',
        sortOrder: 1,
        events: [{
          id: 'hidden-match',
          trackId: 'hidden-b',
          title: 'Hidden match',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        }],
      },
    ]
    render(
      <Timeline
        tracks={tracks}
        hiddenTrackIds={new Set(['hidden-b'])}
      />,
    )

    await user.click(screen.getByRole('button', { name: /Anchor, approximate point event/ }))
    await user.click(screen.getByRole('radio', { name: 'Widoczne linie' }))
    expect(screen.queryByText('Hidden track')).not.toBeInTheDocument()
    expect(screen.getByText('Brak innych zdarzeń w tym zakresie. Spróbuj większego okna bliskości lub zmień zakres linii.')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'Wszystkie dostępne linie' }))
    expect(screen.getByText('Hidden match')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hidden match' })).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Anchor')
  })
  it('hides a track from the timeline when its track ID is excluded', () => {
    const tracks: Track[] = [
      {
        id: 'visible-track',
        title: 'Visible',
        sortOrder: 0,
        events: [{
          id: 'visible-event',
          trackId: 'visible-track',
          title: 'Visible event',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        }],
      },
      {
        id: 'hidden-track',
        title: 'Hidden',
        sortOrder: 1,
        events: [{
          id: 'hidden-event',
          trackId: 'hidden-track',
          title: 'Hidden event',
          sources: [],
          startDate: '1910',
          startDatePrecision: 'year',
        }],
      },
    ]
    render(<Timeline tracks={tracks} hiddenTrackIds={new Set(['hidden-track'])} />)
    expect(screen.queryByText('Hidden')).not.toBeInTheDocument()
    expect(screen.getAllByText('Visible').length).toBeGreaterThan(0)
  })

  it('creates a wider timeline view for exports', async () => {
    const tracks: Track[] = [{
      id: 'track-export',
      title: 'History',
      sortOrder: 0,
      events: ['1900', '1910', '1920', '1930'].map((year, index) => ({
        id: `export-${index}`,
        trackId: 'track-export',
        title: `Event ${index + 1}`,
        sources: [],
        startDate: year,
        startDatePrecision: 'year' as const,
      })),
    }]

    const { container } = render(<Timeline tracks={tracks} />)
    window.dispatchEvent(new CustomEvent('wevshistory-prepare-export'))

    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    expect(container.querySelector('.timeline-svg')).toHaveAttribute(
      'viewBox',
      expect.stringMatching(/^0 0 (1800|[2-9][0-9]{3}) \d+$/),
    )
  })

  it('filters timeline events and summary by category', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-categories',
      title: 'History',
      sortOrder: 0,
      events: [
        {
          id: 'category-writing',
          trackId: 'track-categories',
          title: 'Writing',
          category: 'Technology',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        },
        {
          id: 'category-painting',
          trackId: 'track-categories',
          title: 'Painting',
          category: 'Art',
          sources: [],
          startDate: '1910',
          startDatePrecision: 'year',
        },
      ],
    }]

    const { container } = render(<Timeline tracks={tracks} />)
    expect(container.querySelector('.timeline-category-filters')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Writing, approximate point event/ })).toBeInTheDocument()

    await user.click(screen.getByRole('checkbox', { name: 'Technology' }))

    expect(screen.queryByRole('button', { name: /Writing, approximate point event/ })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Painting, approximate point event/ })).toBeInTheDocument()
    expect(screen.queryByText('Writing')).not.toBeInTheDocument()
  })

  it('can color timeline points by category with a category legend', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-colors',
      title: 'History',
      sortOrder: 0,
      events: [
        {
          id: 'technology-event',
          trackId: 'track-colors',
          title: 'Technology event',
          category: 'Technology',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        },
        {
          id: 'art-event',
          trackId: 'track-colors',
          title: 'Art event',
          category: 'Art',
          sources: [],
          startDate: '1910',
          startDatePrecision: 'year',
        },
      ],
    }]
    const { container } = render(<Timeline tracks={tracks} />)

    await user.click(screen.getByRole('radio', { name: 'Koloruj według kategorii' }))

    expect(container.querySelectorAll('.svg-lane-background--paper').length).toBeGreaterThanOrEqual(2)
    expect(container.querySelectorAll('.timeline-category-picker')).toHaveLength(2)
    expect(container.querySelector('.svg-lane-line')).toHaveAttribute('stroke', '#24211e')

    const technologyPicker = screen.getByLabelText('Technology kolor kategorii')
    fireEvent.change(technologyPicker, { target: { value: '#123456' } })
    expect(technologyPicker).toHaveValue('#123456')
  })

  it('keeps yearly labels visible while the timeline is panned', () => {
    const tracks: Track[] = [{
      id: 'track-years',
      title: 'History',
      sortOrder: 0,
      events: [
        {
          id: 'year-start',
          trackId: 'track-years',
          title: 'Start',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        },
        {
          id: 'year-end',
          trackId: 'track-years',
          title: 'End',
          sources: [],
          startDate: '2000',
          startDatePrecision: 'year',
        },
      ],
    }]

    const { container } = render(<Timeline tracks={tracks} />)
    expect(container.querySelectorAll('.svg-grid-label-major').length).toBeGreaterThan(0)
  })

  it('responds repeatedly to zoom and pan controls without losing the viewport', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-controls',
      title: 'History',
      sortOrder: 0,
      events: [
        {
          id: 'controls-start',
          trackId: 'track-controls',
          title: 'Start',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        },
        {
          id: 'controls-end',
          trackId: 'track-controls',
          title: 'End',
          sources: [],
          startDate: '2000',
          startDatePrecision: 'year',
        },
      ],
    }]

    const { container } = render(<Timeline tracks={tracks} />)
    const lastPoint = () => container.querySelectorAll('.svg-point')[1]
    const initialX = lastPoint().getAttribute('cx')

    await user.click(screen.getByRole('button', { name: 'Powiększ' }))
    await user.click(screen.getByRole('button', { name: 'Powiększ' }))
    expect(lastPoint().getAttribute('cx')).not.toBe(initialX)

    const zoomedX = lastPoint().getAttribute('cx')
    await user.click(screen.getByRole('button', { name: 'Przewiń do wcześniejszych dat' }))
    await user.click(screen.getByRole('button', { name: 'Przewiń do wcześniejszych dat' }))
    expect(lastPoint().getAttribute('cx')).not.toBe(zoomedX)

    await user.click(screen.getByRole('button', { name: 'Resetuj widok' }))
    expect(lastPoint().getAttribute('cx')).not.toBe('')
    expect(Number(lastPoint().getAttribute('cx'))).toBeGreaterThanOrEqual(140)
  })

  it('renders aligned SVG lanes and selectable event details', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [
      {
        id: 'track-1',
        title: 'Gdansk',
        sortOrder: 0,
        events: [{
          id: 'event-1',
          trackId: 'track-1',
          title: 'Charter',
          description: 'A civic charter',
          sources: [{ citation: 'City archive', url: 'https://example.test/archive' }],
          startDate: '1260',
          startDatePrecision: 'year',
        }],
      },
      {
        id: 'track-2',
        title: 'Toruń',
        sortOrder: 1,
        events: [],
      },
    ]

    render(<Timeline tracks={tracks} />)
    expect(screen.getByRole('img', { name: 'Porównanie wielu linii na wspólnej osi czasu' })).toBeInTheDocument()
    expect(screen.getByRole('note', { name: 'Porównanie wielu linii na wspólnej osi czasu' })).toHaveTextContent('Dokładna data')
    expect(screen.getByRole('note', { name: 'Porównanie wielu linii na wspólnej osi czasu' })).toHaveTextContent('Przybliżenie')
    expect(screen.getByRole('note', { name: 'Porównanie wielu linii na wspólnej osi czasu' })).toHaveTextContent('Zakres dat')
    expect(screen.getByRole('note', { name: 'Porównanie wielu linii na wspólnej osi czasu' })).toHaveTextContent('Kierunek czasu')
    expect(screen.getByRole('button', { name: 'Przewiń do wcześniejszych dat' })).toHaveTextContent('<')
    expect(screen.getByRole('button', { name: 'Przewiń do późniejszych dat' })).toHaveTextContent('>')

    await user.click(screen.getByRole('button', { name: /Charter, approximate point event/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Charter')
    expect(screen.getByRole('status')).toHaveTextContent('A civic charter')
    expect(screen.getByRole('link', { name: 'City archive — otwórz źródło' })).toHaveAttribute(
      'href',
      'https://example.test/archive',
    )
  })

  it('aligns the selection guide with a period start through zoom and pan and clears it', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [
      {
        id: 'one',
        title: 'First track',
        color: '#b54732',
        sortOrder: 0,
        events: [{
          id: 'period',
          trackId: 'one',
          title: 'A period',
          sources: [],
          startDate: '1900-01-01',
          startDatePrecision: 'day',
          endDate: '1950-01-01',
          endDatePrecision: 'day',
        }],
      },
      {
        id: 'two',
        title: 'Second track',
        color: '#286a8a',
        sortOrder: 1,
        events: [{
          id: 'point',
          trackId: 'two',
          title: 'A point',
          sources: [],
          startDate: '2000-01-01',
          startDatePrecision: 'day',
        }],
      },
    ]
    const { container, rerender } = render(<Timeline tracks={tracks} />)
    const period = screen.getByRole('button', { name: /A period, period/ })
    expect(container.querySelectorAll('.svg-lane-background')).toHaveLength(2)
    expect(container.querySelectorAll('.timeline-summary-track-color')[1]).toHaveStyle({ backgroundColor: '#286a8a' })

    await user.click(period)
    const guide = () => container.querySelector('.svg-selection-guide')
    const periodStart = () => period.querySelector('.svg-period')?.getAttribute('x')
    expect(guide()).toHaveAttribute('x1', periodStart())
    expect(screen.getByRole('status')).toHaveTextContent('Linia: First track')
    expect(screen.getByRole('status').compareDocumentPosition(container.querySelector('.timeline-summary')!))
      .toBe(Node.DOCUMENT_POSITION_FOLLOWING)

    await user.click(screen.getByRole('button', { name: 'Powiększ' }))
    await user.click(screen.getByRole('button', { name: 'Przewiń do późniejszych dat' }))
    expect(guide()).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Przewiń do wcześniejszych dat' }))
    expect(guide()).toHaveAttribute('x1', periodStart())

    rerender(<Timeline tracks={tracks} hiddenTrackIds={new Set(['one'])} />)
    expect(guide()).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Wyczyść wybór' }))
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('shows selection guidance and controls in English', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'english-track',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'english-event',
        trackId: 'english-track',
        title: 'Event',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
      }],
    }]
    localStorage.setItem('wevshistory-language', 'en')
    try {
      render(<I18nProvider><Timeline tracks={tracks} /></I18nProvider>)
      await user.click(screen.getByRole('button', { name: /Event, approximate point event/ }))
      const coincidencePanel = screen.getByRole('region', { name: 'Events at this time' })
      expect(coincidencePanel).toHaveTextContent('The red line marks the event start')
      expect(screen.getByRole('status')).not.toHaveTextContent('The red line marks the event start')
      expect(screen.getByRole('button', { name: 'Clear selection' })).toBeInTheDocument()
    } finally {
      localStorage.removeItem('wevshistory-language')
    }
  })

  it('marks events within 48 timeline pixels of the selected event in both directions', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'nearby-track',
      title: 'Nearby track',
      sortOrder: 0,
      events: [
        {
          id: 'selected',
          trackId: 'nearby-track',
          title: 'Selected',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        },
        {
          id: 'before',
          trackId: 'nearby-track',
          title: 'Before',
          sources: [],
          startDate: '1898',
          startDatePrecision: 'year',
        },
        {
          id: 'after',
          trackId: 'nearby-track',
          title: 'After',
          sources: [],
          startDate: '1902',
          startDatePrecision: 'year',
        },
        {
          id: 'far-away',
          trackId: 'nearby-track',
          title: 'Far away',
          sources: [],
          startDate: '1950',
          startDatePrecision: 'year',
        },
      ],
    }]
    const { container } = render(<Timeline tracks={tracks} />)
    await user.click(screen.getByRole('button', { name: /Selected, approximate point event/ }))

    expect(container.querySelector('[aria-label^="Before,"]')).toHaveAttribute('data-nearby', 'true')
    expect(container.querySelector('[aria-label^="After,"]')).toHaveAttribute('data-nearby', 'true')
    expect(container.querySelector('[aria-label^="Far away,"]')).toHaveAttribute('data-nearby', 'false')
  })

  it('truncates very long event titles so labels cannot extend across the plot', () => {
    const longTitle = 'This is an unusually long historical event title that should never overlap another label'
    const tracks: Track[] = [{
      id: 'track-long-label',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event-long-label',
        trackId: 'track-long-label',
        title: longTitle,
        sources: [],
        startDate: '1939',
        startDatePrecision: 'year',
      }],
    }]
    const { container } = render(<Timeline tracks={tracks} />)
    const label = container.querySelector('.svg-event-label')
    expect(label?.textContent).toContain('…')
  })

  it('places nearby event labels on separate rows', () => {
    const tracksWithCloseEvents: Track[] = [{
      id: 'track-close-events',
      title: 'Gdansk',
      sortOrder: 0,
      events: ['First', 'Second', 'Third'].map((title, index) => ({
        id: `event-${index}`,
        trackId: 'track-close-events',
        title,
        sources: [],
        startDate: '1260',
        startDatePrecision: 'year' as const,
      })),
    }]
    const { container } = render(<Timeline tracks={tracksWithCloseEvents} />)
    const labels = Array.from(container.querySelectorAll('.svg-event-label'))
    expect(labels).toHaveLength(3)
    expect(new Set(labels.map((label) => label.getAttribute('y'))).size).toBe(3)

    const leaders = Array.from(container.querySelectorAll('.svg-event-leader'))
    leaders.forEach((leader, index) => {
      const label = labels[index]
      const labelX = Number(label.getAttribute('x'))
      const title = label.textContent ?? ''
      const estimatedWidth = title.length * 6.0 + 8
      const point = leader.getAttribute('points')?.split(' ').at(-1)?.split(',')[0]
      const leaderX2 = Number(point)
      expect(
        leaderX2 === labelX || Math.abs(leaderX2 - (labelX + estimatedWidth)) < 8,
      ).toBe(true)
    })
  })

  it('supports dense month and day zoom levels without losing labels', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-dense',
      title: 'Dense history',
      sortOrder: 0,
      events: [
        {
          id: 'dense-start',
          trackId: 'track-dense',
          title: 'Start',
          sources: [],
          startDate: '1939-09-01',
          startDatePrecision: 'day',
        },
        {
          id: 'dense-end',
          trackId: 'track-dense',
          title: 'End',
          sources: [],
          startDate: '1945-05-08',
          startDatePrecision: 'day',
        },
      ],
    }]
    const { container } = render(<Timeline tracks={tracks} />)

    for (let index = 0; index < 20; index += 1) {
      await user.click(screen.getByRole('button', { name: 'Powiększ' }))
    }

    expect(container.querySelectorAll('.svg-grid-label-major, .svg-grid-label-minor').length).toBeGreaterThan(2)
  })

  it('uses a leading track range and omits events outside the viewport', () => {
    const tracks: Track[] = [
      {
        id: 'leading',
        title: 'Leading history',
        sortOrder: 0,
        events: [
          {
            id: 'leader-start',
            trackId: 'leading',
            title: 'Leader start',
            sources: [],
            startDate: '2000',
            startDatePrecision: 'year',
          },
          {
            id: 'leader-end',
            trackId: 'leading',
            title: 'Leader end',
            sources: [],
            startDate: '2001',
            startDatePrecision: 'year',
          },
        ],
      },
      {
        id: 'outside',
        title: 'Outside history',
        sortOrder: 1,
        events: [{
          id: 'outside-event',
          trackId: 'outside',
          title: 'Far outside',
          sources: [],
          startDate: '2100',
          startDatePrecision: 'year',
        }],
      },
    ]
    const { container } = render(<Timeline tracks={tracks} leadingTrackId="leading" />)
    expect(screen.getAllByText('Leader start').length).toBeGreaterThan(0)
    expect(
      Array.from(container.querySelectorAll('.svg-event-label')).some(
        (label) => label.textContent?.includes('Far outside'),
      ),
    ).toBe(false)
  })

  it('uses each track color and cycles font treatments by track order', () => {
    const colors = ['#b54732', '#286a8a', '#657a35']
    const fonts = [
      'Arial, Helvetica, sans-serif',
      'Verdana, Geneva, sans-serif',
      'Georgia, serif',
    ]
    const tracks: Track[] = colors.map((color, index) => ({
      id: `track-${index}`,
      title: `Track ${index + 1}`,
      sortOrder: index,
      color,
      fontFamily: fonts[index],
      events: [{
        id: `event-${index}`,
        trackId: `track-${index}`,
        title: `Event ${index + 1}`,
        sources: [],
        startDate: '1260',
        startDatePrecision: 'year',
      }],
    }))
    const { container } = render(<Timeline tracks={tracks} />)

    const laneLabels = Array.from(container.querySelectorAll('.svg-lane-label'))
    const eventLabels = Array.from(container.querySelectorAll('.svg-event-label'))
    const points = Array.from(container.querySelectorAll('.svg-point-exact, .svg-point-approximate'))
    expect(laneLabels.map((label) => label.getAttribute('font-weight'))).toEqual(['700', '400', '400'])
    expect(laneLabels.map((label) => label.getAttribute('font-style'))).toEqual(['normal', 'normal', 'italic'])
    expect(laneLabels.map((label) => label.getAttribute('font-family'))).toEqual(fonts)
    expect(eventLabels.map((label) => label.getAttribute('font-style'))).toEqual(['normal', 'normal', 'italic'])
    expect(points.filter((point) => point.classList.contains('svg-point-approximate'))).toHaveLength(3)
    expect(
      Array.from(container.querySelectorAll('.svg-point-approximate')).every(
        (point) => point.getAttribute('stroke') === 'none',
      ),
    ).toBe(true)
  })

  it('reveals and pulses an event selected from the chronological summary', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-list',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event-list',
        trackId: 'track-list',
        title: 'Selected from list',
        description: 'Details for the selected event',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
      }],
    }]
    const { container } = render(<Timeline tracks={tracks} />)

    await user.click(within(container.querySelector('.timeline-summary')!).getByRole(
      'button',
      { name: /Selected from list/ },
    ))

    const details = container.querySelector('.timeline-details')
    expect(details).toBeInTheDocument()
    expect(details).toHaveTextContent('Details for the selected event')
    expect(details).toHaveAttribute('tabindex', '-1')
    expect(container.querySelector('.svg-selection-guide')).toBeInTheDocument()
  })

  it('adds a media checkbox column to chronological summary', () => {
    const tracks: Track[] = [{
      id: 'track-media',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event-with-media',
        trackId: 'track-media',
        title: 'With media',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
        mediaIds: ['photo-a'],
      }],
    }]
    render(<Timeline tracks={tracks} />)

    expect(screen.getByText('Media')).toBeInTheDocument()
    expect(screen.getByRole('checkbox', { name: '1 zdjęć przypisanych do zdarzenia' })).toBeChecked()
  })

  it('shows no photograph indicator for events without photographs', () => {
    const tracks: Track[] = [{
      id: 'track-no-photo',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event-no-photo',
        trackId: 'track-no-photo',
        title: 'No photo',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
      }],
    }]
    const { container } = render(<Timeline tracks={tracks} />)
    expect(container.querySelector('.svg-photo-icon')).not.toBeInTheDocument()
    expect(container.querySelector('.svg-photo-thumbnail')).not.toBeInTheDocument()
  })

  it('shows thumbnails at the default zoom when thumbnail mode is selected', async () => {
    const user = userEvent.setup()
    getMediaByIdsMock.mockResolvedValue([
      {
        id: 'photo-one',
        type: 'remote',
        url: 'https://example.test/photo.jpg',
        mimeType: 'image/jpeg',
        sortOrder: 0,
        isPrimary: true,
      },
      {
        id: 'photo-two',
        type: 'remote',
        url: 'https://example.test/photo-two.jpg',
        mimeType: 'image/jpeg',
        sortOrder: 1,
        isPrimary: false,
      },
    ])
    const tracks: Track[] = [{
      id: 'track-photo',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event-photo',
        trackId: 'track-photo',
        title: 'With photos',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
        mediaIds: ['photo-one', 'photo-two'],
      }],
    }]
    const { container } = render(<Timeline tracks={tracks} />)

    await screen.findByLabelText('Miniatury zdjęć zdarzenia: 2')
    expect(container.querySelector('.svg-photo-thumbnail image')).toHaveAttribute(
      'href',
      'https://example.test/photo.jpg',
    )
    expect(container.querySelector('.svg-photo-icon')).not.toBeInTheDocument()

    const thumbnail = container.querySelector('.svg-photo-thumbnail')
    expect(thumbnail?.querySelector('rect')).toHaveAttribute('width', '44')
    await user.click(thumbnail!)
    expect(thumbnail?.querySelector('rect')).toHaveAttribute('width', '66')
    await user.click(thumbnail!)
    expect(thumbnail?.querySelector('rect')).toHaveAttribute('width', '99')

    await user.selectOptions(screen.getByLabelText('Zdjęcia'), 'icon')
    expect(container.querySelector('.svg-photo-icon')).toHaveAttribute('data-photo-count', '2')
  })

  it('refreshes a thumbnail when the existing photograph is edited', async () => {
    const asset = {
      id: 'photo-one',
      type: 'remote' as const,
      url: 'https://example.test/old.jpg',
      mimeType: 'image/jpeg' as const,
      sortOrder: 0,
      isPrimary: true,
    }
    getMediaByIdsMock.mockResolvedValue([asset])
    const tracks: Track[] = [{
      id: 'track',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event',
        trackId: 'track',
        title: 'Event',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
        mediaIds: ['photo-one'],
      }],
    }]
    const { container, rerender } = render(<Timeline tracks={tracks} />)

    await screen.findByLabelText('Miniatury zdjęć zdarzenia: 1')
    getMediaByIdsMock.mockResolvedValue([{ ...asset, url: 'https://example.test/new.jpg' }])
    rerender(<Timeline tracks={tracks} mediaVersion={1} />)

    await waitFor(() => {
      expect(container.querySelector('.svg-photo-thumbnail image')).toHaveAttribute(
        'href',
        'https://example.test/new.jpg',
      )
    })
  })

  it('marks the selected event thumbnail as selected for the pulse treatment', async () => {
    const user = userEvent.setup()
    getMediaByIdsMock.mockResolvedValue([{
      id: 'photo-selected',
      type: 'remote',
      url: 'https://example.test/selected.jpg',
      mimeType: 'image/jpeg',
      sortOrder: 0,
      isPrimary: true,
    }])
    const tracks: Track[] = [{
      id: 'track',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'selected-photo-event',
        trackId: 'track',
        title: 'Selected photo',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
        mediaIds: ['photo-selected'],
      }],
    }]
    const { container } = render(<Timeline tracks={tracks} />)

    await screen.findByLabelText('Miniatury zdjęć zdarzenia: 1')
    await user.click(screen.getByRole('button', { name: /Selected photo, approximate point event/ }))

    expect(container.querySelector('.svg-photo-thumbnail')).toHaveAttribute('data-selected', 'true')
  })

  it('supports hiding photographs and selecting icon-only mode', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [{
      id: 'track-photo-setting',
      title: 'History',
      sortOrder: 0,
      events: [{
        id: 'event-photo-setting',
        trackId: 'track-photo-setting',
        title: 'Setting event',
        sources: [],
        startDate: '1900',
        startDatePrecision: 'year',
        mediaIds: ['photo-setting'],
      }],
    }]
    const { container } = render(<Timeline tracks={tracks} />)

    await user.selectOptions(screen.getByLabelText('Zdjęcia'), 'hide')
    expect(container.querySelector('.svg-photo-icon')).not.toBeInTheDocument()

    await user.selectOptions(screen.getByLabelText('Zdjęcia'), 'icon')
    expect(container.querySelector('.svg-photo-icon')).toHaveAttribute('data-photo-count', '1')
  })

  it('renders major and minor date grid lines and symmetric controls', () => {
    const tracks: Track[] = [{
      id: 'track-grid',
      title: 'Timeline',
      sortOrder: 0,
      events: [{
        id: 'event-grid',
        trackId: 'track-grid',
        title: 'Date',
        sources: [],
        startDate: '1989-02-06',
        startDatePrecision: 'day',
        endDate: '1989-04-05',
        endDatePrecision: 'day',
      }],
    }]

    const { container } = render(<Timeline tracks={tracks} />)
    expect(container.querySelectorAll('.svg-grid-line-minor')).not.toHaveLength(0)
    expect(container.querySelectorAll('.svg-grid-line-month').length).toBeGreaterThan(0)
    expect(container.querySelectorAll('.svg-event-leader')).toHaveLength(1)
    const period = container.querySelector('.svg-period')
    const periodStartX = Number(period?.getAttribute('x'))
    const periodLeaderStartX = Number(
      container.querySelector('.svg-event-leader')
        ?.getAttribute('points')
        ?.split(' ')[0]
        ?.split(',')[0],
    )
    expect(periodLeaderStartX).toBe(periodStartX)
    expect(period).toHaveAttribute('height', '28')
    expect(period).toHaveAttribute('fill-opacity', '0.34')
    expect(container.querySelector('.timeline-svg')).toHaveAttribute('viewBox', expect.stringMatching(/^0 0 900 \d+$/))
    const gridLine = container.querySelector('.svg-grid-line-minor')
      ?? container.querySelector('.svg-grid-line-month')
    expect(gridLine).not.toBeNull()

    const controls = container.querySelectorAll('.timeline-controls button')
    expect(Array.from(controls).map((button) => button.textContent)).toEqual([
      '<',
      'Pomniejsz',
      'Resetuj widok',
      'Powiększ',
      '>',
      'Otwórz okno zbieżności',
    ])
    expect(container.querySelectorAll('.svg-axis-start')).toHaveLength(0)
    expect(container.querySelectorAll('.svg-axis-end')).toHaveLength(0)
    expect(container.querySelectorAll('marker[id^="axis-arrow-"]')).toHaveLength(1)
    expect(screen.getByRole('heading', { name: 'Podsumowanie chronologiczne' })).toBeInTheDocument()
    expect(screen.getByText('1989-02-06')).toBeInTheDocument()
    expect(container.querySelector('.timeline-summary-track')).toHaveTextContent('Timeline')
    expect(container.querySelector('.timeline-summary-header')).toHaveTextContent('Linia')
    expect(container.querySelector('.timeline-summary-header')).toHaveTextContent('Zdarzenie')
    expect(screen.getByText('Data końca · 1989-04-05')).toBeInTheDocument()
  })
})
