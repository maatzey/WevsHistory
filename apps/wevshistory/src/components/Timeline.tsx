import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Track } from '../types/track'
import type { DatePrecision, TimelineEvent } from '../types/event'
import {
  dateToTimelineUnit,
  getTimelinePosition,
  getTimelineScale,
} from '../utils/timeline'
import showcaseData from '../data/showcase-tracks.json'

interface TimelineProps {
  tracks: Track[]
}

function datePrecisionLabel(value: string, precision: DatePrecision) {
  return `${value} (${precision === 'day' ? 'full date' : precision === 'month' ? 'year and month' : 'year only'})`
}

function eventDateLabel(event: TimelineEvent) {
  const start = datePrecisionLabel(event.startDate, event.startDatePrecision)
  if ('endDate' in event && event.endDate !== undefined) {
    return `${start} to ${datePrecisionLabel(event.endDate, event.endDatePrecision)}`
  }
  return start
}

export function Timeline({ tracks }: TimelineProps) {
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState(0)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const dragPointerX = useRef<number | null>(null)
  const dragPan = useRef(0)
  const selectedEvent = tracks
    .flatMap((track) => track.events)
    .find((event) => event.id === selectedEventId)

  function downloadCorrectionProposal() {
    if (!selectedEvent || !selectedEvent.id.startsWith('showcase-')) return
    const proposal = {
      datasetVersion: showcaseData.datasetVersion,
      eventId: selectedEvent.id,
      proposedChanges: {
        title: selectedEvent.title,
        description: selectedEvent.description ?? null,
        startDate: selectedEvent.startDate,
        startDatePrecision: selectedEvent.startDatePrecision,
        endDate: 'endDate' in selectedEvent ? selectedEvent.endDate : null,
        endDatePrecision: 'endDatePrecision' in selectedEvent ? selectedEvent.endDatePrecision : null,
      },
      reason: 'Proposed by a WevsHistory user',
      sources: selectedEvent.sources,
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(proposal, null, 2)], {
      type: 'application/json;charset=utf-8',
    }))
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `correction-${selectedEvent.id}.json`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    URL.revokeObjectURL(url)
  }

  function beginPan(event: ReactPointerEvent<SVGSVGElement>) {
    dragPointerX.current = event.clientX
    dragPan.current = pan
    if (typeof event.currentTarget.setPointerCapture === 'function') {
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }

  function movePan(event: ReactPointerEvent<SVGSVGElement>) {
    if (dragPointerX.current === null) return
    const svgWidth = event.currentTarget.getBoundingClientRect().width
    setPan(dragPan.current + ((event.clientX - dragPointerX.current) / svgWidth) * 900)
  }

  function endPan(event: ReactPointerEvent<SVGSVGElement>) {
    dragPointerX.current = null
    if (
      typeof event.currentTarget.hasPointerCapture === 'function'
      && event.currentTarget.hasPointerCapture(event.pointerId)
      && typeof event.currentTarget.releasePointerCapture === 'function'
    ) {
      event.currentTarget.releasePointerCapture(event.pointerId)
    }
  }

  if (tracks.length === 0) {
    return (
      <div className="timeline-empty">
        <div className="timeline-empty-inner">
          <svg
            className="timeline-glyph"
            viewBox="0 0 54 54"
            role="img"
            aria-labelledby="timeline-glyph-title"
          >
            <title id="timeline-glyph-title">Two histories share one time scale</title>
            <path d="M7 17h40M7 37h40M14 12v10m13-10v10m13-10v10M14 32v10m13-10v10m13-10v10" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="27" cy="17" r="3" fill="currentColor" />
            <circle cx="40" cy="37" r="3" fill="currentColor" />
          </svg>
          <h3>Your shared timeline starts here</h3>
          <p>Add a history track to prepare the comparison. Events and dates will appear here.</p>
        </div>
      </div>
    )
  }

  const scale = getTimelineScale(tracks)
  const laneHeight = 72
  const plotLeft = 140
  const plotWidth = 720
  const svgHeight = tracks.length * laneHeight
  function plotX(position: number) {
    return plotLeft + (position / 100) * plotWidth * zoom + pan
  }

  return (
    <div className="timeline-lanes">
      {scale && (
        <div className="timeline-controls" aria-label="Timeline zoom and pan controls">
          <button type="button" onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>
            Zoom out
          </button>
          <button type="button" onClick={() => setZoom((value) => Math.min(3, value + 0.25))}>
            Zoom in
          </button>
          <button type="button" onClick={() => { setZoom(1); setPan(0) }}>
            Reset view
          </button>
        </div>
      )}
      <svg
        className="timeline-svg"
        viewBox={`0 0 900 ${svgHeight}`}
        role="img"
        aria-label="Multi-track comparison on a shared time scale"
        onPointerDown={beginPan}
        onPointerMove={movePan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
      >
        <title>Multi-track comparison</title>
        <text className="svg-lane-label" x="140" y="18">Legend: circle = point event; rectangle = date range</text>
        {tracks.map((track, trackIndex) => {
          const laneY = trackIndex * laneHeight + laneHeight / 2
          return (
            <g
              role="group"
              aria-label={`${track.title} track, ${track.events.length} events`}
              key={track.id}
            >
              <text className="svg-lane-label" x="16" y={laneY + 5}>{track.title}</text>
              <line
                className="svg-lane-line"
                x1={plotLeft}
                x2={plotLeft + plotWidth}
                y1={laneY}
                y2={laneY}
              />
              {scale && track.events.map((event) => {
                const startUnit = dateToTimelineUnit(event, 'start')
                if (startUnit === null) return null
                const startPosition = getTimelinePosition(startUnit, scale)
                const startX = plotX(startPosition)
                if ('endDate' in event && event.endDate !== undefined) {
                  const endUnit = dateToTimelineUnit(event, 'end')
                  if (endUnit === null) return null
                  const endPosition = getTimelinePosition(endUnit, scale)
                  const endX = plotX(endPosition)
                  return (
                    <g
                      key={event.id}
                      role="button"
                      tabIndex={0}
                      aria-label={`${event.title}, period, ${eventDateLabel(event)}`}
                      onClick={() => setSelectedEventId(event.id)}
                      onKeyDown={(keyEvent) => {
                        if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                          keyEvent.preventDefault()
                          setSelectedEventId(event.id)
                        }
                      }}
                    >
                      <title>{`${event.title}: ${eventDateLabel(event)}${event.category ? `, ${event.category}` : ''}`}</title>
                      <rect
                        className="svg-period"
                        x={Math.min(startX, endX)}
                        y={laneY - 8}
                        width={Math.max(8, Math.abs(endX - startX))}
                        height="16"
                        rx="3"
                      />
                      <text className="svg-event-label" x={Math.min(startX, endX)} y={laneY - 13}>
                        {event.title}
                        {event.category ? ` · ${event.category}` : ''}
                        {` · ${eventDateLabel(event)}`}
                      </text>
                    </g>
                  )
                }
                return (
                  <g
                    key={event.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${event.title}, point event, ${eventDateLabel(event)}`}
                    onClick={() => setSelectedEventId(event.id)}
                    onKeyDown={(keyEvent) => {
                      if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                        keyEvent.preventDefault()
                        setSelectedEventId(event.id)
                      }
                    }}
                  >
                    <title>{`${event.title}: ${eventDateLabel(event)}${event.category ? `, ${event.category}` : ''}`}</title>
                    <circle className="svg-point" cx={startX} cy={laneY} r="7" />
                    <text className="svg-event-label" x={startX + 11} y={laneY - 10}>
                      {event.title}
                      {event.category ? ` · ${event.category}` : ''}
                      {` · ${eventDateLabel(event)}`}
                    </text>
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
      {selectedEvent && (
        <div className="timeline-details" role="status" aria-live="polite">
          <strong>{selectedEvent.title}</strong>
          <span>{eventDateLabel(selectedEvent)}</span>
          {selectedEvent.description && <p>{selectedEvent.description}</p>}
          {selectedEvent.category && <span>Category: {selectedEvent.category}</span>}
          {selectedEvent.sources.map((source, index) => (
            <span key={`${source.citation}-${index}`}>
              Source: {source.url ? (
                <a href={source.url} target="_blank" rel="noreferrer">{source.citation}</a>
              ) : source.citation}
            </span>
          ))}
          {selectedEvent.id.startsWith('showcase-') && (
            <button type="button" onClick={downloadCorrectionProposal}>
              Download correction proposal
            </button>
          )}
        </div>
      )}
    </div>
  )
}
