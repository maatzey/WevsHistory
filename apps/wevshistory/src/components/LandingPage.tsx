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
          id: 'preview-science',
          title: 'Nauka',
          sortOrder: 0,
          events: [
            { id: 'preview-copernicus', trackId: 'preview-science', title: 'Heliocentryzm', category: 'science', sources: [], startDate: '1543', startDatePrecision: 'year' },
            { id: 'preview-newton', trackId: 'preview-science', title: 'Prawa ruchu i grawitacji', category: 'science', sources: [], startDate: '1687', startDatePrecision: 'year' },
            { id: 'preview-einstein', trackId: 'preview-science', title: 'Ogólna teoria względności', category: 'science', sources: [], startDate: '1915', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-politics',
          title: 'Polityka',
          sortOrder: 1,
          events: [
            { id: 'preview-westphalia', trackId: 'preview-politics', title: 'Pokój westfalski', category: 'politics', sources: [], startDate: '1648', startDatePrecision: 'year' },
            { id: 'preview-french-revolution', trackId: 'preview-politics', title: 'Rewolucja francuska', category: 'politics', sources: [], startDate: '1789', startDatePrecision: 'year' },
            { id: 'preview-un', trackId: 'preview-politics', title: 'Powstanie ONZ', category: 'politics', sources: [], startDate: '1945', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-wars',
          title: 'Wojny',
          sortOrder: 2,
          events: [
            { id: 'preview-lepanto', trackId: 'preview-wars', title: 'Bitwa pod Lepanto', category: 'war', sources: [], startDate: '1571', startDatePrecision: 'year' },
            { id: 'preview-napoleon', trackId: 'preview-wars', title: 'Upadek Napoleona', category: 'war', sources: [], startDate: '1815', startDatePrecision: 'year' },
            { id: 'preview-world-war-one', trackId: 'preview-wars', title: 'I wojna światowa', category: 'war', sources: [], startDate: '1914', startDatePrecision: 'year' },
            { id: 'preview-moon', trackId: 'preview-wars', title: 'Lądowanie na Księżycu', category: 'culture', sources: [], startDate: '1969', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-culture',
          title: 'Kultura',
          sortOrder: 3,
          events: [
            { id: 'preview-michelangelo', trackId: 'preview-culture', title: 'David Michała Anioła', category: 'culture', sources: [], startDate: '1504', startDatePrecision: 'year' },
            { id: 'preview-mozart', trackId: 'preview-culture', title: 'Pierwsza symfonia Mozarta', category: 'culture', sources: [], startDate: '1764', startDatePrecision: 'year' },
            { id: 'preview-bauhaus', trackId: 'preview-culture', title: 'Powstanie Bauhausu', category: 'culture', sources: [], startDate: '1919', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-tech',
          title: 'Technologia',
          sortOrder: 4,
          events: [
            { id: 'preview-printing', trackId: 'preview-tech', title: 'Rewolucja druku', category: 'technology', sources: [], startDate: '1455', startDatePrecision: 'year' },
            { id: 'preview-telephone', trackId: 'preview-tech', title: 'Telefon', category: 'technology', sources: [], startDate: '1876', startDatePrecision: 'year' },
            { id: 'preview-www', trackId: 'preview-tech', title: 'World Wide Web', category: 'technology', sources: [], startDate: '1989', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-medicine',
          title: 'Medycyna',
          sortOrder: 5,
          events: [
            { id: 'preview-blood', trackId: 'preview-medicine', title: 'Krążenie krwi', category: 'medicine', sources: [], startDate: '1628', startDatePrecision: 'year' },
            { id: 'preview-vaccine', trackId: 'preview-medicine', title: 'Pierwsza szczepionka', category: 'medicine', sources: [], startDate: '1796', startDatePrecision: 'year' },
            { id: 'preview-dna', trackId: 'preview-medicine', title: 'Podwójna helisa DNA', category: 'medicine', sources: [], startDate: '1953', startDatePrecision: 'year' },
          ],
        },
      ]
    : [
        {
          id: 'preview-science',
          title: 'Science',
          sortOrder: 0,
          events: [
            { id: 'preview-copernicus', trackId: 'preview-science', title: 'Heliocentrism', category: 'science', sources: [], startDate: '1543', startDatePrecision: 'year' },
            { id: 'preview-newton', trackId: 'preview-science', title: 'Laws of motion and gravitation', category: 'science', sources: [], startDate: '1687', startDatePrecision: 'year' },
            { id: 'preview-einstein', trackId: 'preview-science', title: 'General relativity', category: 'science', sources: [], startDate: '1915', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-politics',
          title: 'Politics',
          sortOrder: 1,
          events: [
            { id: 'preview-westphalia', trackId: 'preview-politics', title: 'Peace of Westphalia', category: 'politics', sources: [], startDate: '1648', startDatePrecision: 'year' },
            { id: 'preview-french-revolution', trackId: 'preview-politics', title: 'French Revolution', category: 'politics', sources: [], startDate: '1789', startDatePrecision: 'year' },
            { id: 'preview-un', trackId: 'preview-politics', title: 'United Nations founded', category: 'politics', sources: [], startDate: '1945', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-wars',
          title: 'Wars',
          sortOrder: 2,
          events: [
            { id: 'preview-lepanto', trackId: 'preview-wars', title: 'Battle of Lepanto', category: 'war', sources: [], startDate: '1571', startDatePrecision: 'year' },
            { id: 'preview-napoleon', trackId: 'preview-wars', title: 'Napoleon defeated', category: 'war', sources: [], startDate: '1815', startDatePrecision: 'year' },
            { id: 'preview-world-war-one', trackId: 'preview-wars', title: 'First World War', category: 'war', sources: [], startDate: '1914', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-culture',
          title: 'Culture',
          sortOrder: 3,
          events: [
            { id: 'preview-michelangelo', trackId: 'preview-culture', title: 'Michelangelo’s David', category: 'culture', sources: [], startDate: '1504', startDatePrecision: 'year' },
            { id: 'preview-mozart', trackId: 'preview-culture', title: 'Mozart’s first symphony', category: 'culture', sources: [], startDate: '1764', startDatePrecision: 'year' },
            { id: 'preview-bauhaus', trackId: 'preview-culture', title: 'Bauhaus founded', category: 'culture', sources: [], startDate: '1919', startDatePrecision: 'year' },
            { id: 'preview-moon', trackId: 'preview-culture', title: 'Moon landing', category: 'culture', sources: [], startDate: '1969', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-tech',
          title: 'Technology',
          sortOrder: 4,
          events: [
            { id: 'preview-printing', trackId: 'preview-tech', title: 'Printing revolution', category: 'technology', sources: [], startDate: '1455', startDatePrecision: 'year' },
            { id: 'preview-telephone', trackId: 'preview-tech', title: 'Telephone', category: 'technology', sources: [], startDate: '1876', startDatePrecision: 'year' },
            { id: 'preview-www', trackId: 'preview-tech', title: 'World Wide Web', category: 'technology', sources: [], startDate: '1989', startDatePrecision: 'year' },
          ],
        },
        {
          id: 'preview-medicine',
          title: 'Medicine',
          sortOrder: 5,
          events: [
            { id: 'preview-blood', trackId: 'preview-medicine', title: 'Circulation of blood', category: 'medicine', sources: [], startDate: '1628', startDatePrecision: 'year' },
            { id: 'preview-vaccine', trackId: 'preview-medicine', title: 'First vaccine', category: 'medicine', sources: [], startDate: '1796', startDatePrecision: 'year' },
            { id: 'preview-dna', trackId: 'preview-medicine', title: 'DNA double helix', category: 'medicine', sources: [], startDate: '1953', startDatePrecision: 'year' },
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
