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
  const viewBox = svgViewBox(clone)

  const background = clone.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'rect')
  background.setAttribute('x', '0')
  background.setAttribute('y', '0')
  background.setAttribute('width', String(viewBox.width))
  background.setAttribute('height', String(viewBox.height))
  background.setAttribute('fill', '#fbfaf6')
  clone.insertBefore(background, clone.firstChild)

  const style = clone.ownerDocument.createElementNS('http://www.w3.org/2000/svg', 'style')
  style.textContent = `
    .svg-lane-label,.svg-event-label { fill:#24211e; font-family:Arial,Helvetica,sans-serif; font-size:12px; }
    .svg-grid-label-major,.svg-grid-label-minor { fill:#77736d; font-family:Arial,Helvetica,sans-serif; }
    .svg-grid-label-major { font-size:8px; font-weight:700; }
    .svg-grid-label-minor { font-size:8px; }
    .svg-grid-line-major { stroke:#24211e; stroke-width:1.25; stroke-dasharray:5 4; opacity:.42; }
    .svg-grid-line-minor { stroke:#24211e; stroke-width:.65; stroke-dasharray:3 5; opacity:.28; }
    .svg-lane-line { stroke-width:1; }
    .svg-event-leader { stroke-width:1.25; stroke-linecap:round; stroke-linejoin:round; }
    .svg-axis-start { stroke-width:2; }
    .svg-point-approximate { stroke:none; }
  `
  clone.insertBefore(style, clone.firstChild)

  clone.querySelectorAll('.svg-event-label').forEach((label) => {
    const currentX = Number(label.getAttribute('x') ?? '0')
    if (currentX > viewBox.width - 180) {
      const textWidth = Math.min(180, (label.textContent?.length ?? 20) * 6.6)
      label.setAttribute('x', String(Math.max(140, viewBox.width - textWidth - 12)))
    }
  })

  return `<?xml version="1.0" encoding="UTF-8"?>\n${new XMLSerializer().serializeToString(clone)}`
}

async function prepareFullTimelineExport() {
  window.dispatchEvent(new CustomEvent('wevshistory-prepare-export'))
  await new Promise<void>((resolve) => {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    } else {
      setTimeout(resolve, 30)
    }
  })
}

function svgViewBox(element: SVGSVGElement) {
  const viewBoxAttr = element.getAttribute('viewBox')
  const viewBoxParts = viewBoxAttr?.trim().split(/\s+/).map(Number)
  const viewBoxWidth = viewBoxParts?.length === 4 ? viewBoxParts[2] : 0
  const viewBoxHeight = viewBoxParts?.length === 4 ? viewBoxParts[3] : 0
  const width = viewBoxWidth || Number(element.getAttribute('width')) || 900
  const height = viewBoxHeight || Number(element.getAttribute('height')) || 720
  return { width, height, ratio: width / height }
}

function containedSize(sourceWidth: number, sourceHeight: number, targetWidth: number, targetHeight: number) {
  const scale = Math.min(targetWidth / sourceWidth, targetHeight / sourceHeight)
  return {
    width: sourceWidth * scale,
    height: sourceHeight * scale,
  }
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
  const viewBox = svgViewBox(svgElement())
  window.dispatchEvent(new CustomEvent('wevshistory-reset-view'))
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
    const canvasHeight = height > 0 ? height : Math.round(width / viewBox.ratio)
    canvas.width = width
    canvas.height = canvasHeight
    const context = canvas.getContext('2d')
    if (!context) throw new ExportError('The browser could not create an export canvas.')
    context.fillStyle = '#fbfaf6'
    context.fillRect(0, 0, width, canvasHeight)
    const fit = containedSize(viewBox.width, viewBox.height, width, canvasHeight)
    const offsetX = (width - fit.width) / 2
    const offsetY = (canvasHeight - fit.height) / 2
    context.drawImage(image, offsetX, offsetY, fit.width, fit.height)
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
  await prepareFullTimelineExport()
  const exportViewBox = svgViewBox(svgElement())
  await svgToPng(exportViewBox.width, 0, 'wevshistory-timeline-72dpi.png')
}

export async function exportPrintPng() {
  await prepareFullTimelineExport()
  await svgToPng(3508, 0, 'wevshistory-timeline-a4-300dpi.png')
}

export async function exportTimelineSvg() {
  try {
    await prepareFullTimelineExport()
    const svg = serializedSvg(svgElement())
    window.dispatchEvent(new CustomEvent('wevshistory-reset-view'))
    downloadBlob(
      new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }),
      'wevshistory-timeline.svg',
    )
  } catch (error) {
    if (error instanceof ExportError) throw error
    throw new ExportError('SVG export failed.', { cause: error as Error })
  }
}

export async function exportTimelinePdf(project: ComparisonProject) {
  try {
    await prepareFullTimelineExport()
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })
    const svg = serializedSvg(svgElement())
    window.dispatchEvent(new CustomEvent('wevshistory-reset-view'))
    const viewBox = svgViewBox(svgElement())
    const svgBlob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' })
    const svgUrl = URL.createObjectURL(svgBlob)
    const image = new Image()
    image.src = svgUrl
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas')
        canvas.width = 900
        canvas.height = Math.round(900 / viewBox.ratio)
        const context = canvas.getContext('2d')
        if (!context) throw new ExportError('The browser could not create a PDF export canvas.')
        context.fillStyle = '#fbfaf6'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(image, 0, 0, canvas.width, canvas.height)
        const png = canvas.toDataURL('image/png')
        const maxWidth = 277
        const maxHeight = 105
        const fit = containedSize(viewBox.width, viewBox.height, maxWidth, maxHeight)
        pdf.addImage(png, 'PNG', 10, 12, fit.width, fit.height)

        let y = 12 + fit.height + 8
        pdf.setFontSize(11)
        pdf.text(project.title, 10, y)
        y += 8
        pdf.setFontSize(8)
        for (const track of project.tracks) {
          pdf.text(track.title, 10, y)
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
