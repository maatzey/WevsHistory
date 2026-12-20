import { useI18n } from '../i18n'

interface SiteHeaderProps {
  onStart: () => void
}

export function SiteHeader({ onStart }: SiteHeaderProps) {
  const { t, language, setLanguage } = useI18n()
  const base = import.meta.env.BASE_URL
  return (
    <header className="site-header">
      <a className="site-brand" href={`${base}#/`} aria-label="We vs History home">
        <img src={`${base}wevshistory-header-logo.png`} alt="" />
        <span>We vs History</span>
      </a>
      <nav className="site-nav" aria-label={t('languageLabel')}>
        <div className="language-switch" role="group" aria-label={t('languageLabel')}>
          <button
            type="button"
            className={language === 'pl' ? 'language-switch-button is-active' : 'language-switch-button'}
            aria-pressed={language === 'pl'}
            onClick={() => setLanguage('pl')}
          >
            PL
          </button>
          <button
            type="button"
            className={language === 'en' ? 'language-switch-button is-active' : 'language-switch-button'}
            aria-pressed={language === 'en'}
            onClick={() => setLanguage('en')}
          >
            EN
          </button>
        </div>
        <button type="button" className="site-header-cta" onClick={onStart}>
          {t('startExploring')}
        </button>
      </nav>
    </header>
  )
}
