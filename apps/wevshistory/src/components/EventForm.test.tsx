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

    expect(screen.getByLabelText('Linia historii')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Founding')
    await user.type(screen.getByLabelText('Data początku'), '1260')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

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

    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    expect(screen.getByText('An event title is required.')).toBeInTheDocument()
    expect(screen.getByText('A date is required.')).toBeInTheDocument()

    await user.click(screen.getByLabelText('Zakres dat'))
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Siege')
    await user.type(screen.getByLabelText('Data początku'), '1200')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    expect(screen.getByText('Data końca jest wymagane dla zakresu.')).toBeInTheDocument()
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

    const title = screen.getByLabelText('Nazwa zdarzenia')
    await user.clear(title)
    await user.type(title, 'New title')
    await user.click(screen.getByRole('button', { name: 'Zaktualizuj' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      id: 'event-stable',
      title: 'New title',
    }))
  })
})
