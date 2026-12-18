import { useState } from 'react'
import type { ComparisonProject } from '../types/project'
import {
  exportPrintPng,
  exportTimelinePdf,
  exportTimelinePng,
  exportTimelineSvg,
} from '../services/imageExport'
import { useI18n } from '../i18n'

export function ExportPanel({ project }: { project: ComparisonProject }) {
  const { t } = useI18n()
  const [message, setMessage] = useState('')

  async function run(action: () => void | Promise<void>) {
    try {
      await action()
      setMessage(t('exportCreated'))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : t('exportFailed'))
    }
  }

  return (
    <section className="export-panel" aria-label={t('exportTimeline')}>
      <h3>{t('exportTimeline')}</h3>
      <button type="button" onClick={() => void run(exportTimelinePng)}>PNG · 72 DPI</button>
      <button type="button" onClick={() => void run(exportPrintPng)}>Print PNG · 300 DPI · A4</button>
      <button type="button" onClick={() => void run(() => exportTimelinePdf(project))}>PDF · A4 landscape</button>
      <button type="button" onClick={() => void run(exportTimelineSvg)}>SVG</button>
      {message && <p role="status">{message}</p>}
    </section>
  )
}
