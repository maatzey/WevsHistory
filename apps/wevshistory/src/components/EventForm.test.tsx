import { useState } from 'react'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { TimelineEvent } from '../types/event'
import type { Track } from '../types/track'
import type { MediaAsset } from '../types/media'
import { EventForm } from './EventForm'
import { Timeline } from './Timeline'

const {
  addMediaMock,
  updateMediaMock,
  getMediaByIdsMock,
  deleteMediaByIdsMock,
  searchCommonsMock,
} = vi.hoisted(() => ({
  addMediaMock: vi.fn(),
  updateMediaMock: vi.fn(),
  getMediaByIdsMock: vi.fn(),
  deleteMediaByIdsMock: vi.fn(),
  searchCommonsMock: vi.fn(),
}))

vi.mock('../services/storage', () => ({
  addMedia: addMediaMock,
  updateMedia: updateMediaMock,
  getMediaByIds: getMediaByIdsMock,
  deleteMediaByIds: deleteMediaByIdsMock,
}))

vi.mock('../services/wikimediaCommons', () => ({
  searchWikimediaCommons: searchCommonsMock,
}))

const track: Track = {
  id: 'track-1',
  title: 'Gdansk',
  sortOrder: 0,
  events: [],
}

describe('EventForm', () => {
  beforeEach(() => {
    localStorage.removeItem('wevshistory-photo-mode')
    addMediaMock.mockReset().mockResolvedValue(undefined)
    updateMediaMock.mockReset().mockResolvedValue(undefined)
    getMediaByIdsMock.mockReset().mockResolvedValue([])
    deleteMediaByIdsMock.mockReset().mockResolvedValue(undefined)
    searchCommonsMock.mockReset().mockResolvedValue([])
  })
  it('saves a point event and exposes accessible labels', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(true)
    render(<EventForm tracks={[track]} onSubmit={onSubmit} />)

    expect(screen.getByLabelText('Linia historii')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Founding')
    await user.type(screen.getByLabelText('Data początku'), '1260')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    expect(onSubmit).toHaveBeenCalledOnce()
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      title: 'Founding',
      startDate: '1260',
      startDatePrecision: 'year',
      trackId: 'track-1',
    }), [])
  })

  it('shows inline validation for required fields and missing period end date', async () => {
    const user = userEvent.setup()
    render(<EventForm tracks={[track]} onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    expect(screen.getByText('An event title is required.')).toBeInTheDocument()
    expect(screen.getByText('A date is required.')).toBeInTheDocument()

    await user.click(screen.getByLabelText('Zakres dat'))
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Siege')
    await user.type(screen.getByLabelText('Data początku'), '1200')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    expect(screen.getByText('Data końca jest wymagane dla zakresu.')).toBeInTheDocument()
  })

  it('updates an existing event with the same stable ID', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(true)
    const initialEvent: TimelineEvent = {
      id: 'event-stable',
      trackId: 'track-1',
      title: 'Old title',
      sources: [],
      startDate: '1260',
      startDatePrecision: 'year',
    }
    render(
      <EventForm
        tracks={[track]}
        initialEvent={initialEvent}
        onSubmit={onSubmit}
      />,
    )

    const title = screen.getByLabelText('Nazwa zdarzenia')
    await user.clear(title)
    await user.type(title, 'New title')
    await user.click(screen.getByRole('button', { name: 'Zaktualizuj' }))

    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({
      id: 'event-stable',
      title: 'New title',
    }), [])
  })

  it('adds a remote photograph and includes its ID on the event', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(true)
    render(<EventForm tracks={[track]} onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Archive event')
    await user.type(screen.getByLabelText('Data początku'), '1900')
    await user.type(screen.getByLabelText('Adres obrazu'), 'https://example.test/photo.png')
    await user.type(screen.getByLabelText('Opis zdjęcia'), 'Archive caption')
    await user.type(screen.getByLabelText('Autor'), 'Example Archive')
    await user.click(screen.getByRole('button', { name: 'Dodaj zdjęcie' }))
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    expect(addMediaMock).toHaveBeenCalledWith(expect.objectContaining({
      type: 'remote',
      url: 'https://example.test/photo.png',
      caption: 'Archive caption',
      author: 'Example Archive',
      isPrimary: true,
    }))
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Archive event',
        mediaIds: [expect.any(String)],
      }),
      [],
    )
  })

  it('searches Wikimedia Commons and attaches a remote photograph', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(true)
    searchCommonsMock.mockResolvedValue([{
      pageId: 123,
      title: 'File:Historical photograph.jpg',
      filePageUrl: 'https://commons.wikimedia.org/wiki/File:Historical_photograph.jpg',
      thumbnailUrl: 'https://upload.wikimedia.org/thumb/historical.jpg/320px-historical.jpg',
      imageUrl: 'https://upload.wikimedia.org/historical.jpg',
      caption: 'Historical photograph',
      author: 'Example photographer',
      credit: 'Archive',
      license: 'CC BY-SA 4.0',
    }])

    render(<EventForm tracks={[track]} onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Archive event')
    await user.type(screen.getByLabelText('Data początku'), '1900')
    await user.clear(screen.getByLabelText('Słowa kluczowe'))
    await user.type(screen.getByLabelText('Słowa kluczowe'), 'historical photograph')
    await user.click(screen.getByRole('button', { name: 'Szukaj zdjęć' }))

    expect(await screen.findByText('Historical photograph')).toBeInTheDocument()
    expect(searchCommonsMock).toHaveBeenCalledWith('historical photograph')
    await user.click(screen.getByRole('button', { name: 'Dodaj do zdarzenia' }))
    expect(screen.getByRole('button', { name: 'Dodano do zdarzenia' })).toBeDisabled()
    expect(screen.getByRole('status')).toHaveTextContent('Zdjęcie dodano do formularza')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    expect(addMediaMock).toHaveBeenCalledWith(expect.objectContaining({
      type: 'remote',
      url: 'https://upload.wikimedia.org/thumb/historical.jpg/320px-historical.jpg',
      caption: 'Historical photograph',
      author: 'Example photographer',
      credit: 'Archive',
      license: 'CC BY-SA 4.0',
      sourcePageUrl: 'https://commons.wikimedia.org/wiki/File:Historical_photograph.jpg',
    }))
    expect(screen.getByRole('status')).toHaveTextContent('Zdarzenie dodano do osi: Archive event.')
    expect(screen.queryByDisplayValue('https://upload.wikimedia.org/thumb/historical.jpg/320px-historical.jpg'))
      .not.toBeInTheDocument()
  })

  it('saves a Commons photograph and immediately shows its thumbnail on the timeline', async () => {
    const user = userEvent.setup()
    const storedAssets = new Map<string, MediaAsset>()
    addMediaMock.mockImplementation(async (asset: MediaAsset) => {
      storedAssets.set(asset.id, asset)
    })
    getMediaByIdsMock.mockImplementation(async (ids: string[]) =>
      ids.flatMap((id) => {
        const asset = storedAssets.get(id)
        return asset ? [asset] : []
      }),
    )
    searchCommonsMock.mockResolvedValue([{
      pageId: 321,
      title: 'File:Archive.jpg',
      filePageUrl: 'https://commons.wikimedia.org/wiki/File:Archive.jpg',
      thumbnailUrl: 'https://upload.wikimedia.org/archive.jpg',
      imageUrl: 'https://upload.wikimedia.org/full.jpg',
    }])

    function TestWorkspace() {
      const [tracks, setTracks] = useState<Track[]>([track])
      return (
        <>
          <EventForm tracks={tracks} onSubmit={async (event) => {
            setTracks([{ ...track, events: [...tracks[0].events, event] }])
            return true
          }} />
          <Timeline tracks={tracks} />
        </>
      )
    }

    const { container } = render(<TestWorkspace />)
    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Archive event')
    await user.type(screen.getByLabelText('Data początku'), '1900')
    await user.type(screen.getByLabelText('Słowa kluczowe'), 'archive')
    await user.click(screen.getByRole('button', { name: 'Szukaj zdjęć' }))
    await user.click(await screen.findByRole('button', { name: 'Dodaj do zdarzenia' }))
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    await waitFor(() => {
      expect(container.querySelector('.svg-photo-thumbnail image')).toHaveAttribute(
        'href',
        'https://upload.wikimedia.org/archive.jpg',
      )
    })
    expect(storedAssets.size).toBe(1)

    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Second event')
    await user.type(screen.getByLabelText('Data początku'), '1901')
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    expect(addMediaMock).toHaveBeenCalledTimes(1)
  })

  it('shows a validation summary near the submit button', async () => {
    const user = userEvent.setup()
    render(<EventForm tracks={[track]} onSubmit={vi.fn()} />)

    await user.click(screen.getByRole('button', { name: 'Dodaj' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Sprawdź wymagane pola wydarzenia')
  })

  it('keeps the form and reports a failed photo save', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn()
    addMediaMock.mockRejectedValue(new Error('Storage unavailable'))
    render(<EventForm tracks={[track]} onSubmit={onSubmit} />)

    await user.type(screen.getByLabelText('Nazwa zdarzenia'), 'Archive event')
    await user.type(screen.getByLabelText('Data początku'), '1900')
    await user.type(screen.getByLabelText('Adres obrazu'), 'https://example.test/photo.png')
    await user.click(screen.getByRole('button', { name: 'Dodaj zdjęcie' }))
    await user.click(screen.getByRole('button', { name: 'Dodaj' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Storage unavailable')
    expect(screen.getByLabelText('Nazwa zdarzenia')).toHaveValue('Archive event')
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('reorders and deletes photographs from the event editor', async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(true)
    const initialEvent: TimelineEvent = {
      id: 'event-media',
      trackId: 'track-1',
      title: 'Media event',
      sources: [],
      startDate: '1900',
      startDatePrecision: 'year',
      mediaIds: ['photo-a', 'photo-b'],
    }
    getMediaByIdsMock.mockResolvedValue([
      {
        id: 'photo-a',
        type: 'remote',
        url: 'https://example.test/a.jpg',
        mimeType: 'image/jpeg',
        sortOrder: 0,
        isPrimary: true,
      },
      {
        id: 'photo-b',
        type: 'remote',
        url: 'https://example.test/b.jpg',
        mimeType: 'image/jpeg',
        sortOrder: 1,
        isPrimary: false,
      },
    ])
    vi.spyOn(window, 'confirm').mockReturnValue(true)

    render(
      <EventForm
        tracks={[track]}
        initialEvent={initialEvent}
        onSubmit={onSubmit}
      />,
    )

    await screen.findByDisplayValue('https://example.test/a.jpg')
    await user.click(screen.getAllByRole('button', { name: 'Przenieś później' })[0])
    await user.click(screen.getAllByRole('button', { name: 'Usuń zdjęcie' })[1])
    await user.click(screen.getByRole('button', { name: 'Zaktualizuj' }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ mediaIds: ['photo-b'] }),
      ['photo-a'],
    )
  })
})
