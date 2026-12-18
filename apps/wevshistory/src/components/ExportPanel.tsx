import { useState } from 'react'
import type { ComparisonProject } from '../types/project'
import {
  exportPrintPng,
  exportTimelinePdf,
  exportTimelinePng,
  exportTimelineSvg,
} from '../services/imageExport'

export function ExportPanel({ project }: { project: ComparisonProject }) {
  const [message, setMessage] = useState('')

  async function run(action: () => void | Promise<void>) {
    try {
      await action()
      setMessage('The export file was created.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The export file could not be created.')
    }
  }

  return (
    <section className="export-panel" aria-label="Timeline export">
      <h3>Export timeline</h3>
      <button type="button" onClick={() => void run(exportTimelinePng)}>PNG · 72 DPI</button>
      <button type="button" onClick={() => void run(exportPrintPng)}>Print PNG · 300 DPI · A4</button>
      <button type="button" onClick={() => void run(() => exportTimelinePdf(project))}>PDF · A4 landscape</button>
      <button type="button" onClick={() => void run(exportTimelineSvg)}>SVG</button>
      {message && <p role="status">{message}</p>}
    </section>
  )
}
