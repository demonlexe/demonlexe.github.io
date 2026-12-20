import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { siteConfig } from '../config.ts'
import LandingPage from './LandingPage.tsx'

describe('LandingPage', () => {
  it('shows the avatar headshot, name, and landing tagline', () => {
    render(<LandingPage />)

    expect(screen.getByRole('img', { name: "DemonLexe's Roblox avatar headshot" })).toHaveAttribute(
      'src',
      '/headshot.png',
    )
    expect(screen.getByRole('heading', { level: 1, name: 'DemonLexe' })).toBeInTheDocument()
    expect(screen.getByText(siteConfig.landing.tagline)).toBeInTheDocument()
  })

  it('renders one link block per tool, in order, pointing at the nested pages', () => {
    render(<LandingPage />)

    const list = screen.getByRole('list', { name: 'Projects and tools' })
    const links = within(list).getAllByRole('link')
    expect(links.map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Roblox PortfolioGames, pricing, and contact for commissions', '/rbx-portfolio/'],
      ['Recipes → Grocery ListCombine recipes into one shopping list', '/recipes-to-grocery-list/'],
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
