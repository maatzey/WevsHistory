import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import { LegalPage } from './LegalPage'

describe('LegalPage', () => {
  beforeEach(() => {
    localStorage.setItem('wevshistory-language', 'pl')
  })
  it('renders the Polish and English privacy policy', async () => {
    const user = userEvent.setup()
    render(
      <I18nProvider>
        <LegalPage kind="privacy" onStart={vi.fn()} />
      </I18nProvider>,
    )

    expect(screen.getByRole('heading', { name: 'Polityka prywatności' })).toBeInTheDocument()
    expect(screen.getByText(/Dane pozostają w przeglądarce/)).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByRole('heading', { name: 'Privacy Policy' })).toBeInTheDocument()
  })

  it('renders terms and licensing placeholders', () => {
    const { rerender } = render(
      <I18nProvider>
        <LegalPage kind="terms" onStart={vi.fn()} />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading', { name: 'Regulamin' })).toBeInTheDocument()

    rerender(
      <I18nProvider>
        <LegalPage kind="license" onStart={vi.fn()} />
      </I18nProvider>,
    )
    expect(screen.getByRole('heading', { name: 'Licencja i prawa autorskie' })).toBeInTheDocument()
  })
})
