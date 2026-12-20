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
    fireEvent.change(screen.getByRole('textbox', { name: 'All recipes' }), { target: { value: text } })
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

  it('starts with the egg roll recipe already combined', () => {
    render(<RecipesPage />)

    const input = screen.getByRole('textbox', { name: 'All recipes' }) as HTMLTextAreaElement
    expect(input.value.startsWith('• 1 lb ground pork (or any protein of choice)\n')).toBe(true)
    expect(input.value.endsWith('• ½ cup soaked mung bean noodles, cut short')).toBe(true)
    expect(totals()).toContain('1 lb ground pork')
    expect(totals()).toContain('Egg roll wrappers')
  })

  describe('Clear button', () => {
    afterEach(() => vi.restoreAllMocks())

    function clearButton() {
      return screen.getByRole('button', { name: 'Clear' })
    }

    it('clears the recipes after the browser confirm is accepted', () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
      render(<RecipesPage />)

      fireEvent.click(clearButton())

      expect(confirm).toHaveBeenCalledWith(expect.stringMatching(/clear/i))
      expect(screen.getByRole('textbox', { name: 'All recipes' })).toHaveValue('')
      expect(totals()).toEqual([])
      expect(clearButton()).toBeDisabled()
    })

    it('keeps the recipes when the browser confirm is cancelled', () => {
      const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false)
      render(<RecipesPage />)

      fireEvent.click(clearButton())

      expect(confirm).toHaveBeenCalledTimes(1)
      expect(screen.getByRole('textbox', { name: 'All recipes' })).not.toHaveValue('')
    })

    it('sits at the right end of the "All recipes" header row', () => {
      render(<RecipesPage />)

      const row = screen.getByText('All recipes').parentElement as HTMLElement
      expect(row.lastElementChild).toBe(clearButton())
      expect(clearButton()).toHaveClass('ms-auto')
    })
  })

  it('combines the typed recipe into a total ingredient list as you type', () => {
    render(<RecipesPage />)
    typeRecipe('- 55g milk\n• 2 eggs\n280g milk\n\n1. Salt, to taste')

    expect(totals()).toEqual(['335g milk', '2 eggs', 'Salt'])
  })

  it('copies the total ingredients from an icon-only button in the heading', async () => {
    render(<RecipesPage />)
    typeRecipe('55g milk\n2 eggs\n280g milk')

    const heading = screen.getByRole('heading', { name: /Total ingredients/ })
    const copyButton = within(heading).getByRole('button', { name: 'Copy total ingredients' })
    expect(copyButton).toHaveTextContent('')

    await act(async () => {
      fireEvent.click(copyButton)
    })

    expect(writeText).toHaveBeenCalledWith('335g milk\n2 eggs')
    expect(copyButton).toHaveAccessibleName('Copied total ingredients')
    expect(window.gtag).toHaveBeenCalledWith('event', 'copy_ingredients', {
      item_count: 2,
      result: 'copied',
    })

    typeRecipe('1 egg')
    expect(copyButton).toHaveAccessibleName('Copy total ingredients')
  })

  it('sorts total ingredients by store department with unrecognized items last', () => {
    render(<RecipesPage />)
    typeRecipe('2 tbsp soy sauce\nwater\n500g ground pork\n3 cloves garlic\n1 tbsp soy sauce')

    expect(totals()).toEqual(['3 cloves garlic', '500g ground pork', '3 tbsp soy sauce', 'water'])
  })

  it('explains the sort order with an info icon next to "Total ingredients"', async () => {
    render(<RecipesPage />)

    const heading = screen.getByRole('heading', { name: /Total ingredients/ })
    const info = within(heading).getByRole('button', { name: 'How total ingredients are sorted' })
    fireEvent.mouseOver(info)

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      "Sorted by grocery store department, so items you'll find together are listed together. Anything unrecognized is at the end.",
    )
  })

  it('disables the copy icon when there are no ingredients', () => {
    render(<RecipesPage />)
    typeRecipe('   \n')

    expect(screen.getByRole('button', { name: 'Copy total ingredients' })).toBeDisabled()
  })

  it('shows input tips when hovering the info icon next to "All recipes"', async () => {
    render(<RecipesPage />)

    const info = screen.getByRole('button', { name: 'Recipe input tips' })
    expect(screen.getByText('All recipes').nextElementSibling).toBe(info)
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()

    fireEvent.mouseOver(info)

    expect(await screen.findByRole('tooltip')).toHaveTextContent(
      'Remove instructions from the recipe. Each new line is considered a new ingredient.',
    )
  })

  it('gives the recipe textbox the white textbox style', () => {
    render(<RecipesPage />)

    expect(screen.getByRole('textbox', { name: 'All recipes' })).toHaveClass('recipes-textbox')
  })

  it('explains what the AI button does in helper text below it', () => {
    render(<RecipesPage />)

    expect(screen.getByRole('button', { name: 'Copy prompt for AI' })).toHaveAccessibleDescription(
      'Creates a prompt that asks an agent to categorize by department so shopping is easier.',
    )
  })

  it('copies an AI prompt with the combined list when "Copy prompt for AI" is clicked', async () => {
    render(<RecipesPage />)
    typeRecipe('55g milk\n280g milk')

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy prompt for AI' }))
    })

    expect(writeText).toHaveBeenCalledTimes(1)
    const prompt = writeText.mock.calls[0][0]
    expect(prompt).toContain('- 335g milk')
    expect(prompt).toMatch(/section of the grocery store/i)
    const status = screen.getByRole('status')
    expect(status).toHaveTextContent(/copied/i)
    const button = screen.getByRole('button', { name: 'Copy prompt for AI' })
    expect(button.nextElementSibling).toBe(status)
    expect(button.parentElement).toHaveClass('d-flex', 'align-items-center')
    expect(window.gtag).toHaveBeenCalledWith('event', 'generate_ai_prompt', {
      item_count: 1,
      result: 'copied',
    })
  })

  it('says so when the clipboard is unavailable', async () => {
    writeText.mockRejectedValue(new Error('denied'))
    render(<RecipesPage />)

    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Copy prompt for AI' }))
    })

    expect(screen.getByRole('status')).toHaveTextContent(/couldn't copy/i)
    expect(screen.getByRole('textbox', { name: 'AI prompt' })).toHaveClass('recipes-textbox')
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
    expect(screen.getByRole('button', { name: 'Copy prompt for AI' })).toBeDisabled()
  })

  it('has a footer linking back to all projects', () => {
    const { container } = render(<RecipesPage />)

    const footer = container.querySelector('footer') as HTMLElement
    expect(within(footer).getByText('Recipes to Grocery List')).toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: /All projects/ })).toHaveAttribute('href', '/')
  })
})
