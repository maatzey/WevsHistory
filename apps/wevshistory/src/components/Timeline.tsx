import { useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Track } from '../types/track'
import type { DatePrecision, TimelineEvent } from '../types/event'
import {
  dateToTimelineUnit,
  getTimelinePosition,
  getTimelineScale,
} from '../utils/timeline'
import {
  getTrackColor,
  getTrackFontFamily,
  getTrackFontStyle,
  getTrackFontWeight,
} from '../utils/trackAppearance'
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

function eventLabelText(event: TimelineEvent) {
  return `${event.title}${event.category ? ` · ${event.category}` : ''} · ${eventDateLabel(event)}`
}

function eventLabelY(row: number, laneY: number) {
  const rowWithinSide = Math.floor(row / 2)
  return row % 2 === 0
    ? laneY - 12 - rowWithinSide * 16
    : laneY + 20 + rowWithinSide * 16
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function unitToDate(unit: number) {
  const year = Math.floor(unit / 372)
  const remainder = unit - year * 372
  const month = Math.min(12, Math.max(1, Math.floor(remainder / 31)))
  const day = Math.min(31, Math.max(1, remainder - month * 31))
  return new Date(Date.UTC(year, month - 1, day))
}

function dateToUnit(date: Date) {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  const day = date.getUTCDate()
  return year * 372 + month * 31 + day
}

function addMonths(date: Date, count: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + count, 1))
}

function addDays(date: Date, count: number) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + count))
}

interface GridTick {
  unit: number
  label: string
  major: boolean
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
    const target = event.target as Element
    if (target.closest('[role="button"]')) return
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
  const plotLeft = 140
  const plotWidth = 720
  function plotX(position: number) {
    return plotLeft + (position / 100) * plotWidth * zoom + pan
  }
  function unitAtPlotX(x: number) {
    const position = ((x - plotLeft - pan) / (plotWidth * zoom)) * 100
    return scale
      ? scale.start + (position / 100) * (scale.end - scale.start)
      : 0
  }

  const gridTicks: GridTick[] = []
  if (scale) {
    const leftDate = unitToDate(unitAtPlotX(plotLeft))
    const rightDate = unitToDate(unitAtPlotX(plotLeft + plotWidth))
    const visibleStart = leftDate.getTime() <= rightDate.getTime() ? leftDate : rightDate
    const visibleEnd = leftDate.getTime() <= rightDate.getTime() ? rightDate : leftDate

    if (zoom <= 1.25) {
      let major = new Date(visibleStart)
      while (major <= visibleEnd) {
        gridTicks.push({
          unit: dateToUnit(major),
          label: String(major.getUTCFullYear()),
          major: true,
        })
        major = new Date(Date.UTC(major.getUTCFullYear() + 1, 0, 1))
      }
      let minor = new Date(visibleStart)
      while (minor <= visibleEnd) {
        gridTicks.push({
          unit: dateToUnit(minor),
          label: minor.getUTCMonth() === 0 ? 'Jan' : '',
          major: false,
        })
        minor = addMonths(minor, 1)
      }
    } else if (zoom < 2) {
      let major = new Date(visibleStart)
      while (major <= visibleEnd) {
        gridTicks.push({
          unit: dateToUnit(major),
          label: `${monthNames[major.getUTCMonth()]} ${major.getUTCFullYear()}`,
          major: true,
        })
        major = major.getUTCDate() === 1
          ? addMonths(major, 1)
          : new Date(Date.UTC(major.getUTCFullYear(), major.getUTCMonth() + 1, 1))
      }
      let minor = new Date(visibleStart)
      while (minor <= visibleEnd) {
        gridTicks.push({
          unit: dateToUnit(minor),
          label: minor.getUTCDate() === 1 ? '01' : '',
          major: false,
        })
        minor = addDays(minor, 7)
      }
    } else {
      let major = new Date(visibleStart)
      while (major <= visibleEnd) {
        gridTicks.push({
          unit: dateToUnit(major),
          label: `${major.getUTCDate()} ${monthNames[major.getUTCMonth()]}`,
          major: true,
        })
        major = addDays(major, 7)
      }
      let minor = addDays(visibleStart, 0)
      while (minor <= visibleEnd) {
        gridTicks.push({
          unit: dateToUnit(minor),
          label: minor.getUTCDate() === 1 ? '01' : '',
          major: false,
        })
        minor = addDays(minor, 1)
      }
    }
  }

  const visibleGridTicks = gridTicks.filter((tick) => {
    const x = plotX(getTimelinePosition(tick.unit, scale as NonNullable<typeof scale>))
    if (x < plotLeft - 1 || x > plotLeft + plotWidth + 1) return false
    if (tick.major) {
      const majorTicksInRange = gridTicks.filter((candidate) =>
        candidate.major
        && plotX(getTimelinePosition(candidate.unit, scale as NonNullable<typeof scale>)) >= plotLeft - 1
        && plotX(getTimelinePosition(candidate.unit, scale as NonNullable<typeof scale>)) <= plotLeft + plotWidth + 1,
      ).sort((left, right) => left.unit - right.unit)
      const index = majorTicksInRange.findIndex((candidate) => candidate.unit === tick.unit)
      const previous = index > 0
        ? plotX(getTimelinePosition(majorTicksInRange[index - 1].unit, scale as NonNullable<typeof scale>))
        : -Infinity
      const minimumMajorSpacing = zoom >= 2 ? 72 : zoom >= 1.5 ? 60 : 44
      return x - previous >= minimumMajorSpacing
    }
    const sameUnitTicks = gridTicks.filter((candidate) =>
      !candidate.major
      && plotX(getTimelinePosition(candidate.unit, scale as NonNullable<typeof scale>)) >= plotLeft - 1
      && plotX(getTimelinePosition(candidate.unit, scale as NonNullable<typeof scale>)) <= plotLeft + plotWidth + 1,
    ).sort((left, right) => left.unit - right.unit)
    const index = sameUnitTicks.findIndex((candidate) => candidate.unit === tick.unit)
    const previous = index > 0
      ? plotX(getTimelinePosition(sameUnitTicks[index - 1].unit, scale as NonNullable<typeof scale>))
      : -Infinity
    const minimumSpacing = zoom >= 2 ? 30 : zoom >= 1.5 ? 38 : 44
    return x - previous >= minimumSpacing
  })

  const majorTicks = visibleGridTicks.filter((tick) => tick.major)
  const axisTop = 48
  const axisTopExtension = 48
  const axisBottomExtension = 48

  const { trackLayouts, svgHeight } = tracks.reduce(
    (result, track, trackIndex) => {
      const occupiedRows: Array<Array<{ left: number; right: number }>> = []
      const rowByEvent = new Map<TimelineEvent, number>()
      const fontFamily = getTrackFontFamily(track.fontFamily)
      const fontWeight = getTrackFontWeight(trackIndex, track.bold)
      const averageCharacterWidth = fontFamily.includes('Verdana')
        ? 7.2
        : fontFamily.includes('Georgia')
          ? 6.9
          : 6.6

      if (scale) {
        const labels = track.events.flatMap((event) => {
          const startUnit = dateToTimelineUnit(event, 'start')
          if (startUnit === null) return []
          const startX = plotX(getTimelinePosition(startUnit, scale))
          let labelX = startX + 15
          if ('endDate' in event && event.endDate !== undefined) {
            const endUnit = dateToTimelineUnit(event, 'end')
            if (endUnit === null) return []
            labelX = Math.min(startX, plotX(getTimelinePosition(endUnit, scale))) + 15
          }
          const labelText = eventLabelText(event)
          return [{
            event,
            left: labelX,
            right: labelX + labelText.length * (averageCharacterWidth + (fontWeight === 700 ? 0.35 : 0)) + 12,
          }]
        }).sort((left, right) => left.left - right.left)

        for (const label of labels) {
          let row = occupiedRows.findIndex((intervals) =>
            intervals.every((interval) =>
              label.right + 8 <= interval.left || label.left >= interval.right + 8,
            ),
          )
          if (row === -1) {
            row = occupiedRows.length
            occupiedRows.push([])
          }
          occupiedRows[row].push({ left: label.left, right: label.right })
          rowByEvent.set(label.event, row)
        }
      }

      const height = Math.max(88, 48 + occupiedRows.length * 16)
      return {
        trackLayouts: [...result.trackLayouts, {
          top: result.svgHeight,
          height,
          rowByEvent,
        }],
        svgHeight: result.svgHeight + height,
      }
    },
    {
      trackLayouts: [] as Array<{
        top: number
        height: number
        rowByEvent: Map<TimelineEvent, number>
      }>,
      svgHeight: axisTop,
    },
  )
  const renderedSvgHeight = svgHeight + axisBottomExtension

  return (
    <div className="timeline-lanes">
      {scale && (
        <div className="timeline-controls" aria-label="Timeline zoom and pan controls">
          <button
            type="button"
            className="timeline-pan-button"
            aria-label="Scroll to earlier dates"
            title="Scroll to earlier dates"
            onClick={() => setPan((value) => value + 180)}
          >
            {'<'}
          </button>
          <button type="button" onClick={() => setZoom((value) => Math.max(1, value - 0.25))}>
            Zoom out
          </button>
          <button type="button" onClick={() => { setZoom(1); setPan(0) }}>
            Reset view
          </button>
          <button type="button" onClick={() => setZoom((value) => Math.min(3, value + 0.25))}>
            Zoom in
          </button>
          <button
            type="button"
            className="timeline-pan-button"
            aria-label="Scroll to later dates"
            title="Scroll to later dates"
            onClick={() => setPan((value) => value - 180)}
          >
            {'>'}
          </button>
        </div>
      )}
      <svg
        className="timeline-svg"
        viewBox={`0 0 900 ${renderedSvgHeight}`}
        role="img"
        aria-label="Multi-track comparison on a shared time scale"
        onPointerDown={beginPan}
        onPointerMove={movePan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
      >
        <title>Multi-track comparison</title>
        {visibleGridTicks.map((tick) => {
          const x = plotX(getTimelinePosition(tick.unit, scale as NonNullable<typeof scale>))
          const majorIndex = tick.major
            ? majorTicks.findIndex((majorTick) => majorTick.unit === tick.unit)
            : -1
          const showMajorLabel = tick.major && majorIndex >= 0 && majorIndex % 2 === 0
          return (
            <g className={tick.major ? 'svg-grid-major' : 'svg-grid-minor'} key={`${tick.major}-${tick.unit}`}>
              <line
                x1={x}
                x2={x}
                y1={axisTop - axisTopExtension}
                y2={svgHeight + axisBottomExtension}
                className={tick.major ? 'svg-grid-line-major' : 'svg-grid-line-minor'}
              />
              {tick.label && (showMajorLabel || !tick.major) && (
                <text
                  x={x + 4}
                  y={tick.major ? 31 : 43}
                  className={tick.major ? 'svg-grid-label-major' : 'svg-grid-label-minor'}
                >
                  {tick.label}
                </text>
              )}
            </g>
          )
        })}
        {tracks.map((track, trackIndex) => {
          const trackLayout = trackLayouts[trackIndex]
          const laneY = trackLayout.top + trackLayout.height / 2
          const trackColor = getTrackColor(track.color, trackIndex)
          const fontFamily = getTrackFontFamily(track.fontFamily)
          const fontWeight = getTrackFontWeight(trackIndex, track.bold)
          const fontStyle = getTrackFontStyle(trackIndex, track.italic)
          return (
            <g
              role="group"
              aria-label={`${track.title} track, ${track.events.length} events`}
              key={track.id}
            >
              <text
                className="svg-lane-label"
                x="16"
                y={laneY + 5}
                fontFamily={fontFamily}
                fontWeight={fontWeight}
                fontStyle={fontStyle}
              >
                {track.title}
              </text>
              <line
                className="svg-lane-line"
                x1={plotLeft}
                x2={plotLeft + plotWidth}
                y1={laneY}
                y2={laneY}
                stroke={trackColor}
              />
              {scale && track.events.map((event) => {
                const startUnit = dateToTimelineUnit(event, 'start')
                if (startUnit === null) return null
                const startPosition = getTimelinePosition(startUnit, scale)
                const startX = plotX(startPosition)
                const labelY = eventLabelY(trackLayout.rowByEvent.get(event) ?? 0, laneY)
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
                      onPointerDown={(pointerEvent) => pointerEvent.stopPropagation()}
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
                        fill={trackColor}
                        stroke={trackColor}
                      />
                      <polyline
                        className="svg-event-leader"
                        points={`${Math.min(startX, endX)},${laneY} ${Math.min(startX, endX)},${labelY} ${Math.min(startX, endX) + 8},${labelY}`}
                        fill="none"
                        stroke={trackColor}
                      />
                      <text
                        className="svg-event-label"
                        x={Math.min(startX, endX) + 15}
                        y={labelY}
                        fontFamily={fontFamily}
                        fontWeight={fontWeight}
                        fontStyle={fontStyle}
                      >
                        {eventLabelText(event)}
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
                    onPointerDown={(pointerEvent) => pointerEvent.stopPropagation()}
                    onClick={() => setSelectedEventId(event.id)}
                    onKeyDown={(keyEvent) => {
                      if (keyEvent.key === 'Enter' || keyEvent.key === ' ') {
                        keyEvent.preventDefault()
                        setSelectedEventId(event.id)
                      }
                    }}
                  >
                    <title>{`${event.title}: ${eventDateLabel(event)}${event.category ? `, ${event.category}` : ''}`}</title>
                    <circle className="svg-point" cx={startX} cy={laneY} r="7" fill={trackColor} />
                    <polyline
                      className="svg-event-leader"
                      points={`${startX},${laneY} ${startX},${labelY} ${startX + 8},${labelY}`}
                      fill="none"
                      stroke={trackColor}
                    />
                    <text
                      className="svg-event-label"
                      x={startX + 15}
                      y={labelY}
                      fontFamily={fontFamily}
                      fontWeight={fontWeight}
                      fontStyle={fontStyle}
                    >
                      {eventLabelText(event)}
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
                <a
                  className="timeline-source-link"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.citation} — open source
                </a>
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
      <div className="timeline-legend" role="note" aria-label="Timeline legend">
        <span className="legend-key">
          <span className="legend-point" aria-hidden="true" />
          Point event
        </span>
        <span className="legend-key">
          <span className="legend-period" aria-hidden="true" />
          Date range
        </span>
      </div>
    </div>
  )
}
