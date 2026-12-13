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

    expect(screen.getByText('North Polish urban charters')).toBeInTheDocument()
    expect(screen.getByText('1260-1300')).toBeInTheDocument()
    expect(screen.getByText('2026-12-13')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Open example read-only copy' }))
    await user.click(screen.getByRole('button', { name: 'Make a local editable copy' }))
    await user.click(screen.getByRole('button', { name: 'Create blank project' }))
    await user.click(screen.getByRole('button', { name: 'Import a project' }))
    expect(onOpenExample).toHaveBeenCalledOnce()
    expect(onCopyExample).toHaveBeenCalledOnce()
    expect(onCreateBlank).toHaveBeenCalledOnce()
    expect(onImport).toHaveBeenCalledOnce()
  })
})
