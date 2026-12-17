import { describe, expect, it, vi } from 'vitest'

describe('image export', () => {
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
})
