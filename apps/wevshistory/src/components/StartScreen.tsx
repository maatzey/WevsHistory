import inventions from '../data/showcase-tracks.json'
import musicArt from '../data/showcase-music-art.json'
import buildings from '../data/showcase-buildings.json'
import worldWars from '../data/showcase-world-wars.json'
import { useI18n } from '../i18n'

const showcases = [inventions, musicArt, buildings, worldWars]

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
    'showcase-inventions': {
      topic: language === 'pl' ? 'Wynalazki' : 'Inventions',
      period: language === 'pl' ? 'ok. 3000 p.n.e.–dziś' : 'c. 3000 BCE-present',
      scope: language === 'pl'
        ? 'Początkowy zestaw kamieni milowych w zakresie pisma, mechaniki, energii, transportu i informatyki.'
        : 'A starting set of milestones in writing, mechanics, energy, transport and computing.',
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
      <div className="start-actions start-actions--project">
        <button type="button" className="primary-action" onClick={onCreateBlank}>
          {t('createOwnHistory')}
        </button>
      </div>
      <p className="showcase-section-label">{t('reviewedComparisons')}</p>
      <div className="showcase-grid">
        {showcases.map((showcase, index) => (
          <article
            className={`showcase-card${index === 0 ? ' showcase-card--featured' : ''}`}
            key={showcase.project.id}
          >
            <div>
              <p className="showcase-index">
                {index === 0 ? 'FEATURED · ' : ''}{String(index + 1).padStart(2, '0')}
              </p>
              <h2>{showcaseLabels[showcase.project.id]?.topic ?? showcase.topic}</h2>
              <p className="showcase-scope">{showcaseLabels[showcase.project.id]?.scope ?? showcase.scope}</p>
            </div>
            {index === 0 && (
              <div className="showcase-preview" aria-label="Preview of parallel invention history tracks">
                <div className="preview-axis" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <i className="preview-dot preview-dot--one" />
                  <i className="preview-dot preview-dot--two" />
                  <i className="preview-dot preview-dot--three" />
                </div>
                <div className="preview-label preview-label--one">Writing</div>
                <div className="preview-label preview-label--two">Industry</div>
                <div className="preview-label preview-label--three">Computing</div>
              </div>
            )}
            <dl>
              <div><dt>{t('period')}</dt><dd>{showcaseLabels[showcase.project.id]?.period ?? showcase.period}</dd></div>
              <div><dt>{t('lines')}</dt><dd>{t('readyTracks', { count: showcase.project.tracks.length })}</dd></div>
              <div><dt>{t('reviewed')}</dt><dd>{showcase.reviewDate}</dd></div>
            </dl>
            <div className="start-actions">
              <button
                type="button"
                className="read-only-action"
                onClick={() => index === 0 ? onOpenExample() : onOpenExample(showcase.project.id)}
              >
                {index === 0 ? t('openExampleReadOnly') : t('openReadOnly')}
              </button>
              <button type="button" className="copy-action" onClick={() => onCopyExample(showcase.project.id)}>
                {t('makeEditableCopy')}
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
