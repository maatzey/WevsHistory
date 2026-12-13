import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import App from './App'

describe('application shell', () => {
  it('lets the user add a history track to the comparison', async () => {
    const user = userEvent.setup()
    render(<App />)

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

    await user.click(screen.getByRole('button', { name: 'Add history track' }))

    expect(screen.getByRole('status')).toHaveTextContent('Enter a name for this history.')
    expect(screen.getByLabelText('0 tracks')).toHaveTextContent('00')
  })
})
