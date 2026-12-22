import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import Footer from './Footer.tsx'

describe('Footer', () => {
  it('uses the gradient footer class', () => {
    const { container } = render(<Footer />)
    expect(container.querySelector('footer')).toHaveClass('site-footer')
  })

  it('does not use Bootstrap bg-dark, which would override the solid purple', () => {
    const { container } = render(<Footer />)
    expect(container.querySelector('footer')).not.toHaveClass('bg-dark')
  })

  it('keeps the copyright text readable on purple (not the grey text-secondary)', () => {
    const { container } = render(<Footer />)
    expect(container.querySelector('footer small')).not.toHaveClass('text-secondary')
  })

  it("says \"DemonLexe's portfolio\"", () => {
    render(<Footer />)
    expect(screen.getByText("DemonLexe's portfolio")).toBeInTheDocument()
  })

  it('hides the "Report an issue" link by default, e.g. on the portfolio', () => {
    render(<Footer />)
    expect(screen.queryByRole('link', { name: 'Report an issue' })).not.toBeInTheDocument()
  })

  it('links "Report an issue" to the GitHub issues page in a new tab when enabled', () => {
    render(<Footer showReportIssue />)
    const link = screen.getByRole('link', { name: 'Report an issue' })
    expect(link).toHaveAttribute('href', 'https://github.com/demonlexe/demonlexe.github.io/issues')
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('rel') ?? '').toMatch(/noopener|noreferrer/)
  })

  it('links back to the landing page with all projects', () => {
    render(<Footer />)
    const link = screen.getByRole('link', { name: /All projects/ })
    expect(link).toHaveAttribute('href', '/')
    expect(link).not.toHaveAttribute('target')
  })
})
