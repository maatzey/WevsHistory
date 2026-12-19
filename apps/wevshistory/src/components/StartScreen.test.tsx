import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { StartScreen } from './StartScreen'

describe('StartScreen', () => {
  it('shows the reviewed example and all start actions', async () => {
    const user = userEvent.setup()
    const onOpenExample = vi.fn()
    const onCopyExample = vi.fn()
    const onCreateBlank = vi.fn()
    render(
      <StartScreen
        onOpenExample={onOpenExample}
        onCopyExample={onCopyExample}
        onCreateBlank={onCreateBlank}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Porównuj historie na jednej wspólnej osi czasu.' })).toBeInTheDocument()
    expect(screen.getByText('Pick a Timetrack')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Odkrycia' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Muzyka i sztuka' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Nowoczesna historia Polski' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Wojny światowe' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Otwórz przykład tylko do odczytu' }))
    await user.click(screen.getAllByRole('button', { name: 'Utwórz lokalną kopię do edycji' })[0])
    await user.click(screen.getByRole('button', { name: 'Utwórz własną linię historii' }))
    expect(onOpenExample).toHaveBeenCalledOnce()
    expect(onCopyExample).toHaveBeenCalledOnce()
    expect(onCreateBlank).toHaveBeenCalledOnce()
  })
})
