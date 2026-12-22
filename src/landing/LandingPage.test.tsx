import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { siteConfig } from '../config.ts'
import LandingPage from './LandingPage.tsx'

describe('LandingPage', () => {
  it('shows my real headshot, full name, and "Full-stack developer" tagline', () => {
    render(<LandingPage />)

    expect(screen.getByRole('img', { name: 'Alexis Kaufman' })).toHaveAttribute(
      'src',
      '/alexis-headshot.jpg',
    )
    expect(screen.getByRole('heading', { level: 1, name: 'Alexis Kaufman' })).toBeInTheDocument()
    expect(screen.getByText('Full-stack developer')).toBeInTheDocument()
  })

  it('links to LinkedIn with its logo right next to the name, in a new tab', () => {
    render(<LandingPage />)

    const link = screen.getByRole('link', { name: 'Alexis Kaufman on LinkedIn' })
    expect(link).toHaveAttribute('href', siteConfig.landing.linkedinUrl)
    expect(link).toHaveAttribute('target', '_blank')
    expect(link.getAttribute('rel') ?? '').toMatch(/noopener|noreferrer/)
    expect(within(link).getByTestId('linkedin-logo')).toBeInTheDocument()

    const heading = screen.getByRole('heading', { level: 1, name: 'Alexis Kaufman' })
    expect(heading.parentElement).toContainElement(link)
  })

  it('tags LinkedIn and tool clicks for analytics', () => {
    render(<LandingPage />)

    const linkedin = screen.getByRole('link', { name: 'Alexis Kaufman on LinkedIn' })
    expect(linkedin).toHaveAttribute('data-analytics-event', 'select_content')
    expect(linkedin).toHaveAttribute('data-analytics-content-type', 'social')
    expect(linkedin).toHaveAttribute('data-analytics-content-id', 'linkedin')

    const portfolio = screen.getByRole('link', { name: /Roblox Portfolio/ })
    expect(portfolio).toHaveAttribute('data-analytics-event', 'select_content')
    expect(portfolio).toHaveAttribute('data-analytics-content-type', 'tool')
    expect(portfolio).toHaveAttribute('data-analytics-content-id', 'rbx-portfolio')
  })

  it('renders one link block per tool, in order, pointing at the nested pages', () => {
    render(<LandingPage />)

    const list = screen.getByRole('list', { name: 'Projects and tools' })
    const links = within(list).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Roblox PortfolioGames, pricing, and contact for commissions', '/rbx-portfolio/'],
      ['Recipes → Grocery ListCombine recipes into one shopping list', '/recipes-to-grocery-list/'],
      ['Instagram Quote GeneratorSquare quote images with photo backgrounds', '/instagram-quote-generator/'],
    ])
  })

  it('keeps tool links in the same tab', () => {
    render(<LandingPage />)

    for (const link of within(screen.getByRole('list', { name: 'Projects and tools' })).getAllByRole('link')) {
      expect(link).not.toHaveAttribute('target')
    }
  })

  it('shows the Roblox logo on the portfolio block and a recipes icon on the recipes block', () => {
    render(<LandingPage />)

    expect(
      within(screen.getByRole('link', { name: /Roblox Portfolio/ })).getByTestId('tool-icon-roblox'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('link', { name: /Recipes → Grocery List/ })).getByTestId('tool-icon-recipes'),
    ).toBeInTheDocument()
    expect(
      within(screen.getByRole('link', { name: /Instagram Quote Generator/ })).getByTestId('tool-icon-quote'),
    ).toBeInTheDocument()
  })

  it('opens external links in a new tab, without leaking the opener', () => {
    const { container } = render(<LandingPage />)

    const external = [...container.querySelectorAll<HTMLAnchorElement>('a[href^="http"]')]
    expect(external.length).toBeGreaterThan(0)
    for (const link of external) {
      expect(link).toHaveAttribute('target', '_blank')
      expect(link.getAttribute('rel') ?? '').toMatch(/noopener|noreferrer/)
    }
  })
})
