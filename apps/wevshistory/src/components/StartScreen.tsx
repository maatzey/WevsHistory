import { useState } from 'react'
import showcaseData from '../data/showcases.generated.json'
import { useI18n } from '../i18n'
import type { ComparisonProject } from '../types/project'

const showcases = showcaseData

interface StartScreenProps {
  onOpenExample: (showcaseId?: string) => void
  onCopyExample: (showcaseId?: string) => void
  onCreateBlank: () => void
  localProjects?: ComparisonProject[]
  onResumeProject?: (project: ComparisonProject) => void
}

export function StartScreen({
  onOpenExample,
  onCopyExample,
  onCreateBlank,
  localProjects = [],
  onResumeProject,
}: StartScreenProps) {
  const { t, language } = useI18n()
  const [showcaseSearch, setShowcaseSearch] = useState('')
  const showcaseLabels: Record<string, { topic: string; period: string; scope: string }> = {
    'showcase-discoveries': {
      topic: language === 'pl' ? 'Odkrycia' : 'Discoveries',
      period: language === 'pl' ? 'ok. 250 p.n.e.–dziś' : 'c. 250 BCE-present',
      scope: language === 'pl'
        ? 'Największe odkrycia naukowe, medyczne, chemiczne i technologiczne.'
        : 'Major scientific, medical, chemical and technological breakthroughs across human history.',
    },
    'showcase-music-art': {
      topic: language === 'pl' ? 'Muzyka i sztuka' : 'Music and art',
      period: language === 'pl' ? 'ok. 1400–dziś' : 'c. 1400-present',
      scope: language === 'pl'
        ? 'Szeroki zestaw nurtów wizualnych, muzycznych i literackich.'
        : 'A broad starting line across visual art, classical music and popular culture.',
    },
    'showcase-poland-modern': {
      topic: language === 'pl' ? 'Nowoczesna historia Polski' : 'Modern history of Poland',
      period: language === 'pl' ? '1918–dziś' : '1918-present',
      scope: language === 'pl'
        ? 'Przegląd najważniejszych wydarzeń politycznych, społecznych, gospodarczych i militarnych Polski od odzyskania niepodległości.'
        : 'A review of major political, social, economic and military events in Poland from independence to the present.',
    },
    'showcase-world-wars': {
      topic: language === 'pl' ? 'Wojny światowe' : 'World wars',
      period: '1914–1945',
      scope: language === 'pl'
        ? 'Kluczowe punkty polityczne i militarne obu wojen światowych.'
        : 'Key military and political turning points of both world wars.',
    },
  }

  const normalizedSearch = showcaseSearch.trim().toLocaleLowerCase()
  const filteredShowcases = normalizedSearch
    ? showcases.filter((showcase) => {
        const localizedShowcase = showcase as typeof showcase & {
          topicPl?: string
          topicEn?: string
          periodPl?: string
          periodEn?: string
          scopePl?: string
          scopeEn?: string
        }
        const searchable = [
          localizedShowcase.topic,
          localizedShowcase.topicPl,
          localizedShowcase.topicEn,
          localizedShowcase.period,
          localizedShowcase.periodPl,
          localizedShowcase.periodEn,
          localizedShowcase.scope,
          localizedShowcase.scopePl,
          localizedShowcase.scopeEn,
          ...localizedShowcase.project.tracks.map((track) => [
            track.title,
            (track as typeof track & { titlePl?: string }).titlePl,
            (track as typeof track & { titleEn?: string }).titleEn,
          ].join(' ')),
        ].filter(Boolean).join(' ').toLocaleLowerCase()
        return searchable.includes(normalizedSearch)
      })
    : showcases

  return (
    <section className="start-screen" aria-labelledby="start-heading">
      <div className="start-wrap">
      <div className="start-heading">
        <p className="eyebrow">{t('readyToCompare')}</p>
        <h1 id="start-heading">{t('startTitle')}</h1>
        <p className="start-description">{t('startDescription')}</p>
      </div>
      <img
        className="start-brand-art"
        src={`${import.meta.env.BASE_URL}wevshistory-logo.png`}
        alt=""
      />
      <div className="start-actions start-actions--project">
        <button type="button" className="primary-action" onClick={onCreateBlank}>
          {t('createOwnHistory')}
        </button>
      </div>
      {localProjects.length > 0 && (
        <section className="local-projects" aria-labelledby="local-projects-heading">
          <p className="showcase-section-label" id="local-projects-heading">
            {t('localProjects')}
          </p>
          <div className="local-project-grid">
            {localProjects.map((project) => {
              const eventCount = project.tracks.reduce(
                (total, track) => total + track.events.length,
                0,
              )
              return (
                <article className="local-project-card" key={project.id}>
                  <div>
                    <p className="showcase-index">{project.tracks.length} {t('tracks')}</p>
                    <h2>{project.title || t('untitledComparison')}</h2>
                    <p>{t('eventsCount', { count: eventCount })}</p>
                  </div>
                  <button type="button" onClick={() => onResumeProject?.(project)}>
                    {t('continueComparison')}
                  </button>
                </article>
              )
            })}
          </div>
        </section>
      )}
      <p className="showcase-section-label">{t('pickTimetrack')}</p>
      <div className="timetrack-statistics" aria-label={t('timetrackStatistics')}>
        <div>
          <strong>{showcases.length}</strong>
          <span>{t('statTimetracks')}</span>
        </div>
        <div>
          <strong>{showcases.reduce((total, showcase) => total + showcase.project.tracks.length, 0)}</strong>
          <span>{t('statTracks')}</span>
        </div>
        <div>
          <strong>{showcases.reduce((total, showcase) =>
            total + showcase.project.tracks.reduce(
              (trackTotal, track) => trackTotal + track.events.length,
              0,
            ), 0)}</strong>
          <span>{t('statEvents')}</span>
        </div>
      </div>
      <label className="showcase-search">
        <span>{t('searchTimetracks')}</span>
        <input
          type="search"
          value={showcaseSearch}
          onChange={(event) => setShowcaseSearch(event.target.value)}
          placeholder={t('searchTimetracksPlaceholder')}
        />
      </label>
      {filteredShowcases.length === 0 ? (
        <p className="showcase-empty">{t('noTimetracksFound')}</p>
      ) : (
      <div className="showcase-grid">
        {filteredShowcases.map((showcase, index) => {
          const localizedShowcase = showcase as typeof showcase & {
            topicPl?: string
            topicEn?: string
            periodPl?: string
            periodEn?: string
          }
          return (
          <article
            className="showcase-card"
            key={localizedShowcase.project.id}
          >
            <svg className="showcase-card-preview" viewBox="0 0 180 54" role="img" aria-label={t('timelinePreview')}>
              <line x1="12" y1="27" x2="168" y2="27" />
              <circle cx="42" cy="27" r="4" />
              <circle cx="96" cy="27" r="4" />
              <circle cx="146" cy="27" r="4" />
              <path d="M42 23v-10M96 31v10M146 23v-10" />
            </svg>
            <div>
              <p className="showcase-index">{String(index + 1).padStart(2, '0')}</p>
              <h2>{language === 'pl'
                ? localizedShowcase.topicPl ?? showcaseLabels[localizedShowcase.project.id]?.topic ?? localizedShowcase.topic
                : localizedShowcase.topicEn ?? showcaseLabels[localizedShowcase.project.id]?.topic ?? localizedShowcase.topic}</h2>
            </div>
            <dl>
              <div><dt>{t('period')}</dt><dd>{language === 'pl'
                ? localizedShowcase.periodPl ?? showcaseLabels[localizedShowcase.project.id]?.period ?? localizedShowcase.period
                : localizedShowcase.periodEn ?? showcaseLabels[localizedShowcase.project.id]?.period ?? localizedShowcase.period}</dd></div>
              <div><dt>{t('lines')}</dt><dd>{t('readyTracks', { count: localizedShowcase.project.tracks.length })}</dd></div>
            </dl>
            <div className="start-actions">
              <button
                type="button"
                className="read-only-action"
                onClick={() => onOpenExample(localizedShowcase.project.id)}
              >
                {t('openReadOnly')}
              </button>
              <button type="button" className="copy-action" onClick={() => onCopyExample(localizedShowcase.project.id)}>
                {t('makeEditableCopy')}
              </button>
            </div>
          </article>
          )
        })}
      </div>
      )}
      </div>
    </section>
  )
}
