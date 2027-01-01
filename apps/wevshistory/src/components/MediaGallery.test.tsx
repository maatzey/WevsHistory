import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import type { RemoteMediaAsset } from '../types/media'

const { getMediaByIdsMock } = vi.hoisted(() => ({
  getMediaByIdsMock: vi.fn(),
}))

vi.mock('../services/storage', () => ({
  getMediaByIds: getMediaByIdsMock,
}))

import { MediaGallery } from './MediaGallery'

describe('MediaGallery', () => {
  beforeEach(() => {
    getMediaByIdsMock.mockReset()
  })

  it('loads and displays photographs for the selected event', async () => {
    const photograph: RemoteMediaAsset = {
      id: 'photo-1',
      type: 'remote',
      url: 'https://example.test/photo.jpg',
      mimeType: 'image/jpeg',
      caption: 'A historical photograph',
      author: 'Archive',
      license: 'CC BY',
      sourcePageUrl: 'https://example.test/source',
      sortOrder: 0,
      isPrimary: true,
    }
    getMediaByIdsMock.mockResolvedValue([photograph])

    render(
      <I18nProvider>
        <MediaGallery mediaIds={['photo-1']} />
      </I18nProvider>,
    )

    expect(await screen.findByText('A historical photograph')).toBeInTheDocument()
    expect(screen.getByText(/Zdjęcie główne/)).toBeInTheDocument()
  })

  it('renders repeated media IDs only once', async () => {
    const photograph: RemoteMediaAsset = {
      id: 'photo-repeat',
      type: 'remote',
      url: 'https://example.test/repeat.jpg',
      mimeType: 'image/jpeg',
      sortOrder: 0,
      isPrimary: true,
    }
    getMediaByIdsMock.mockResolvedValue([photograph, photograph])

    render(
      <I18nProvider>
        <MediaGallery mediaIds={['photo-repeat', 'photo-repeat']} />
      </I18nProvider>,
    )

    expect(await screen.findAllByRole('img', { name: 'Zdjęcie' })).toHaveLength(1)
  })

  it('opens a responsive image preview and closes it', async () => {
    const user = userEvent.setup()
    const photograph: RemoteMediaAsset = {
      id: 'photo-2',
      type: 'remote',
      url: 'https://example.test/photo.png',
      mimeType: 'image/png',
      caption: 'Preview image',
      sortOrder: 0,
      isPrimary: true,
    }
    getMediaByIdsMock.mockResolvedValue([photograph])

    render(
      <I18nProvider>
        <MediaGallery mediaIds={['photo-2']} />
      </I18nProvider>,
    )

    await user.click(await screen.findByRole('button', { name: 'Preview image' }))
    expect(screen.getByRole('dialog', { name: 'Podgląd zdjęcia' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Zamknij' }))
    await waitFor(() => {
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    })
  })

  it('shows a clear fallback when an event photograph cannot load', async () => {
    const photograph: RemoteMediaAsset = {
      id: 'photo-unavailable',
      type: 'remote',
      url: 'https://example.test/unavailable.jpg',
      mimeType: 'image/jpeg',
      sortOrder: 0,
      isPrimary: true,
    }
    getMediaByIdsMock.mockResolvedValue([photograph])

    render(
      <I18nProvider>
        <MediaGallery mediaIds={['photo-unavailable']} />
      </I18nProvider>,
    )

    const image = await screen.findByRole('img', { name: 'Zdjęcie' })
    fireEvent.error(image)

    expect(await screen.findByText('Nie udało się wyświetlić zdjęcia.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Otwórz zdjęcie' })).toBeDisabled()
  })
})
