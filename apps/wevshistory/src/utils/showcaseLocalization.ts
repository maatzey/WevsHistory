import type { ComparisonProject } from '../types/project'
import type { Track } from '../types/track'
import type { TimelineEvent } from '../types/event'
import type { Language } from '../i18n'

interface LocalizedFields {
  titlePl?: string
  titleEn?: string
  descriptionPl?: string
  descriptionEn?: string
  categoryPl?: string
  categoryEn?: string
}

function localizedValue(
  language: Language,
  values: LocalizedFields,
  fallback: string,
): string {
  return language === 'pl'
    ? values.titlePl ?? fallback
    : values.titleEn ?? fallback
}

function localizeEvent(event: TimelineEvent, language: Language): TimelineEvent {
  const fields = event as TimelineEvent & LocalizedFields
  return {
    ...event,
    title: localizedValue(language, fields, event.title),
    description: language === 'pl'
      ? fields.descriptionPl ?? event.description
      : fields.descriptionEn ?? event.description,
    category: language === 'pl'
      ? fields.categoryPl ?? event.category
      : fields.categoryEn ?? event.category,
  }
}

export function localizeTrack(track: Track, language: Language): Track {
  const fields = track as Track & LocalizedFields
  return {
    ...track,
    title: localizedValue(language, fields, track.title),
    events: track.events.map((event) => localizeEvent(event, language)),
  }
}

export function localizeProject(
  project: ComparisonProject,
  language: Language,
): ComparisonProject {
  const fields = project as ComparisonProject & LocalizedFields
  return {
    ...project,
    title: localizedValue(language, fields, project.title),
    tracks: project.tracks.map((track) => localizeTrack(track, language)),
  }
}
