import discoveries from '../data/showcase-discoveries.json'
import musicArt from '../data/showcase-music-art.json'
import buildings from '../data/showcase-buildings.json'
import worldWars from '../data/showcase-world-wars.json'
import { useI18n } from '../i18n'

const showcases = [discoveries, musicArt, buildings, worldWars]

interface StartScreenProps {
  onOpenExample: (showcaseId?: string) => void
  onCopyExample: (showcaseId?: string) => void
  onCreateBlank: () => void
}

export function StartScreen({
  onOpenExample,
  onCopyExample,
  onCreateBlank,
}: StartScreenProps) {
  const { t, language } = useI18n()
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

  return (
    <section className="start-screen" aria-labelledby="start-heading">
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
      <p className="showcase-section-label">{t('pickTimetrack')}</p>
      <div className="showcase-grid">
        {showcases.map((showcase, index) => {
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
                onClick={() => index === 0 ? onOpenExample() : onOpenExample(localizedShowcase.project.id)}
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
    </section>
  )
}
