import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Track } from '../types/track'
import type { TimelineEvent } from '../types/event'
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
import { useI18n } from '../i18n'

const UNCATEGORIZED = 'Uncategorized'
interface TimelineProps {
  tracks: Track[]
  datasetVersion?: string
  editingEventId?: string
  hiddenTrackIds?: Set<string>
  leadingTrackId?: string
}

function eventDateLabel(event: TimelineEvent) {
  const start = event.startDate
  if ('endDate' in event && event.endDate !== undefined) {
    return `${start} to ${event.endDate}`
  }
  return start
}

function eventLabelTitle(event: TimelineEvent) {
  return event.title.length > 34
    ? `${event.title.slice(0, 32).trimEnd()}…`
    : event.title
}

function eventLabelDate(event: TimelineEvent) {
  return eventDateLabel(event)
}

function labelWidth(event: TimelineEvent) {
  const titleWidth = eventLabelTitle(event).length * 6.0
  const dateWidth = eventLabelDate(event).length * 4.5
  return Math.min(220, Math.ceil(Math.max(titleWidth, dateWidth) + 12))
}

function labelPlacement(x: number, event: TimelineEvent, rightEdge = 860, leftEdge = 140) {
  const width = labelWidth(event)
  const rightFits = x + 12 + width <= rightEdge
  const leftX = rightFits ? x + 12 : x - 12 - width
  const clampedX = Math.min(rightEdge - width, Math.max(leftEdge, leftX))
  return { x: clampedX, width, leftFacing: clampedX === leftX ? !rightFits : clampedX < x }
}

function eventLabelY(row: number, laneY: number) {
  const rowWithinSide = Math.floor(row / 2)
  return row % 2 === 0
    ? laneY - 20 - rowWithinSide * 36
    : laneY + 28 + rowWithinSide * 36
}

interface ChronologicalSummaryItem {
  unit: number
  event: TimelineEvent
  track: Track
  endUnit?: number
  kind: 'start' | 'end' | 'point'
}

const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

function unitToDate(unit: number) {
  const year = Math.floor(unit / 372)
  const remainder = unit - year * 372
  const month = Math.min(12, Math.max(1, Math.floor(remainder / 31)))
  const day = Math.min(31, Math.max(1, remainder - month * 31))
  return new Date(Date.UTC(year, month - 1, day))
}

interface GridTick {
  unit: number
  label: string
  major: boolean
}

interface MonthTick {
  unit: number
}

export function Timeline({
  tracks,
  datasetVersion,
  editingEventId,
  hiddenTrackIds = new Set(),
  leadingTrackId,
}: TimelineProps) {
  const { t } = useI18n()
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState(0)
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null)
  const [exportMode, setExportMode] = useState(false)
  const [compactTimeline, setCompactTimeline] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(max-width: 760px)').matches
      : false,
  )
  const dragPointerX = useRef<number | null>(null)
  const dragPan = useRef(0)
  const panFrame = useRef<number | null>(null)
  const pendingPan = useRef<number | null>(null)
  const categories = Array.from(new Set(
    tracks.flatMap((track) => track.events.map((event) => event.category?.trim() || UNCATEGORIZED)),
  )).sort((left, right) => left.localeCompare(right))
  const [hiddenCategories, setHiddenCategories] = useState<string[]>([])
  const visibleTracks = tracks.filter((track) => !hiddenTrackIds.has(track.id)).map((track) => ({
    ...track,
    events: track.events.filter((event) =>
      !hiddenCategories.includes(event.category?.trim() || UNCATEGORIZED),
    ),
  }))
  const selectedEvent = tracks
    .flatMap((track) => track.events)
    .find((event) => event.id === selectedEventId)
  const selectedTrack = tracks.find((track) =>
    track.events.some((event) => event.id === selectedEventId),
  )

  useEffect(() => () => {
    if (panFrame.current !== null) cancelAnimationFrame(panFrame.current)
  }, [])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const mediaQuery = window.matchMedia('(max-width: 760px)')
    const updateCompactTimeline = () => setCompactTimeline(mediaQuery.matches)
    updateCompactTimeline()
    mediaQuery.addEventListener('change', updateCompactTimeline)
    return () => mediaQuery.removeEventListener('change', updateCompactTimeline)
  }, [])

  useEffect(() => {
    function resetTimelineView() {
      if (panFrame.current !== null) {
        cancelAnimationFrame(panFrame.current)
        panFrame.current = null
      }
      pendingPan.current = null
      setZoom(1)
      setPan(0)
      setExportMode(false)
    }
    window.addEventListener('wevshistory-reset-view', resetTimelineView)
    return () => window.removeEventListener('wevshistory-reset-view', resetTimelineView)
  }, [])

  useEffect(() => {
    function prepareExportView() {
      if (panFrame.current !== null) {
        cancelAnimationFrame(panFrame.current)
        panFrame.current = null
      }
      pendingPan.current = null

      setExportMode(true)
      setZoom(1)
      setPan(0)
    }
    window.addEventListener('wevshistory-prepare-export', prepareExportView)
    return () => window.removeEventListener('wevshistory-prepare-export', prepareExportView)
  }, [visibleTracks])

  function constrainPan(value: number, currentZoom = zoom) {
    const minPan = -720 * (currentZoom - 1)
    return Math.min(0, Math.max(minPan, value))
  }

  function changeZoom(delta: number) {
    if (panFrame.current !== null) {
      cancelAnimationFrame(panFrame.current)
      panFrame.current = null
    }
    pendingPan.current = null
    const zoomStep = zoom < 2 ? 0.25 : zoom < 8 ? 0.5 : zoom < 24 ? 1 : 2
    const nextZoom = Math.min(48, Math.max(1, zoom + delta * zoomStep))
    if (nextZoom === zoom) return

    const viewportCenterPosition = ((plotLeft + plotWidth / 2 - plotLeft - pan) / (plotWidth * zoom)) * 100
    const nextPan = plotLeft + plotWidth / 2
      - plotLeft
      - (viewportCenterPosition / 100) * plotWidth * nextZoom
    setZoom(nextZoom)
    setPan(constrainPan(nextPan, nextZoom))
  }

  function downloadCorrectionProposal() {
    if (!selectedEvent || !selectedEvent.id.startsWith('showcase-')) return
    const proposal = {
      datasetVersion: datasetVersion ?? 'user-project',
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
    const pointerDelta = event.clientX - dragPointerX.current
    const nextPan = dragPan.current + (pointerDelta / svgWidth) * 900
    const constrainedPan = constrainPan(nextPan)
    pendingPan.current = constrainedPan
    if (panFrame.current !== null) return
    panFrame.current = requestAnimationFrame(() => {
      if (pendingPan.current !== null) setPan(pendingPan.current)
      panFrame.current = null
    })
  }

  function endPan(event: ReactPointerEvent<SVGSVGElement>) {
    dragPointerX.current = null
    if (panFrame.current !== null) {
      cancelAnimationFrame(panFrame.current)
      panFrame.current = null
    }
    if (pendingPan.current !== null) {
      setPan(pendingPan.current)
      pendingPan.current = null
    }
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
            <title id="timeline-glyph-title">{t('sharedTimeScale')}</title>
            <path d="M7 17h40M7 37h40M14 12v10m13-10v10m13-10v10M14 32v10m13-10v10m13-10v10" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <circle cx="27" cy="17" r="3" fill="currentColor" />
            <circle cx="40" cy="37" r="3" fill="currentColor" />
          </svg>
          <h3>{t('emptyTimelineTitle')}</h3>
          <p>{t('emptyTimelineText')}</p>
        </div>
      </div>
    )
  }

  const leadingTrack = tracks.find((track) => track.id === leadingTrackId)
  const leadingUnits = leadingTrack?.events.flatMap((event) => {
    const start = dateToTimelineUnit(event, 'start')
    const end = dateToTimelineUnit(event, 'end')
    return [start, end].filter((unit): unit is number => unit !== null)
  }) ?? []
  const leadingStart = leadingUnits.length ? Math.min(...leadingUnits) : 0
  const leadingEnd = leadingUnits.length ? Math.max(...leadingUnits) : 0
  const scale = leadingUnits.length
    ? { start: leadingStart, end: leadingEnd > leadingStart ? leadingEnd : leadingStart + 372 }
    : getTimelineScale(visibleTracks)
  const visibleEventCount = visibleTracks.reduce((total, track) => total + track.events.length, 0)
  const exportWidth = exportMode
    ? Math.min(3600, Math.max(1800, 900 + visibleEventCount * 40))
    : 900
  const renderedViewWidth = exportWidth
  const plotLeft = compactTimeline ? 72 : 140
  const plotWidth = exportMode ? exportWidth - 180 : 720
  function plotX(position: number) {
    return plotLeft + (position / 100) * plotWidth * zoom + pan
  }
  function unitAtPlotX(x: number) {
    const position = ((x - plotLeft - pan) / (plotWidth * zoom)) * 100
    return scale
      ? scale.start + (position / 100) * (scale.end - scale.start)
      : 0
  }
  function isVisibleRange(startUnit: number, endUnit = startUnit) {
    if (!scale) return false
    const viewportStart = unitAtPlotX(plotLeft)
    const viewportEnd = unitAtPlotX(plotLeft + plotWidth)
    const rangeStart = Math.min(startUnit, endUnit)
    const rangeEnd = Math.max(startUnit, endUnit)
    return rangeEnd >= viewportStart && rangeStart <= viewportEnd
  }

  const gridTicks: GridTick[] = []
  const monthTicks: MonthTick[] = []
  if (scale) {
    const visibleStartUnit = unitAtPlotX(plotLeft)
    const visibleEndUnit = unitAtPlotX(plotLeft + plotWidth)
    const span = Math.max(1, visibleEndUnit - visibleStartUnit)
    const years = span / 372

    if (years <= 30) {
      const monthStep = years <= 12 ? 1 : 2
      const startDate = unitToDate(Math.min(visibleStartUnit, visibleEndUnit))
      const endDate = unitToDate(Math.max(visibleStartUnit, visibleEndUnit))
      let previousMonthX = -Infinity
      for (let year = startDate.getUTCFullYear(); year <= endDate.getUTCFullYear(); year += 1) {
        for (let month = 1; month <= 12; month += monthStep) {
          const unit = year * 372 + month * 31 + 16
          if (unit < visibleStartUnit || unit > visibleEndUnit) continue
          const x = plotX(getTimelinePosition(unit, scale))
          if (x - previousMonthX < 22) continue
          monthTicks.push({ unit })
          previousMonthX = x
        }
      }
    }

    if (years >= 3) {
      const rawYearStep = Math.max(1, years / 9)
      const magnitude = 10 ** Math.floor(Math.log10(rawYearStep))
      const yearStep = [1, 2, 5, 10]
        .map((factor) => factor * magnitude)
        .find((step) => step >= rawYearStep) ?? magnitude * 10
      const firstYear = Math.ceil(visibleStartUnit / (372 * yearStep)) * yearStep
      for (let year = firstYear; year * 372 <= visibleEndUnit; year += yearStep) {
        const unit = year * 372 + 32
        gridTicks.push({ unit, label: String(year), major: true })
        if (yearStep >= 2) {
          gridTicks.push({
            unit: (year + yearStep / 2) * 372 + 32,
            label: '',
            major: false,
          })
        }
      }
    } else {
      const rawUnitStep = Math.max(1, span / 18)
      const unitStep = zoom >= 24
        ? [1, 2, 7].find((step) => step >= rawUnitStep) ?? 7
        : [1, 2, 7, 14, 31, 62, 93, 186, 372]
          .find((step) => step >= rawUnitStep) ?? 372
      let unit = Math.ceil(visibleStartUnit / unitStep) * unitStep
      for (; unit <= visibleEndUnit; unit += unitStep) {
        const date = unitToDate(unit)
        const major = unitStep >= 31
        gridTicks.push({
          unit,
          label: major
            ? `${monthNames[date.getUTCMonth()]} ${date.getUTCFullYear()}`
            : `${date.getUTCDate()} ${monthNames[date.getUTCMonth()]}`,
          major,
        })
      }
    }
  }

  let visibleGridTicks = gridTicks.filter((tick) => {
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
      const minimumMajorSpacing = zoom >= 8 ? 48 : zoom >= 2 ? 72 : zoom >= 1.5 ? 60 : 44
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
    const minimumSpacing = zoom >= 8 ? 24 : zoom >= 2 ? 30 : zoom >= 1.5 ? 38 : 44
    return x - previous >= minimumSpacing
  })

  if (visibleGridTicks.length === 0 && scale) {
    visibleGridTicks = [
      {
        unit: scale.start,
        label: String(unitToDate(scale.start).getUTCFullYear()),
        major: true,
      },
      {
        unit: scale.start,
        label: '',
        major: false,
      },
    ]
  }

  const axisTop = 48
  const axisTopExtension = 48
  const axisBottomExtension = 48

  const chronologicalSummary: ChronologicalSummaryItem[] = []
  for (const track of visibleTracks) {
    for (const event of track.events) {
      const startUnit = dateToTimelineUnit(event, 'start')
      if (startUnit === null) continue

      if ('endDate' in event && event.endDate !== undefined) {
        const endUnit = dateToTimelineUnit(event, 'end')
        if (endUnit === null) continue
        chronologicalSummary.push({ unit: startUnit, endUnit, event, track, kind: 'start' })
      } else {
        chronologicalSummary.push({ unit: startUnit, event, track, kind: 'point' })
      }
    }
  }
  chronologicalSummary.sort((left, right) =>
    left.unit - right.unit
    || left.track.sortOrder - right.track.sortOrder
    || left.event.title.localeCompare(right.event.title),
  )

  const { trackLayouts, svgHeight } = visibleTracks.reduce(
    (result, track) => {
      const occupiedRows: Array<Array<{ left: number; right: number }>> = []
      const rowByEvent = new Map<TimelineEvent, number>()

      if (scale) {
        const labels = track.events.flatMap((event) => {
          const startUnit = dateToTimelineUnit(event, 'start')
          if (startUnit === null) return []
          const startX = plotX(getTimelinePosition(startUnit, scale))
          let anchorX = startX
          let endUnit = startUnit
          if ('endDate' in event && event.endDate !== undefined) {
            const parsedEndUnit = dateToTimelineUnit(event, 'end')
            if (parsedEndUnit === null) return []
            endUnit = parsedEndUnit
            const endX = plotX(getTimelinePosition(endUnit, scale))
            anchorX = Math.min(startX, endX)
          }
          if (!isVisibleRange(startUnit, endUnit)) return []
          const placement = labelPlacement(anchorX, event, plotLeft + plotWidth)
          const labelLeft = placement.x
          return [{
            event,
            left: labelLeft,
            right: labelLeft + placement.width,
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

      const height = Math.max(112, 64 + occupiedRows.length * 36)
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
  const selectedVisibleEvent = visibleTracks
    .flatMap((track) => track.events)
    .find((event) => event.id === selectedEventId)
  const selectedUnit = selectedVisibleEvent ? dateToTimelineUnit(selectedVisibleEvent, 'start') : null
  const selectedX = selectedUnit !== null && scale && isVisibleRange(selectedUnit)
    ? plotX(getTimelinePosition(selectedUnit, scale))
    : null
  const nearbyEventIds = new Set<string>()
  if (selectedX !== null && scale) {
    const proximityPixels = 48
    for (const track of visibleTracks) {
      for (const event of track.events) {
        if (event.id === selectedEventId) continue
        const startUnit = dateToTimelineUnit(event, 'start')
        if (startUnit === null) continue
        const endUnit = 'endDate' in event && event.endDate !== undefined
          ? dateToTimelineUnit(event, 'end')
          : startUnit
        if (endUnit === null) continue
        const startX = plotX(getTimelinePosition(startUnit, scale))
        const endX = plotX(getTimelinePosition(endUnit, scale))
        const intervalLeft = Math.min(startX, endX)
        const intervalRight = Math.max(startX, endX)
        const distance = selectedX < intervalLeft
          ? intervalLeft - selectedX
          : selectedX > intervalRight
            ? selectedX - intervalRight
            : 0
        if (distance <= proximityPixels) nearbyEventIds.add(event.id)
      }
    }
  }

  return (
    <div className="timeline-lanes">
      {scale && (
        <div className="timeline-controls" aria-label={t('exportTimeline')}>
          <button
            type="button"
            className="timeline-pan-button"
            aria-label={t('timelineScrollEarlier')}
            title={t('timelineScrollEarlier')}
            onClick={() => {
              pendingPan.current = null
              setPan((value) => constrainPan(value + 180))
            }}
          >
            {'<'}
          </button>
          <button type="button" className="timeline-zoom-out" onClick={() => changeZoom(-1)}>
            {t('zoomOut')}
          </button>
          <button type="button" className="timeline-reset" onClick={() => { setZoom(1); setPan(0) }}>
            {t('resetView')}
          </button>
          <button type="button" className="timeline-zoom-in" onClick={() => changeZoom(1)}>
            {t('zoomIn')}
          </button>
          <button
            type="button"
            className="timeline-pan-button"
            aria-label={t('timelineScrollLater')}
            title={t('timelineScrollLater')}
            onClick={() => {
              pendingPan.current = null
              setPan((value) => constrainPan(value - 180))
            }}
          >
            {'>'}
          </button>
        </div>
      )}
      <div className="timeline-scroll">
      <svg
        className="timeline-svg"
        viewBox={`0 0 ${renderedViewWidth} ${renderedSvgHeight}`}
        role="img"
        aria-label={t('timelineAria')}
        onPointerDown={beginPan}
        onPointerMove={movePan}
        onPointerUp={endPan}
        onPointerCancel={endPan}
      >
        <title>{t('timelineAria')}</title>
        {visibleTracks.map((track, trackIndex) => (
          <rect
            key={`lane-background-${track.id}`}
            className="svg-lane-background"
            x="0"
            y={trackLayouts[trackIndex].top}
            width={renderedViewWidth}
            height={trackLayouts[trackIndex].height}
            fill={getTrackColor(track.color, trackIndex)}
          />
        ))}
        {scale && (
          <g className="svg-grid-major">
            <line
              x1={plotLeft}
              x2={plotLeft}
              y1={axisTop - axisTopExtension}
              y2={svgHeight + axisBottomExtension}
              className="svg-grid-line-major"
            />
          </g>
        )}
        <defs>
          {visibleTracks.map((track, trackIndex) => {
            const trackColor = getTrackColor(track.color, trackIndex)
            return (
              <g key={track.id}>
                <marker
                  id={`axis-arrow-${trackIndex}`}
                  markerWidth="8"
                  markerHeight="8"
                  refX="7"
                  refY="4"
                  orient="auto"
                  markerUnits="strokeWidth"
                >
                  <path d="M 0 0 L 8 4 L 0 8 z" fill={trackColor} />
                </marker>
                <radialGradient id={`approximate-point-${trackIndex}`}>
                  <stop offset="0%" stopColor={trackColor} stopOpacity="0.96" />
                  <stop offset="42%" stopColor={trackColor} stopOpacity="0.82" />
                  <stop offset="72%" stopColor={trackColor} stopOpacity="0.38" />
                  <stop offset="100%" stopColor={trackColor} stopOpacity="0" />
                </radialGradient>
              </g>
            )
          })}
        </defs>
        {visibleGridTicks.map((tick) => {
          const x = plotX(getTimelinePosition(tick.unit, scale as NonNullable<typeof scale>))
          return (
            <g className={tick.major ? 'svg-grid-major' : 'svg-grid-minor'} key={`${tick.major}-${tick.unit}`}>
              <line
                x1={x}
                x2={x}
                y1={axisTop - axisTopExtension}
                y2={svgHeight + axisBottomExtension}
                className={tick.major ? 'svg-grid-line-major' : 'svg-grid-line-minor'}
              />
              {tick.label && (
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
        {monthTicks.map((tick) => {
          const x = plotX(getTimelinePosition(tick.unit, scale as NonNullable<typeof scale>))
          if (x < plotLeft - 1 || x > plotLeft + plotWidth + 1) return null
          return (
            <line
              key={`month-${tick.unit}`}
              className="svg-grid-line-month"
              x1={x}
              x2={x}
              y1={axisTop - axisTopExtension}
              y2={svgHeight + axisBottomExtension}
            />
          )
        })}
        {selectedX !== null && (
          <line
            className="svg-selection-guide"
            x1={selectedX}
            x2={selectedX}
            y1={axisTop}
            y2={svgHeight}
            aria-hidden="true"
          />
        )}
        {visibleTracks.map((track, trackIndex) => {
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
                x={compactTimeline ? 8 : 16}
                y={laneY + 5}
                fontFamily={fontFamily}
                fontWeight={fontWeight}
                fontStyle={fontStyle}
              >
                {compactTimeline && track.title.length > 16
                  ? `${track.title.slice(0, 14).trimEnd()}…`
                  : track.title}
              </text>
              <line
                className="svg-lane-line"
                x1={plotLeft}
                x2={plotLeft + plotWidth}
                y1={laneY}
                y2={laneY}
                stroke={trackColor}
                markerEnd={`url(#axis-arrow-${trackIndex})`}
              />
              {scale && track.events.map((event) => {
                const startUnit = dateToTimelineUnit(event, 'start')
                if (startUnit === null) return null
                const endUnit = 'endDate' in event && event.endDate !== undefined
                  ? dateToTimelineUnit(event, 'end')
                  : startUnit
                if (endUnit === null) return null
                const eventVisible = isVisibleRange(startUnit, endUnit)
                const startPosition = getTimelinePosition(startUnit, scale)
                const startX = plotX(startPosition)
                const labelY = eventLabelY(trackLayout.rowByEvent.get(event) ?? 0, laneY)
                const pointPlacement = labelPlacement(startX, event, plotLeft + plotWidth)
                const pointLeaderX = pointPlacement.leftFacing
                  ? pointPlacement.x + pointPlacement.width
                  : pointPlacement.x
                if ('endDate' in event && event.endDate !== undefined) {
                  const endPosition = getTimelinePosition(endUnit, scale)
                  const endX = plotX(endPosition)
                  const periodLeft = Math.min(startX, endX)
                  const periodRight = Math.max(startX, endX)
                  const periodPlacement = labelPlacement(periodLeft, event, plotLeft + plotWidth)
                  const periodLabelX = periodPlacement.x
                  const periodLeaderX = periodPlacement.leftFacing
                    ? periodLabelX + periodPlacement.width
                    : periodLabelX
                  return (
                    <g
                      key={event.id}
                      data-editing={editingEventId === event.id ? 'true' : 'false'}
                      data-selected={selectedEventId === event.id ? 'true' : 'false'}
                      data-nearby={nearbyEventIds.has(event.id) ? 'true' : 'false'}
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
                        x={periodLeft}
                        y={laneY - 14}
                        width={Math.max(8, periodRight - periodLeft)}
                        height="28"
                        rx="4"
                        fill={trackColor}
                        fillOpacity="0.34"
                        stroke={trackColor}
                        strokeOpacity="0.7"
                      />
                      {eventVisible && (
                        <>
                          <polyline
                            className="svg-event-leader"
                            points={`${periodLeft},${laneY} ${periodLeft},${labelY} ${periodLeaderX},${labelY}`}
                            fill="none"
                            stroke={trackColor}
                          />
                          <text
                            className="svg-event-label"
                            x={periodLabelX}
                            y={labelY}
                            fontFamily={fontFamily}
                            fontWeight={fontWeight}
                            fontStyle={fontStyle}
                          >
                            <tspan x={periodLabelX} dy="0">{eventLabelTitle(event)}</tspan>
                            <tspan
                              className="svg-event-date"
                              x={periodLabelX}
                              dy="11"
                            >
                              {eventLabelDate(event)}
                            </tspan>
                          </text>
                        </>
                      )}
                    </g>
                  )
                }
                return (
                  <g
                    key={event.id}
                    data-editing={editingEventId === event.id ? 'true' : 'false'}
                    data-selected={selectedEventId === event.id ? 'true' : 'false'}
                    data-nearby={nearbyEventIds.has(event.id) ? 'true' : 'false'}
                    role="button"
                    tabIndex={0}
                    aria-label={`${event.title}, ${event.startDatePrecision === 'day' ? 'point event' : 'approximate point event'}, ${eventDateLabel(event)}`}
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
                    {event.startDatePrecision === 'day' ? (
                      <circle className="svg-point svg-point-exact" cx={startX} cy={laneY} r="7" fill={trackColor} />
                    ) : (
                      <>
                        <circle
                          className="svg-point svg-point-approximate"
                          cx={startX}
                          cy={laneY}
                          r={event.startDatePrecision === 'year' ? 18 : 15}
                          fill={`url(#approximate-point-${trackIndex})`}
                          stroke="none"
                        />
                        <circle cx={startX} cy={laneY} r="4" fill={trackColor} />
                      </>
                    )}
                    {eventVisible && (
                      <>
                        <polyline
                          className="svg-event-leader"
                          points={`${startX},${laneY} ${startX},${labelY} ${pointLeaderX},${labelY}`}
                          fill="none"
                          stroke={trackColor}
                        />
                        <text
                          className="svg-event-label"
                          x={pointPlacement.x}
                          y={labelY}
                          fontFamily={fontFamily}
                          fontWeight={fontWeight}
                          fontStyle={fontStyle}
                        >
                          <tspan x={pointPlacement.x} dy="0">{eventLabelTitle(event)}</tspan>
                          <tspan className="svg-event-date" x={pointPlacement.x} dy="11">
                            {eventLabelDate(event)}
                          </tspan>
                        </text>
                      </>
                    )}
                  </g>
                )
              })}
            </g>
          )
        })}
      </svg>
      </div>
      {selectedEvent && (
        <div className="timeline-details" role="status" aria-live="polite">
          <strong>{selectedEvent.title}</strong>
          {selectedTrack && <span>{t('summaryTrack')}: {selectedTrack.title}</span>}
          <span>{eventDateLabel(selectedEvent)}</span>
          <span>{t('selectionGuideHint')}</span>
          {selectedEvent.description && <p>{selectedEvent.description}</p>}
          {selectedEvent.category && <span>{t('category')}: {selectedEvent.category}</span>}
          {selectedEvent.sources.map((source, index) => (
            <span key={`${source.citation}-${index}`}>
              {t('source')}: {source.url ? (
                <a
                  className="timeline-source-link"
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  {source.citation} — {t('openSource')}
                </a>
              ) : source.citation}
            </span>
          ))}
          {selectedEvent.id.startsWith('showcase-') && (
            <button type="button" onClick={downloadCorrectionProposal}>
              {t('correctionProposal')}
            </button>
          )}
          <button type="button" onClick={() => setSelectedEventId(null)}>
            {t('clearSelection')}
          </button>
        </div>
      )}
      <div className="timeline-legend" role="note" aria-label={t('timelineAria')}>
        <span className="legend-key">
          <span className="legend-exact-point" aria-hidden="true" />
          {t('exactDate')}
        </span>
        <span className="legend-key">
          <span className="legend-approximate-point" aria-hidden="true" />
          {t('approximateDate')}
        </span>
        <span className="legend-key">
          <span className="legend-period" aria-hidden="true" />
          {t('dateRange')}
        </span>
        <span className="legend-key">
          <span className="legend-arrow" aria-hidden="true" />
          {t('timeDirection')}
        </span>
      </div>
      {categories.length > 0 && (
        <fieldset className="timeline-category-filters" aria-label={t('eventCategories')}>
          <legend>{t('eventCategories')}</legend>
          {categories.map((category) => (
            <label key={category}>
              <input
                type="checkbox"
                checked={!hiddenCategories.includes(category)}
                onChange={(event) => {
                  const checked = event.target.checked
                  setHiddenCategories((hidden) =>
                    checked
                      ? hidden.filter((item) => item !== category)
                      : [...hidden, category],
                  )
                }}
              />
              {category}
            </label>
          ))}
        </fieldset>
      )}
      {chronologicalSummary.length > 0 && (
        <section className="timeline-summary" aria-labelledby="timeline-summary-heading">
          <h3 id="timeline-summary-heading">{t('chronologicalSummary')}</h3>
          <div className="timeline-summary-header" aria-hidden="true">
            <span>{t('summaryDate')}</span>
            <span>{t('summaryTrack')}</span>
            <span>{t('summaryEvent')}</span>
          </div>
          <ol>
            {chronologicalSummary.map((item) => (
              <li key={`${item.event.id}-${item.kind}`}>
                <button type="button" onClick={() => setSelectedEventId(item.event.id)}>
                  <span className="timeline-summary-date">{item.event.startDate}</span>
                  <span className="timeline-summary-track">
                    <span
                      className="timeline-summary-track-color"
                      style={{ backgroundColor: getTrackColor(item.track.color, visibleTracks.indexOf(item.track)) }}
                      aria-hidden="true"
                    />
                    {item.track.title}
                  </span>
                  <span className="timeline-summary-copy">
                    <strong>{item.event.title}</strong>
                    {item.endUnit !== undefined && 'endDate' in item.event && item.event.endDate !== undefined && (
                      <small>
                        {t('endDate')} · {item.event.endDate}
                      </small>
                    )}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      )}
    </div>
  )
}
