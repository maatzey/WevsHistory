import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { I18nProvider } from '../i18n'
import { LandingPage } from './LandingPage'

describe('LandingPage', () => {
  beforeEach(() => {
    localStorage.setItem('wevshistory-language', 'pl')
  })
  it('presents the product and verified feature sections', () => {
    render(
      <I18nProvider>
        <LandingPage onStart={vi.fn()} />
      </I18nProvider>,
    )

    expect(screen.getByRole('heading', { level: 1, name: 'Wiele osi, wiele perspektyw.' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: 'Od własnego pliku do porównania perspektyw' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Heliocentryzm, approximate point event/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Podwójna helisa DNA, approximate point event/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /World Wide Web, approximate point event/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'We vs History home' }).querySelector('img'))
      .toHaveAttribute('src', expect.stringContaining('wevshistory-header-logo.png'))
  })

  it('starts exploring and exposes bilingual language controls', async () => {
    const user = userEvent.setup()
    const onStart = vi.fn()
    render(
      <I18nProvider>
        <LandingPage onStart={onStart} />
      </I18nProvider>,
    )

    await user.click(screen.getAllByRole('button', { name: 'Rozpocznij eksplorację' })[0])
    expect(onStart).toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'EN' }))
    expect(screen.getByRole('heading', { level: 1, name: 'Many axes, many perspectives.' })).toBeInTheDocument()
  })
})
