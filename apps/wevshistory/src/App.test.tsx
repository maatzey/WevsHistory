import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('application shell', () => {
  it('lets the user add a history track to the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Create blank project' }))

    await user.type(screen.getByLabelText('Name a history to compare'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add history track' }))

    expect(
      within(screen.getByRole('list', { name: 'History tracks' })).getByText('Gdansk'),
    ).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Gdansk added to this comparison.')
  })

  it('keeps an empty track name out of the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Create blank project' }))

    await user.click(screen.getByRole('button', { name: 'Add history track' }))

    expect(screen.getByRole('status')).toHaveTextContent('Enter a name for this history.')
    expect(screen.getByLabelText('0 tracks')).toHaveTextContent('00')
  })

  it('adds a point event to the selected track', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Create blank project' }))

    await user.type(screen.getByLabelText('Name a history to compare'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add history track' }))
    await user.type(screen.getByLabelText('Event title'), 'Founding')
    await user.type(screen.getByLabelText('Start date'), '1260')
    await user.click(screen.getByRole('button', { name: 'Add event' }))

    expect(screen.getByRole('status')).toHaveTextContent('Founding added to the comparison.')
  })

  it('edits and deletes an existing event', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Create blank project' }))

    await user.type(screen.getByLabelText('Name a history to compare'), 'Gdansk')
    await user.click(screen.getByRole('button', { name: 'Add history track' }))
    await user.type(screen.getByLabelText('Event title'), 'Founding')
    await user.type(screen.getByLabelText('Start date'), '1260')
    await user.click(screen.getByRole('button', { name: 'Add event' }))
    await user.click(screen.getByRole('button', { name: 'Edit' }))

    const eventTitle = screen.getByLabelText('Event title')
    await user.clear(eventTitle)
    await user.type(eventTitle, 'Charter granted')
    await user.click(screen.getByRole('button', { name: 'Save event' }))

    expect(screen.getByRole('status')).toHaveTextContent('Charter granted updated in the comparison.')

    await user.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('status')).toHaveTextContent('deleted from the comparison.')
  })
})
