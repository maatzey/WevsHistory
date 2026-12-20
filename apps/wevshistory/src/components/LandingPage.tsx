import type { Track } from '../types/track'
import { useI18n } from '../i18n'
import { Timeline } from './Timeline'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'

interface LandingPageProps {
  onStart: () => void
}

export function LandingPage({ onStart }: LandingPageProps) {
  const { t, language } = useI18n()

  const previewTracks: Track[] = language === 'pl'
    ? [
        {
          id: 'preview-cosmos',
          title: 'Kosmos',
          sortOrder: 0,
          events: [
            { id: 'preview-copernicus', trackId: 'preview-cosmos', title: 'Heliocentryzm', sources: [], startDate: '1543', startDatePrecision: 'year' },
            { id: 'preview-special', trackId: 'preview-cosmos', title: 'Specjalna teoria względności', sources: [], startDate: '1905', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-life',
          title: 'Życie i medycyna',
          sortOrder: 1,
          events: [
            { id: 'preview-dna', trackId: 'preview-life', title: 'Podwójna helisa DNA', sources: [], startDate: '1953', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-tech',
          title: 'Technologia',
          sortOrder: 2,
          events: [
            { id: 'preview-telephone', trackId: 'preview-tech', title: 'Telefon', sources: [], startDate: '1876', startDatePrecision: 'year' },
            { id: 'preview-www', trackId: 'preview-tech', title: 'World Wide Web', sources: [], startDate: '1991', startDatePrecision: 'year' },
          ],
        },
      ]
    : [
        {
          id: 'preview-cosmos',
          title: 'Cosmos',
          sortOrder: 0,
          events: [
            { id: 'preview-copernicus', trackId: 'preview-cosmos', title: 'Heliocentrism', sources: [], startDate: '1543', startDatePrecision: 'year' },
            { id: 'preview-special', trackId: 'preview-cosmos', title: 'Special relativity', sources: [], startDate: '1905', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-life',
          title: 'Life and medicine',
          sortOrder: 1,
          events: [
            { id: 'preview-dna', trackId: 'preview-life', title: 'DNA double helix', sources: [], startDate: '1953', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-tech',
          title: 'Technology',
          sortOrder: 2,
          events: [
            { id: 'preview-telephone', trackId: 'preview-tech', title: 'Telephone', sources: [], startDate: '1876', startDatePrecision: 'year' },
            { id: 'preview-www', trackId: 'preview-tech', title: 'World Wide Web', sources: [], startDate: '1991', startDatePrecision: 'year' },
          ],
        },
      ]

  function scrollToHow() {
    document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const features = [
    ['featureParallelTitle', 'featureParallelText', '01'],
    ['featureScaleTitle', 'featureScaleText', '02'],
    ['featureEventsTitle', 'featureEventsText', '03'],
    ['featureCoincidencesTitle', 'featureCoincidenceText', '04'],
    ['featurePhotosTitle', 'featurePhotosText', '05'],
    ['featureBackupsTitle', 'featureBackupsText', '06'],
  ] as const

  return (
    <div className="public-site">
      <SiteHeader onStart={onStart} />
      <main className="landing-main">
        <section className="landing-hero" aria-labelledby="landing-hero-title">
          <div className="landing-hero-copy">
            <p className="eyebrow">{t('landingEyebrow')}</p>
            <h1 id="landing-hero-title">{t('landingHeroTitle')}</h1>
            <p className="landing-hero-text">{t('landingHeroText')}</p>
            <div className="landing-hero-actions">
              <button type="button" className="landing-primary" onClick={onStart}>
                {t('startExploring')}
              </button>
              <button type="button" className="landing-secondary" onClick={scrollToHow}>
                {t('seeHowItWorks')}
              </button>
            </div>
          </div>
          <div className="landing-preview" aria-label={t('landingPreviewLabel')}>
            <div className="landing-preview-bar">
              <span>We vs History</span>
              <span className="landing-preview-status">Timeline</span>
            </div>
            <Timeline tracks={previewTracks} />
          </div>
        </section>

        <section className="landing-section landing-problem" aria-labelledby="landing-problem-title">
          <div className="landing-section-heading">
            <p className="eyebrow">{t('problemEyebrow')}</p>
            <h2 id="landing-problem-title">{t('problemTitle')}</h2>
            <p>{t('problemText')}</p>
          </div>
          <div className="landing-card-grid landing-card-grid--3">
            <article>
              <span>01</span>
              <h3>{t('problemCard1Title')}</h3>
              <p>{t('problemCard1Text')}</p>
            </article>
            <article>
              <span>02</span>
              <h3>{t('problemCard2Title')}</h3>
              <p>{t('problemCard2Text')}</p>
            </article>
            <article>
              <span>03</span>
              <h3>{t('problemCard3Title')}</h3>
              <p>{t('problemCard3Text')}</p>
            </article>
          </div>
        </section>

        <section id="how-it-works" className="landing-section landing-how" aria-labelledby="landing-how-title">
          <div className="landing-section-heading">
            <p className="eyebrow">{t('howEyebrow')}</p>
            <h2 id="landing-how-title">{t('howTitle')}</h2>
          </div>
          <ol className="landing-steps">
            <li>
              <span>01</span>
              <h3>{t('step1Title')}</h3>
              <p>{t('step1Text')}</p>
            </li>
            <li>
              <span>02</span>
              <h3>{t('step2Title')}</h3>
              <p>{t('step2Text')}</p>
            </li>
            <li>
              <span>03</span>
              <h3>{t('step3Title')}</h3>
              <p>{t('step3Text')}</p>
            </li>
          </ol>
        </section>

        <section className="landing-section landing-features" aria-labelledby="landing-features-title">
          <div className="landing-section-heading">
            <p className="eyebrow">{t('featuresEyebrow')}</p>
            <h2 id="landing-features-title">{t('featuresTitle')}</h2>
          </div>
          <div className="landing-feature-grid">
            {features.map(([titleKey, textKey, index]) => (
              <article key={titleKey}>
                <span>{index}</span>
                <h3>{t(titleKey)}</h3>
                <p>{t(textKey)}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="landing-section landing-use-cases" aria-labelledby="landing-use-cases-title">
          <div className="landing-section-heading">
            <p className="eyebrow">{t('useCasesEyebrow')}</p>
            <h2 id="landing-use-cases-title">{t('useCasesTitle')}</h2>
          </div>
          <div className="landing-card-grid landing-card-grid--2">
            <article>
              <h3>{t('useCaseAncientTitle')}</h3>
              <p>{t('useCaseAncientText')}</p>
            </article>
            <article>
              <h3>{t('useCaseScienceTitle')}</h3>
              <p>{t('useCaseScienceText')}</p>
            </article>
            <article>
              <h3>{t('useCaseWarsTitle')}</h3>
              <p>{t('useCaseWarsText')}</p>
            </article>
            <article>
              <h3>{t('useCasePersonalTitle')}</h3>
              <p>{t('useCasePersonalText')}</p>
            </article>
          </div>
        </section>

        <section className="landing-section landing-privacy" aria-labelledby="landing-privacy-title">
          <div>
            <p className="eyebrow">{t('privacyEyebrow')}</p>
            <h2 id="landing-privacy-title">{t('privacyTitle')}</h2>
            <p>{t('privacyText')}</p>
          </div>
          <ul>
            <li>{t('privacyItem1')}</li>
            <li>{t('privacyItem2')}</li>
            <li>{t('privacyItem3')}</li>
            <li>{t('privacyItem4')}</li>
          </ul>
        </section>

        <section className="landing-final" aria-labelledby="landing-final-title">
          <p className="eyebrow">{t('landingEyebrow')}</p>
          <h2 id="landing-final-title">{t('finalCtaTitle')}</h2>
          <p>{t('finalCtaText')}</p>
          <button type="button" className="landing-primary" onClick={onStart}>
            {t('startExploring')}
          </button>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}
