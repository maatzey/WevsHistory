import { useI18n } from '../i18n'

export function SiteFooter() {
  const { t } = useI18n()
  const base = import.meta.env.BASE_URL
  return (
    <footer className="site-footer">
      <a className="site-brand site-brand--footer" href={`${base}#/`}>
        <img src={`${base}wevshistory-favicon.png`} alt="" />
        <span>We vs History</span>
      </a>
      <nav className="site-footer-links" aria-label={t('footerTagline')}>
        <a href={`${base}#/privacy`}>{t('footerPrivacy')}</a>
        <a href={`${base}#/terms`}>{t('footerTerms')}</a>
        <a href={`${base}#/license`}>{t('footerLicense')}</a>
      </nav>
      <p>{t('footerCopyright')}</p>
    </footer>
  )
}
