import { useI18n } from '../i18n'
import { SiteHeader } from './SiteHeader'
import { SiteFooter } from './SiteFooter'

export type LegalPageKind = 'privacy' | 'terms' | 'license'

interface LegalPageProps {
  kind: LegalPageKind
  onStart: () => void
}

function PrivacyContent() {
  const { t } = useI18n()
  const sections = [
    ['privacyScopeTitle', 'privacyScopeText'],
    ['privacyAccountsTitle', 'privacyAccountsText'],
    ['privacyLocalTitle', 'privacyLocalText'],
    ['privacyImportsTitle', 'privacyImportsText'],
    ['privacyTransmissionTitle', 'privacyTransmissionText'],
    ['privacyHostingTitle', 'privacyHostingText'],
    ['privacyCookiesTitle', 'privacyCookiesText'],
    ['privacyRetentionTitle', 'privacyRetentionText'],
    ['privacyBackupsTitle', 'privacyBackupsText'],
    ['privacyChildrenTitle', 'privacyChildrenText'],
    ['privacyChangesTitle', 'privacyChangesText'],
    ['privacyContactTitle', 'privacyContactText'],
  ] as const
  return (
    <>
      {sections.map(([title, text]) => (
        <section key={title}>
          <h2>{t(title)}</h2>
          <p>{t(text)}</p>
        </section>
      ))}
    </>
  )
}

function TermsContent() {
  const { t } = useI18n()
  const sections = [
    ['termsAcceptanceTitle', 'termsAcceptanceText'],
    ['termsServiceTitle', 'termsServiceText'],
    ['termsFreeTitle', 'termsFreeText'],
    ['termsContentTitle', 'termsContentText'],
    ['termsHistoryTitle', 'termsHistoryText'],
    ['termsRightsTitle', 'termsRightsText'],
    ['termsImportedTitle', 'termsImportedText'],
    ['termsUseTitle', 'termsUseText'],
    ['termsAvailabilityTitle', 'termsAvailabilityText'],
    ['termsDataTitle', 'termsDataText'],
    ['termsLiabilityTitle', 'termsLiabilityText'],
    ['termsChangesTitle', 'termsChangesText'],
    ['termsContactTitle', 'termsContactText'],
  ] as const
  return (
    <>
      {sections.map(([title, text]) => (
        <section key={title}>
          <h2>{t(title)}</h2>
          <p>{t(text)}</p>
        </section>
      ))}
    </>
  )
}

function LicenseContent() {
  const { t } = useI18n()
  const sections = [
    ['licenseStatusTitle', 'licenseStatusText'],
    ['licenseCodeTitle', 'licenseCodeText'],
    ['licenseThirdPartyTitle', 'licenseThirdPartyText'],
    ['licenseContentTitle', 'licenseContentText'],
    ['licenseImagesTitle', 'licenseImagesText'],
    ['licensePlaceholderTitle', 'licensePlaceholderText'],
  ] as const
  return (
    <>
      {sections.map(([title, text]) => (
        <section key={title}>
          <h2>{t(title)}</h2>
          <p>{t(text)}</p>
        </section>
      ))}
    </>
  )
}

export function LegalPage({ kind, onStart }: LegalPageProps) {
  const { t } = useI18n()
  const titleKey =
    kind === 'privacy'
      ? 'privacyPageTitle'
      : kind === 'terms'
        ? 'termsPageTitle'
        : 'licensePageTitle'
  const draftText =
    kind === 'privacy'
      ? t('privacyUpdated')
      : kind === 'terms'
        ? t('termsIntro')
        : t('licensePlaceholderText')

  return (
    <div className="public-site">
      <SiteHeader onStart={onStart} />
      <main className="legal-main">
        <header className="legal-header">
          <p className="eyebrow">We vs History</p>
          <h1>{t(titleKey)}</h1>
          <p>{draftText}</p>
        </header>
        <div className="legal-content">
          {kind === 'privacy' && <PrivacyContent />}
          {kind === 'terms' && <TermsContent />}
          {kind === 'license' && <LicenseContent />}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
