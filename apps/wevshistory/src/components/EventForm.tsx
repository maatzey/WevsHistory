import { useState, type FormEvent } from 'react'
import type { DatePrecision, TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import { validateEvent, type ValidationIssue } from '../utils/validation'
import { useI18n } from '../i18n'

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
  const { t } = useI18n()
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
      setIssues([{ field: 'endDate', message: t('endDateRequired') }])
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
      aria-label={initialEvent ? t('editEvent') : t('addEvent')}
    >
      <label htmlFor="event-track">{t('historyTrack')}</label>
      <select
        id="event-track"
        value={trackId}
        onChange={(event) => setTrackId(event.target.value)}
        aria-invalid={Boolean(issueFor('trackId'))}
        aria-describedby={issueFor('trackId') ? 'event-track-error' : undefined}
      >
        <option value="">{t('selectTrack')}</option>
        {tracks.map((track) => (
          <option value={track.id} key={track.id}>{track.title}</option>
        ))}
      </select>
      {issueFor('trackId') && <p id="event-track-error" className="field-error">{issueFor('trackId')}</p>}

      <label htmlFor="event-title">{t('eventTitle')}</label>
      <input
        id="event-title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        aria-invalid={Boolean(issueFor('title'))}
        aria-describedby={issueFor('title') ? 'event-title-error' : undefined}
      />
      {issueFor('title') && <p id="event-title-error" className="field-error">{issueFor('title')}</p>}

      <label htmlFor="event-description">{t('description')}</label>
      <textarea
        id="event-description"
        value={description}
        onChange={(event) => setDescription(event.target.value)}
      />

      <label htmlFor="event-category">{t('category')}</label>
      <input
        id="event-category"
        value={category}
        onChange={(event) => setCategory(event.target.value)}
      />

      <label htmlFor="event-citation">{t('sourceCitation')}</label>
      <input
        id="event-citation"
        value={citation}
        onChange={(event) => setCitation(event.target.value)}
      />

      <fieldset>
        <legend>{t('dateType')}</legend>
        <label>
          <input
            type="radio"
            name="event-type"
            value="point"
            checked={eventType === 'point'}
            onChange={() => setEventType('point')}
          />
          {t('pointEvent')}
        </label>
        <label>
          <input
            type="radio"
            name="event-type"
            value="period"
            checked={eventType === 'period'}
            onChange={() => setEventType('period')}
          />
          {t('dateRangeEvent')}
        </label>
      </fieldset>

      <label htmlFor="event-start-date">{t('startDate')}</label>
      <input
        id="event-start-date"
        value={startDate}
        onChange={(event) => setStartDate(event.target.value)}
        placeholder={datePlaceholder(startDatePrecision)}
        aria-invalid={Boolean(issueFor('startDate'))}
        aria-describedby={issueFor('startDate') ? 'event-start-date-error' : undefined}
      />
      {issueFor('startDate') && <p id="event-start-date-error" className="field-error">{issueFor('startDate')}</p>}
      <label htmlFor="event-start-precision">{t('startPrecision')}</label>
      <select
        id="event-start-precision"
        value={startDatePrecision}
        onChange={(event) => {
          if (isDatePrecision(event.target.value)) {
            setStartDatePrecision(event.target.value)
          }
        }}
      >
        <option value="year">{t('year')}</option>
        <option value="month">{t('yearMonth')}</option>
        <option value="day">{t('fullDate')}</option>
      </select>

      {eventType === 'period' && (
        <>
          <label htmlFor="event-end-date">{t('endDate')}</label>
          <input
            id="event-end-date"
            value={endDate}
            onChange={(event) => setEndDate(event.target.value)}
            placeholder={datePlaceholder(endDatePrecision)}
            aria-invalid={Boolean(issueFor('endDate'))}
            aria-describedby={issueFor('endDate') ? 'event-end-date-error' : undefined}
          />
          {issueFor('endDate') && <p id="event-end-date-error" className="field-error">{issueFor('endDate')}</p>}
          <label htmlFor="event-end-precision">{t('endPrecision')}</label>
          <select
            id="event-end-precision"
            value={endDatePrecision}
            onChange={(event) => {
              if (isDatePrecision(event.target.value)) {
                setEndDatePrecision(event.target.value)
              }
            }}
          >
            <option value="year">{t('year')}</option>
            <option value="month">{t('yearMonth')}</option>
            <option value="day">{t('fullDate')}</option>
          </select>
        </>
      )}

      <button type="submit" disabled={!tracks.length}>
        {initialEvent ? t('update') : t('add')}
      </button>
      {onCancel && (
        <button type="button" className="secondary-button" onClick={onCancel}>
          {t('cancelEditing')}
        </button>
      )}
    </form>
  )
}
