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
    const onImport = vi.fn()
    render(
      <StartScreen
        onOpenExample={onOpenExample}
        onCopyExample={onCopyExample}
        onCreateBlank={onCreateBlank}
        onImport={onImport}
      />,
    )

    expect(screen.getByRole('heading', { name: 'Compare histories on one shared time scale.' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Inventions' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Music and art' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'World buildings' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'World wars' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open example read-only copy' }))
    await user.click(screen.getAllByRole('button', { name: 'Make a local editable copy' })[0])
    await user.click(screen.getByRole('button', { name: 'Create blank project' }))
    await user.click(screen.getByRole('button', { name: 'Import a project' }))
    expect(onOpenExample).toHaveBeenCalledOnce()
    expect(onCopyExample).toHaveBeenCalledOnce()
    expect(onCreateBlank).toHaveBeenCalledOnce()
    expect(onImport).toHaveBeenCalledOnce()
  })
})
