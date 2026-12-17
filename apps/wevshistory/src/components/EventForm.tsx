import { useState, type FormEvent } from 'react'
import type { DatePrecision, TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import { validateEvent, type ValidationIssue } from '../utils/validation'

interface EventFormProps {
  tracks: Track[]
  initialEvent?: TimelineEvent
  onCancel?: () => void
  onSubmit: (event: TimelineEvent) => void
}

function isDatePrecision(value: string): value is DatePrecision {
  return value === 'year' || value === 'month' || value === 'day'
}

function datePlaceholder(precision: DatePrecision) {
  if (precision === 'year') return 'YYYY'
  if (precision === 'month') return 'YYYY-MM'
  return 'YYYY-MM-DD'
}

export function EventForm({ tracks, initialEvent, onCancel, onSubmit }: EventFormProps) {
  const initialEndDate =
    initialEvent && 'endDate' in initialEvent
      ? initialEvent.endDate
      : undefined
  const initialEndDatePrecision =
    initialEvent && 'endDatePrecision' in initialEvent
      ? initialEvent.endDatePrecision
      : undefined
  const [trackId, setTrackId] = useState(initialEvent?.trackId ?? tracks[0]?.id ?? '')
  const [title, setTitle] = useState(initialEvent?.title ?? '')
  const [description, setDescription] = useState(initialEvent?.description ?? '')
  const [category, setCategory] = useState(initialEvent?.category ?? '')
  const [citation, setCitation] = useState(initialEvent?.sources[0]?.citation ?? '')
  const [eventType, setEventType] = useState<'point' | 'period'>(
    initialEndDate !== undefined ? 'period' : 'point',
  )
  const [startDate, setStartDate] = useState(initialEvent?.startDate ?? '')
  const [startDatePrecision, setStartDatePrecision] = useState<DatePrecision>(
    initialEvent ? initialEvent.startDatePrecision : 'year',
  )
  const [endDate, setEndDate] = useState(initialEndDate ?? '')
  const [endDatePrecision, setEndDatePrecision] = useState<DatePrecision>(
    initialEndDatePrecision ?? 'year',
  )
  const [issues, setIssues] = useState<ValidationIssue[]>([])

  function issueFor(field: string) {
    return issues.find((issue) => issue.field === field)?.message
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const base = {
      id: initialEvent?.id ?? crypto.randomUUID(),
      trackId,
      title: title.trim(),
      description: description.trim() || undefined,
      category: category.trim() || undefined,
      sources: citation.trim() ? [{ citation: citation.trim() }] : [],
      startDate,
      startDatePrecision,
    }

    if (eventType === 'period' && !endDate.trim()) {
      setIssues([{ field: 'endDate', message: 'An end date is required for a period.' }])
      return
    }

    let candidate: TimelineEvent
    if (eventType === 'period' && endDate) {
      candidate = {
        ...base,
        endDate,
        endDatePrecision,
      }
    } else if (eventType === 'point') {
      candidate = base
    } else {
      return
    }

    const validationIssues = validateEvent(candidate, new Set(tracks.map((track) => track.id)))
    if (validationIssues.length) {
      setIssues(validationIssues)
      return
    }

    setIssues([])
    onSubmit(candidate)
    setTitle('')
    setDescription('')
    setCategory('')
    setCitation('')
    setStartDate('')
    setEndDate('')
  }

  return (
    <form
      className="event-form"
      onSubmit={submit}
      aria-label={initialEvent ? 'Edit event' : 'Create an event'}
    >
      <label htmlFor="event-track">History track</label>
      <select
        id="event-track"
        value={trackId}
        onChange={(event) => setTrackId(event.target.value)}
        aria-invalid={Boolean(issueFor('trackId'))}
        aria-describedby={issueFor('trackId') ? 'event-track-error' : undefined}
      >
        <option value="">Select a track</option>
        {tracks.map((track) => (
          <option value={track.id} key={track.id}>{track.title}</option>
        ))}
      </select>
      {issueFor('trackId') && <p id="event-track-error" className="field-error">{issueFor('trackId')}</p>}

      <label htmlFor="event-title">Event title</label>
      <input
        id="event-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-invalid={Boolean(issueFor('title'))}
        aria-describedby={issueFor('title') ? 'event-title-error' : undefined}
      />
      {issueFor('title') && <p id="event-title-error" className="field-error">{issueFor('title')}</p>}

      <label htmlFor="event-description">Description</label>
      <textarea
        id="event-description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      <label htmlFor="event-category">Category</label>
      <input
        id="event-category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      />

      <label htmlFor="event-citation">Source citation</label>
      <input
        id="event-citation"
        value={citation}
        onChange={(event) => setCitation(event.target.value)}
      />

      <fieldset>
        <legend>Date type</legend>
        <label>
          <input
            type="radio"
            name="event-type"
            value="point"
            checked={eventType === 'point'}
            onChange={() => setEventType('point')}
          />
          Point event
        </label>
        <label>
          <input
            type="radio"
            name="event-type"
            value="period"
            checked={eventType === 'period'}
            onChange={() => setEventType('period')}
          />
          Date range
        </label>
      </fieldset>

      <label htmlFor="event-start-date">Start date</label>
      <input
        id="event-start-date"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        placeholder={datePlaceholder(startDatePrecision)}
        aria-invalid={Boolean(issueFor('startDate'))}
        aria-describedby={issueFor('startDate') ? 'event-start-date-error' : undefined}
      />
      {issueFor('startDate') && <p id="event-start-date-error" className="field-error">{issueFor('startDate')}</p>}
      <label htmlFor="event-start-precision">Start precision</label>
      <select
        id="event-start-precision"
        value={startDatePrecision}
        onChange={(event) => {
          if (isDatePrecision(event.target.value)) {
            setStartDatePrecision(event.target.value)
          }
        }}
      >
        <option value="year">Year</option>
        <option value="month">Year and month</option>
        <option value="day">Full date</option>
      </select>

      {eventType === 'period' && (
        <>
          <label htmlFor="event-end-date">End date</label>
          <input
            id="event-end-date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            placeholder={datePlaceholder(endDatePrecision)}
            aria-invalid={Boolean(issueFor('endDate'))}
            aria-describedby={issueFor('endDate') ? 'event-end-date-error' : undefined}
          />
          {issueFor('endDate') && <p id="event-end-date-error" className="field-error">{issueFor('endDate')}</p>}
          <label htmlFor="event-end-precision">End precision</label>
          <select
            id="event-end-precision"
            value={endDatePrecision}
            onChange={(event) => {
              if (isDatePrecision(event.target.value)) {
                setEndDatePrecision(event.target.value)
              }
            }}
          >
            <option value="year">Year</option>
            <option value="month">Year and month</option>
            <option value="day">Full date</option>
          </select>
        </>
      )}

      <button type="submit" disabled={!tracks.length}>
        {initialEvent ? 'Update' : 'Add event'}
      </button>
      {onCancel && (
        <button type="button" className="secondary-button" onClick={onCancel}>
          Cancel editing
        </button>
      )}
    </form>
  )
}
