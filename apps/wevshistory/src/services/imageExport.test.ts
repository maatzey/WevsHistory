import { afterEach, describe, expect, it, vi } from 'vitest'

const pdfMock = vi.hoisted(() => ({
  options: undefined as unknown,
  addPage: vi.fn(),
  addImage: vi.fn(),
  setFont: vi.fn(),
  setFontSize: vi.fn(),
  splitTextToSize: vi.fn((text: string) => [text]),
  text: vi.fn(),
  save: vi.fn(),
}))

vi.mock('jspdf', () => ({
  jsPDF: class {
    constructor(options: unknown) {
      pdfMock.options = options
    }

    addPage(...args: unknown[]) { pdfMock.addPage(...args) }
    addImage(...args: unknown[]) { pdfMock.addImage(...args) }
    setFont(...args: unknown[]) { pdfMock.setFont(...args) }
    setFontSize(...args: unknown[]) { pdfMock.setFontSize(...args) }
    splitTextToSize(...args: unknown[]) { return pdfMock.splitTextToSize(...args as [string]) }
    text(...args: unknown[]) { pdfMock.text(...args) }
    save(...args: unknown[]) { pdfMock.save(...args) }
  },
}))

describe('image export', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
    document.querySelector('.timeline-svg')?.remove()
  })

  it('reports a clear error when no timeline SVG is mounted', async () => {
    const { exportTimelinePng, ExportError } = await import('./imageExport')
    await expect(exportTimelinePng()).rejects.toBeInstanceOf(ExportError)
  })

  it('uses document downloads for SVG export', async () => {
    vi.stubGlobal('XMLSerializer', class {
      serializeToString() {
        return '<svg></svg>'
      }
    })
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', 'timeline-svg')
    document.body.appendChild(svg)
    vi.stubGlobal('URL', {
      ...URL,
      createObjectURL: vi.fn(() => 'blob:test'),
      revokeObjectURL: vi.fn(),
    })
    const { exportTimelineSvg } = await import('./imageExport')
    await expect(exportTimelineSvg()).resolves.toBeUndefined()
  })

  it('tiles the timeline to full-page PDF sheets before starting the event list', async () => {
    vi.stubGlobal('XMLSerializer', class {
      serializeToString() {
        return '<svg></svg>'
      }
    })
    vi.stubGlobal('Image', class {
      decoding = ''
      onload: (() => void) | null = null
      onerror: (() => void) | null = null

      set src(_value: string) {
        this.onload?.()
      }
    })
    vi.stubGlobal('URL', {
      createObjectURL: vi.fn(() => 'blob:pdf'),
      revokeObjectURL: vi.fn(),
    })
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({
      fillStyle: '#fff',
      fillRect: vi.fn(),
      drawImage: vi.fn(),
    } as unknown as CanvasRenderingContext2D)
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,')
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    svg.setAttribute('class', 'timeline-svg')
    svg.setAttribute('viewBox', '0 0 900 180')
    document.body.appendChild(svg)
    pdfMock.addPage.mockClear()
    pdfMock.addImage.mockClear()
    pdfMock.text.mockClear()

    const { exportTimelinePdf } = await import('./imageExport')
    await exportTimelinePdf({
      id: 'project',
      title: 'History',
      createdAt: '',
      updatedAt: '',
      tracks: [{
        id: 'track',
        title: 'Track',
        sortOrder: 0,
        events: [{
          id: 'event',
          trackId: 'track',
          title: 'Event',
          sources: [],
          startDate: '1900',
          startDatePrecision: 'year',
        }],
      }],
    })

    expect(pdfMock.options).toEqual(expect.objectContaining({ orientation: 'portrait' }))
    expect(pdfMock.addImage).toHaveBeenCalledTimes(8)
    expect(pdfMock.addImage).toHaveBeenNthCalledWith(
      1,
      'data:image/png;base64,',
      'PNG',
      0,
      0,
      210,
      297,
    )
    expect(pdfMock.addPage).toHaveBeenCalledTimes(8)
    expect(pdfMock.text).toHaveBeenCalled()
    expect(pdfMock.save).toHaveBeenCalledWith('History.pdf')
  })
})
