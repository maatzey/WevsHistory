import { describe, expect, it } from 'vitest'
import { CSV_COLUMNS, DATA_FORMAT_VERSION } from './dataSchema'
import discoveriesData from '../data/showcase-discoveries.json'
import musicArtData from '../data/showcase-music-art.json'
import polandData from '../data/showcase-buildings.json'
import worldWarsData from '../data/showcase-world-wars.json'
import generatedShowcases from '../data/showcases.generated.json'

describe('data schema', () => {
  it('keeps generated showcases translated and excludes the inventions showcase', () => {
    expect(generatedShowcases.some((showcase) =>
      showcase.project.id === 'showcase-inventions',
    )).toBe(false)

    for (const showcase of generatedShowcases) {
      expect(showcase.topicPl).toBeTruthy()
      expect(showcase.topicEn).toBeTruthy()
      expect(showcase.periodPl).toBeTruthy()
      expect(showcase.periodEn).toBeTruthy()
      expect(showcase.scopePl).toBeTruthy()
      expect(showcase.scopeEn).toBeTruthy()
      expect(showcase.project.titlePl).toBeTruthy()
      expect(showcase.project.titleEn).toBeTruthy()

      for (const track of showcase.project.tracks) {
        expect(track.titlePl).toBeTruthy()
        expect(track.titleEn).toBeTruthy()
        for (const event of track.events) {
          expect(event.titlePl).toBeTruthy()
          expect(event.titleEn).toBeTruthy()
          expect(event.descriptionPl).toBeTruthy()
          expect(event.descriptionEn).toBeTruthy()
          expect(event.categoryPl).toBeTruthy()
          expect(event.categoryEn).toBeTruthy()
        }
      }
    }
  })

  it('uses a stable, unique CSV header list for format version 1', () => {
    expect(DATA_FORMAT_VERSION).toBe(1)
    expect(new Set(CSV_COLUMNS).size).toBe(CSV_COLUMNS.length)
    expect(CSV_COLUMNS).toContain('eventStartDatePrecision')
    expect(CSV_COLUMNS).toContain('eventEndDatePrecision')
    expect(CSV_COLUMNS).toContain('trackColor')
    expect(CSV_COLUMNS).toContain('trackFontFamily')
    expect(CSV_COLUMNS).toContain('trackBold')
    expect(CSV_COLUMNS).toContain('trackItalic')
    expect(CSV_COLUMNS).not.toContain('schemaVersion')
    expect(CSV_COLUMNS).not.toContain('projectId')
    expect(CSV_COLUMNS).not.toContain('projectDescription')
    expect(CSV_COLUMNS).not.toContain('trackDescription')
    expect(CSV_COLUMNS).not.toContain('trackSubjectType')
    expect(CSV_COLUMNS).not.toContain('eventSourceLicense')
  })

  it('keeps reviewed showcase photographs resolvable and improves media coverage', () => {
    const showcases = [
      discoveriesData,
      musicArtData,
      polandData,
      worldWarsData,
    ]
    let totalAssets = 0
    let eventsWithMedia = 0

    for (const showcase of showcases) {
      const media = new Set(
        ('media' in showcase ? showcase.media : []).map((asset) => asset.id),
      )
      const events = showcase.project.tracks.flatMap((track) => track.events)
      eventsWithMedia += events.filter((event) => {
        const mediaIds = (event as typeof event & { mediaIds?: string[] }).mediaIds
        return (mediaIds?.length ?? 0) > 0
      }).length
      totalAssets += media.size

      for (const event of events) {
        const mediaIds = (event as typeof event & { mediaIds?: string[] }).mediaIds ?? []
        for (const mediaId of mediaIds) {
          expect(media.has(mediaId), `${showcase.project.id}: missing media ${mediaId}`).toBe(true)
        }
      }
    }

    expect(totalAssets).toBeGreaterThanOrEqual(20)
    expect(eventsWithMedia).toBeGreaterThanOrEqual(20)
  })
})
