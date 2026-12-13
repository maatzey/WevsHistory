import { jsPDF } from 'jspdf'
import type { ComparisonProject } from '../types/project'

export class ExportError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = 'ExportError'
  }
}

function svgElement() {
  const element = document.querySelector('.timeline-svg')
  if (!(element instanceof SVGSVGElement)) {
    throw new ExportError('The timeline is not available to export.')
  }
  return element
}

function serializedSvg(element: SVGSVGElement) {
  const clone = element.cloneNode(true) as SVGSVGElement
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

async function svgToPng(width: number, height: number, filename: string) {
  const svg = serializedSvg(svgElement())
  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  try {
    const image = new Image()
    image.decoding = 'async'
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve()
      image.onerror = () => reject(new ExportError('The timeline SVG could not be rendered.'))
      image.src = url
    })
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new ExportError('The browser could not create an export canvas.')
    context.fillStyle = '#fbfaf6'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    const png = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((value) => {
        if (value) resolve(value)
        else reject(new ExportError('The PNG file could not be generated.'))
      }, 'image/png')
    })
    downloadBlob(png, filename)
  } catch (error) {
    if (error instanceof ExportError) throw error
    throw new ExportError('PNG export failed.', { cause: error as Error })
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function exportTimelinePng() {
  await svgToPng(900, 720, 'wevshistory-timeline-72dpi.png')
}

export async function exportPrintPng() {
  await svgToPng(3508, 2480, 'wevshistory-timeline-a4-300dpi.png')
}

export function exportTimelineSvg() {
  try {
    downloadBlob(
      new Blob([serializedSvg(svgElement())], { type: 'image/svg+xml;charset=utf-8' }),
      'wevshistory-timeline.svg',
    )
  } catch (error) {
    if (error instanceof ExportError) throw error
    throw new ExportError('SVG export failed.', { cause: error as Error })
  }
}

export function exportTimelinePdf(project: ComparisonProject) {
  try {
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const svg = serializedSvg(svgElement())
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const svgUrl = URL.createObjectURL(svgBlob)
    const image = new Image()
    image.src = svgUrl
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 900
        canvas.height = Math.max(720, project.tracks.length * 72)
        const context = canvas.getContext('2d')
        if (!context) throw new ExportError('The browser could not create a PDF export canvas.')
        context.fillStyle = '#fbfaf6'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const png = canvas.toDataURL('image/png')
        pdf.addImage(png, 'PNG', 10, 12, 277, 80)

        let y = 100
        pdf.setFontSize(11)
        pdf.text(project.title, 10, y)
        y += 8
        pdf.setFontSize(8)
        for (const track of project.tracks) {
          pdf.text(`${track.title}${track.description ? ` - ${track.description}` : ''}`, 10, y)
          y += 6
          for (const event of track.events) {
            const period = 'endDate' in event
              ? `${event.startDate} (${event.startDatePrecision}) to ${event.endDate} (${event.endDatePrecision})`
              : `${event.startDate} (${event.startDatePrecision})`
            pdf.text(`- ${event.title}${event.category ? ` [${event.category}]` : ''}: ${period}`, 14, y)
            y += 5
            if (event.description) {
              pdf.text(event.description, 14, y)
              y += 5
            }
            for (const source of event.sources) {
              pdf.text(`Source: ${source.citation}${source.url ? ` - ${source.url}` : ''}`, 14, y)
              y += 5
            }
            if (y > 190) {
              pdf.addPage()
              y = 20
            }
          }
        }
        pdf.save(`${project.title || 'wevshistory'}.pdf`)
        URL.revokeObjectURL(svgUrl)
      } catch (error) {
        URL.revokeObjectURL(svgUrl)
        throw error
      }
    }
    image.onerror = () => {
      URL.revokeObjectURL(svgUrl)
      throw new ExportError('The timeline could not be prepared for PDF export.')
    }
  } catch (error) {
    if (error instanceof ExportError) throw error
    throw new ExportError('PDF export failed.', { cause: error as Error })
  }
}
