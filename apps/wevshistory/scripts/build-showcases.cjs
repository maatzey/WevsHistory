const fs = require('node:fs')
const path = require('node:path')
const Papa = require('papaparse')

const appRoot = path.resolve(__dirname, '..')
const dataDirectory = path.join(appRoot, 'src', 'data')
const csvDirectory = path.join(appRoot, 'showcases', 'csv')
const outputFile = path.join(dataDirectory, 'showcases.generated.json')

const legacyFiles = [
  'showcase-discoveries.json',
  'showcase-music-art.json',
  'showcase-buildings.json',
  'showcase-world-wars.json',
]

const requiredColumns = [
  'showcaseId',
  'projectTitle',
  'trackId',
  'trackTitle',
  'eventId',
  'eventTitle',
  'eventStartDate',
  'eventStartDatePrecision',
]

function text(row, key, fallback = '') {
  const value = row[key]
  return typeof value === 'string' ? value.trim() : fallback
}

function booleanValue(row, key, fallback) {
  const value = text(row, key).toLowerCase()
  if (value === 'true') return true
  if (value === 'false') return false
  return fallback
}

function integerValue(row, key, fallback) {
  const value = text(row, key)
  if (!value) return fallback
  const parsed = Number.parseInt(value, 10)
  return Number.isInteger(parsed) ? parsed : fallback
}

function localizeProjectRow(row) {
  const showcaseId = text(row, 'showcaseId')
  const projectId = text(row, 'projectId') || showcaseId
  const createdAt = text(row, 'projectCreatedAt') || new Date().toISOString()
  const updatedAt = text(row, 'projectUpdatedAt') || createdAt

  return {
    datasetVersion: text(row, 'datasetVersion') || `${showcaseId}-1`,
    reviewDate: text(row, 'reviewDate') || '',
    topic: text(row, 'topic') || text(row, 'projectTitle'),
    topicPl: text(row, 'topicPl') || text(row, 'projectTitlePl') || text(row, 'topic') || text(row, 'projectTitle'),
    topicEn: text(row, 'topicEn') || text(row, 'projectTitleEn') || text(row, 'topic') || text(row, 'projectTitle'),
    period: text(row, 'period'),
    periodPl: text(row, 'periodPl') || text(row, 'period'),
    periodEn: text(row, 'periodEn') || text(row, 'period'),
    scope: text(row, 'scope'),
    scopePl: text(row, 'scopePl') || text(row, 'scope'),
    scopeEn: text(row, 'scopeEn') || text(row, 'scope'),
    license: text(row, 'license'),
    project: {
      id: projectId,
      title: text(row, 'projectTitle'),
      titlePl: text(row, 'projectTitlePl') || text(row, 'projectTitle'),
      titleEn: text(row, 'projectTitleEn') || text(row, 'projectTitle'),
      createdAt,
      updatedAt,
      tracks: [],
    },
  }
}

function parseCsvShowcase(filePath) {
  const csvText = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '')
  const parsed = Papa.parse(csvText, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  })
  if (parsed.errors.length) {
    throw new Error(`${path.basename(filePath)}: ${parsed.errors.map((error) => error.message).join('; ')}`)
  }

  const rows = parsed.data
  if (!rows.length) {
    throw new Error(`${path.basename(filePath)}: the CSV has no event rows`)
  }

  const missing = []
  for (const column of requiredColumns) {
    if (!parsed.meta.fields?.includes(column)) missing.push(column)
  }
  if (missing.length) {
    throw new Error(`${path.basename(filePath)}: missing required columns: ${missing.join(', ')}`)
  }

  const firstRow = rows[0]
  const showcase = localizeProjectRow(firstRow)
  const tracks = new Map()
  const media = []

  rows.forEach((row, index) => {
    const rowNumber = index + 2
    const trackId = text(row, 'trackId')
    const eventId = text(row, 'eventId')
    const eventTitle = text(row, 'eventTitle')
    const startDate = text(row, 'eventStartDate')
    const precision = text(row, 'eventStartDatePrecision').toLowerCase()

    if (!trackId || !eventId || !eventTitle || !startDate) {
      throw new Error(`${path.basename(filePath)} row ${rowNumber}: trackId, eventId, eventTitle and eventStartDate are required`)
    }
    if (!['year', 'month', 'day'].includes(precision)) {
      throw new Error(`${path.basename(filePath)} row ${rowNumber}: eventStartDatePrecision must be year, month or day`)
    }

    if (!tracks.has(trackId)) {
      tracks.set(trackId, {
        id: trackId,
        title: text(row, 'trackTitle') || trackId,
        titlePl: text(row, 'trackTitlePl') || text(row, 'trackTitle') || trackId,
        titleEn: text(row, 'trackTitleEn') || text(row, 'trackTitle') || trackId,
        sortOrder: integerValue(row, 'trackSortOrder', tracks.size),
        color: text(row, 'trackColor') || undefined,
        fontFamily: text(row, 'trackFontFamily') || undefined,
        bold: booleanValue(row, 'trackBold', undefined),
        italic: booleanValue(row, 'trackItalic', undefined),
        events: [],
      })
    }

    const eventMediaIds = text(row, 'mediaIds')
      .split('|')
      .map((id) => id.trim())
      .filter(Boolean)
    const mediaId = text(row, 'mediaId')
    if (mediaId) {
      const mediaUrl = text(row, 'mediaUrl')
      if (!mediaUrl) {
        throw new Error(`${path.basename(filePath)} row ${rowNumber}: mediaUrl is required when mediaId is set`)
      }
      eventMediaIds.push(mediaId)
      media.push({
        id: mediaId,
        type: 'remote',
        filename: text(row, 'mediaFilename') || undefined,
        mimeType: text(row, 'mediaMimeType') || 'image/jpeg',
        url: mediaUrl,
        caption: text(row, 'mediaCaption') || undefined,
        captionPl: text(row, 'mediaCaptionPl') || text(row, 'mediaCaption') || undefined,
        captionEn: text(row, 'mediaCaptionEn') || text(row, 'mediaCaption') || undefined,
        author: text(row, 'mediaAuthor') || undefined,
        credit: text(row, 'mediaCredit') || text(row, 'mediaAuthor') || undefined,
        license: text(row, 'mediaLicense') || undefined,
        sourcePageUrl: text(row, 'mediaSourcePageUrl') || undefined,
        sortOrder: integerValue(row, 'mediaSortOrder', 0),
        isPrimary: booleanValue(row, 'mediaIsPrimary', true),
      })
    }

    const event = {
      id: eventId,
      trackId,
      title: eventTitle,
      titlePl: text(row, 'eventTitlePl') || eventTitle,
      titleEn: text(row, 'eventTitleEn') || eventTitle,
      description: text(row, 'eventDescription') || undefined,
      descriptionPl: text(row, 'eventDescriptionPl') || text(row, 'eventDescription') || undefined,
      descriptionEn: text(row, 'eventDescriptionEn') || text(row, 'eventDescription') || undefined,
      category: text(row, 'eventCategory') || undefined,
      categoryPl: text(row, 'eventCategoryPl') || text(row, 'eventCategory') || undefined,
      categoryEn: text(row, 'eventCategoryEn') || text(row, 'eventCategory') || undefined,
      sources: [],
      startDate,
      startDatePrecision: precision,
      mediaIds: eventMediaIds.length ? eventMediaIds : undefined,
    }

    const endDate = text(row, 'eventEndDate')
    if (endDate) {
      const endPrecision = text(row, 'eventEndDatePrecision').toLowerCase()
      if (!['year', 'month', 'day'].includes(endPrecision)) {
        throw new Error(`${path.basename(filePath)} row ${rowNumber}: eventEndDatePrecision must be year, month or day`)
      }
      event.endDate = endDate
      event.endDatePrecision = endPrecision
    }

    const citation = text(row, 'eventSourceCitation')
    if (citation) {
      event.sources.push({
        citation,
        url: text(row, 'eventSourceUrl') || undefined,
        license: text(row, 'eventSourceLicense') || undefined,
      })
    }

    const trackEvents = tracks.get(trackId).events
    const existingEvent = trackEvents.find((item) => item.id === eventId)
    if (existingEvent) {
      existingEvent.mediaIds = Array.from(new Set([
        ...(existingEvent.mediaIds || []),
        ...(event.mediaIds || []),
      ]))
    } else {
      trackEvents.push(event)
    }
  })

  showcase.project.tracks = Array.from(tracks.values())
  if (media.length) showcase.media = media
  return showcase
}

function validateShowcases(showcases) {
  const ids = new Set()
  for (const showcase of showcases) {
    const projectId = showcase.project.id
    if (ids.has(projectId)) {
      throw new Error(`Duplicate showcase projectId: ${projectId}`)
    }
    ids.add(projectId)
    if (!showcase.project.tracks.length) {
      throw new Error(`Showcase ${projectId} has no tracks`)
    }
  }
}

fs.mkdirSync(csvDirectory, { recursive: true })

const showcases = legacyFiles
  .filter((fileName) => fs.existsSync(path.join(dataDirectory, fileName)))
  .map((fileName) => JSON.parse(fs.readFileSync(path.join(dataDirectory, fileName), 'utf8')))

const csvFiles = fs.readdirSync(csvDirectory)
  .filter((fileName) => fileName.toLowerCase().endsWith('.csv') && !fileName.startsWith('_'))
  .sort((left, right) => left.localeCompare(right))

for (const fileName of csvFiles) {
  const csvShowcase = parseCsvShowcase(path.join(csvDirectory, fileName))
  const projectId = csvShowcase.project.id
  const existingIndex = showcases.findIndex((showcase) => showcase.project.id === projectId)
  if (existingIndex >= 0) {
    showcases[existingIndex] = csvShowcase
  } else {
    showcases.push(csvShowcase)
  }
}

validateShowcases(showcases)
fs.writeFileSync(outputFile, `${JSON.stringify(showcases, null, 2)}\n`)
console.log(`Built ${showcases.length} showcase timetracks (${csvFiles.length} CSV files).`)
