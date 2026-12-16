import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Track } from '../types/track'
import { Timeline } from './Timeline'

describe('Timeline', () => {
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
    expect(screen.getByRole('img', { name: 'Multi-track comparison on a shared time scale' })).toBeInTheDocument()
    expect(screen.getByRole('note', { name: 'Timeline legend' })).toHaveTextContent('Point event')
    expect(screen.getByRole('note', { name: 'Timeline legend' })).toHaveTextContent('Date range')
    expect(screen.getByRole('button', { name: 'Scroll to earlier dates' })).toHaveTextContent('<')
    expect(screen.getByRole('button', { name: 'Scroll to later dates' })).toHaveTextContent('>')

    await user.click(screen.getByRole('button', { name: /Charter, point event/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Charter')
    expect(screen.getByRole('status')).toHaveTextContent('A civic charter')
    expect(screen.getByRole('link', { name: 'City archive — open source' })).toHaveAttribute(
      'href',
      'https://example.test/archive',
    )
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
    const points = Array.from(container.querySelectorAll('.svg-point'))
    expect(laneLabels.map((label) => label.getAttribute('font-weight'))).toEqual(['700', '400', '400'])
    expect(laneLabels.map((label) => label.getAttribute('font-style'))).toEqual(['normal', 'normal', 'italic'])
    expect(laneLabels.map((label) => label.getAttribute('font-family'))).toEqual(fonts)
    expect(eventLabels.map((label) => label.getAttribute('font-style'))).toEqual(['normal', 'normal', 'italic'])
    expect(points.map((point) => point.getAttribute('fill'))).toEqual(colors)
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
    expect(container.querySelectorAll('.svg-grid-major')).not.toHaveLength(0)
    expect(container.querySelectorAll('.svg-grid-minor')).not.toHaveLength(0)
    expect(container.querySelectorAll('.svg-event-leader')).toHaveLength(1)
    expect(container.querySelector('.timeline-svg')).toHaveAttribute('viewBox', expect.stringMatching(/^0 0 900 \d+$/))
    const gridLine = container.querySelector('.svg-grid-line-major')
    expect(gridLine).toHaveAttribute('y1', '0')

    const controls = container.querySelectorAll('.timeline-controls button')
    expect(Array.from(controls).map((button) => button.textContent)).toEqual([
      '<',
      'Zoom out',
      'Reset view',
      'Zoom in',
      '>',
    ])
  })
})
