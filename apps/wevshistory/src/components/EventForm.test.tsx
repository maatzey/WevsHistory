import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import type { TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import { EventForm } from './EventForm'

const track: Track = {
  id: 'track-1',
  title: 'Gdansk',
  sortOrder: 0,
  events: [],
}

describe('EventForm', () => {
  it('saves a point event and exposes accessible labels', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    render(<EventForm tracks={[track]} onSubmit={onSubmit} />)

    expect(screen.getByLabelText('History track')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Event title'), 'Founding')
    await user.type(screen.getByLabelText('Start date'), '1260')
    await user.click(screen.getByRole('button', { name: 'Add event' }))

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Founding',
      startDate: '1260',
      startDatePrecision: 'year',
      trackId: 'track-1',
    }))
  })

  it('shows inline validation for required fields and missing period end date', async () => {
    const user = userEvent.setup()
    render(<EventForm tracks={[track]} onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Add event' }))
    expect(screen.getByText('An event title is required.')).toBeInTheDocument()
    expect(screen.getByText('A date is required.')).toBeInTheDocument()

    await user.click(screen.getByLabelText('Date range'))
    await user.type(screen.getByLabelText('Event title'), 'Siege')
    await user.type(screen.getByLabelText('Start date'), '1200')
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    expect(screen.getByText('An end date is required for a period.')).toBeInTheDocument()
  })

  it('updates an existing event with the same stable ID', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    const initialEvent: TimelineEvent = {
      id: 'event-stable',
      trackId: 'track-1',
      title: 'Old title',
      sources: [],
      startDate: '1260',
      startDatePrecision: 'year',
    }
    render(
      <EventForm
        tracks={[track]}
        initialEvent={initialEvent}
        onSubmit={onSubmit}
      />,
    )

    const title = screen.getByLabelText('Event title')
    await user.clear(title)
    await user.type(title, 'New title')
    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      id: 'event-stable',
      title: 'New title',
    }))
  })
})
