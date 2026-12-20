import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import RecipesPage from './RecipesPage.tsx'

describe('RecipesPage', () => {
  const writeText = vi.fn<(text: string) => Promise<void>>()

  beforeEach(() => {
    writeText.mockReset().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    window.gtag = vi.fn()
  })

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'clipboard')
    delete window.gtag
  })

  function typeRecipe(text: string) {
    fireEvent.change(screen.getByRole('textbox', { name: 'Full recipe' }), { target: { value: text } })
  }

  function totals() {
    return within(screen.getByRole('list', { name: 'Total ingredients' }))
      .queryAllByRole('listitem')
      .map((item) => item.textContent)
  }

  it('shows the tool name in the header instead of the hiring lozenge', () => {
    const { container } = render(<RecipesPage />)

    const nav = container.querySelector('nav') as HTMLElement
    expect(nav).toHaveClass('site-header')
    expect(within(nav).getByText('Recipes to Grocery List Calculator')).toBeInTheDocument()
    expect(screen.queryByTestId('availability-lozenge')).not.toBeInTheDocument()
  })

  it('has a single "Scroll to tool" header link pointing at the tool', () => {
    const { container } = render(<RecipesPage />)

    const navLinks = container.querySelectorAll('.navbar-nav a')
    expect([...navLinks].map((link) => [link.textContent, link.getAttribute('href')])).toEqual([
      ['Scroll to tool', '#tool'],
    ])
    expect(container.querySelector('#tool')).not.toBeNull()
  })

  it('explains how to use the tool and the inspiration before the tool itself', () => {
    const { container } = render(<RecipesPage />)

    const howTo = screen.getByRole('heading', { name: 'How it works' })
    const why = screen.getByRole('heading', { name: 'Why I built this' })
    const tool = container.querySelector('#tool') as HTMLElement
    for (const heading of [howTo, why]) {
      expect(heading.compareDocumentPosition(tool) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    }
    expect(screen.getByText(/Christmas/)).toBeInTheDocument()
    expect(screen.getByText(/Asian store/)).toBeInTheDocument()
  })

  it('starts with a sample recipe already combined', () => {
    render(<RecipesPage />)

    expect(screen.getByRole('textbox', { name: 'Full recipe' })).not.toHaveValue('')
    expect(totals().length).toBeGreaterThan(0)
  })

  it('combines the typed recipe into a total ingredient list as you type', () => {
    render(<RecipesPage />)
    typeRecipe('- 55g milk\n• 2 eggs\n280g milk\n\n1. Salt, to taste')

    expect(totals()).toEqual(['335g milk', '2 eggs', 'Salt'])
  })

  it('copies an AI prompt with the combined list when "Give prompt to AI" is clicked', async () => {
    render(<RecipesPage />)
    typeRecipe('55g milk\n280g milk')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Give prompt to AI' }))
    })

    expect(writeText).toHaveBeenCalledTimes(1)
    const prompt = writeText.mock.calls[0][0]
    expect(prompt).toContain('- 335g milk')
    expect(prompt).toMatch(/section of the grocery store/i)
    expect(screen.getByRole('status')).toHaveTextContent(/copied/i)
    expect(window.gtag).toHaveBeenCalledWith('event', 'generate_ai_prompt', {
      item_count: 1,
      result: 'copied',
    })
  })

  it('says so when the clipboard is unavailable', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    render(<RecipesPage />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Give prompt to AI' }))
    })

    expect(screen.getByRole('status')).toHaveTextContent(/couldn't copy/i)
    expect(window.gtag).toHaveBeenCalledWith(
      'event',
      'generate_ai_prompt',
      expect.objectContaining({ result: 'failed' }),
    )
  })

  it('disables the AI button when there is nothing to copy', () => {
    render(<RecipesPage />)
    typeRecipe('   \n')

    expect(totals()).toEqual([])
    expect(screen.getByRole('button', { name: 'Give prompt to AI' })).toBeDisabled()
  })

  it('has a footer linking back to all projects', () => {
    const { container } = render(<RecipesPage />)

    const footer = container.querySelector('footer') as HTMLElement
    expect(within(footer).getByText('Recipes to Grocery List')).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: /All projects/ })).toHaveAttribute('href', '/')
  })
})
