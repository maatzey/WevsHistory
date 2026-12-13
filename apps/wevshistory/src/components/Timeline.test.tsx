import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import type { Track } from '../types/track'
import { Timeline } from './Timeline'

describe('Timeline', () => {
  it('renders aligned SVG lanes and selectable event details', async () => {
    const user = userEvent.setup()
    const tracks: Track[] = [
      {
        id: 'track-1',
        title: 'Gdansk',
        sortOrder: 0,
        events: [{
          id: 'event-1',
          trackId: 'track-1',
          title: 'Charter',
          description: 'A civic charter',
          sources: [{ citation: 'City archive' }],
          startDate: '1260',
          startDatePrecision: 'year',
        }],
      },
      {
        id: 'track-2',
        title: 'Toruń',
        sortOrder: 1,
        events: [],
      },
    ]

    render(<Timeline tracks={tracks} />)
    expect(screen.getByRole('img', { name: 'Multi-track comparison on a shared time scale' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Charter, point event/ }))
    expect(screen.getByRole('status')).toHaveTextContent('Charter')
    expect(screen.getByRole('status')).toHaveTextContent('A civic charter')
  })
})
