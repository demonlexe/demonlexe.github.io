import { describe, expect, it } from 'vitest'
import {
  buildAiPrompt,
  combineIngredients,
  combineRecipes,
  formatIngredient,
  parseLine,
  sanitizeLine,
  stripBullet,
} from './ingredients.ts'

describe('sanitizeLine', () => {
  it.each([
    ['▢ 2 eggs', ' 2 eggs'],
    ['▢2 eggs', '2 eggs'],
    ['2 eggs ▢', '2 eggs '],
  ])('removes the ▢ checkbox from %j', (input, expected) => {
    expect(sanitizeLine(input)).toBe(expected)
  })

  it.each([
    ['🧄 3 cloves garlic', ' 3 cloves garlic'],
    ['2 eggs 🥚🥚', '2 eggs '],
    ['1 cup flour 👩🏽‍🍳', '1 cup flour '],
    ['1️⃣ 2 cups rice', ' 2 cups rice'],
    ['1 tsp salt ❤️', '1 tsp salt '],
    ['Pepper ★ ™ © ® →', 'Pepper     '],
  ])('removes emoji and symbols from %j', (input, expected) => {
    expect(sanitizeLine(input)).toBe(expected)
  })

  it('removes zero-width and control characters', () => {
    expect(sanitizeLine('2\u200b eggs\u200d\u0007')).toBe('2 eggs')
  })

  it('keeps unicode fractions, ranges, and accented letters', () => {
    expect(sanitizeLine('1½–2 cups crème fraîche, jalapeño')).toBe(
      '1½–2 cups crème fraîche, jalapeño',
    )
  })

  it.each([
    ['1 cup flour https://amzn.to/3xYz?tag=abc', '1 cup flour '],
    ['2 tbsp gochujang (http://example.com/gochujang)', '2 tbsp gochujang ()'],
    ['1 tsp salt www.example.com/salt', '1 tsp salt '],
    ['1 tsp salt <https://example.com>', '1 tsp salt '],
    ['2 cups [bread flour](https://example.com/flour)', '2 cups bread flour'],
    ['https://example.com/recipe', ''],
  ])('removes links from %j', (input, expected) => {
    expect(sanitizeLine(input)).toBe(expected)
  })

  it('keeps bullet characters for stripBullet to remove', () => {
    expect(sanitizeLine('• 2 eggs')).toBe('• 2 eggs')
  })
})

describe('stripBullet', () => {
  it.each([
    ['- 2 eggs', '2 eggs'],
    ['* 2 eggs', '2 eggs'],
    ['• 2 eggs', '2 eggs'],
    ['  ◦  2 eggs', '2 eggs'],
    ['– 2 eggs', '2 eggs'],
    ['1. 2 eggs', '2 eggs'],
    ['3) 2 eggs', '2 eggs'],
    ['[ ] 2 eggs', '2 eggs'],
    ['- [x] 2 eggs', '2 eggs'],
    ['☐ 2 eggs', '2 eggs'],
    ['✔ 2 eggs', '2 eggs'],
  ])('strips the leading marker from %j', (input, expected) => {
    expect(stripBullet(input)).toBe(expected)
  })

  it('leaves decimal quantities alone', () => {
    expect(stripBullet('1.5 cups rice')).toBe('1.5 cups rice')
  })
})

describe('parseLine', () => {
  it('returns null for blank lines', () => {
    expect(parseLine('   ')).toBeNull()
    expect(parseLine('- ')).toBeNull()
  })

  it('reads a quantity with a unit attached to the number', () => {
    expect(parseLine('55g milk')).toEqual({ name: 'milk', amount: { quantity: 55, unit: 'g' } })
  })

  it('reads a quantity with a spaced, aliased unit', () => {
    expect(parseLine('2 tablespoons soy sauce')).toEqual({
      name: 'soy sauce',
      amount: { quantity: 2, unit: 'tbsp' },
    })
    expect(parseLine('3 Cloves garlic')).toEqual({
      name: 'garlic',
      amount: { quantity: 3, unit: 'clove' },
    })
  })

  it('reads a unitless count', () => {
    expect(parseLine('50 dumpling wrappers')).toEqual({
      name: 'dumpling wrappers',
      amount: { quantity: 50, unit: '' },
    })
  })

  it.each([
    ['1/2 cup rice', 0.5],
    ['1 1/2 cups rice', 1.5],
    ['½ cup rice', 0.5],
    ['1½ cups rice', 1.5],
    ['1.25 cups rice', 1.25],
    ['2-3 cups rice', 3],
    ['2 to 3 cups rice', 3],
  ])('reads the quantity in %j, rounding ranges up', (line, quantity) => {
    expect(parseLine(line)).toEqual({ name: 'rice', amount: { quantity, unit: 'cup' } })
  })

  it('drops "of", prep notes after a comma, and parenthetical notes from the name', () => {
    expect(parseLine('2 cups of rice')?.name).toBe('rice')
    expect(parseLine('3 cloves garlic, minced')?.name).toBe('garlic')
    expect(parseLine('400g tofu (silken or soft)')?.name).toBe('tofu')
  })

  it('treats a line without a quantity as an item of its own', () => {
    expect(parseLine('• Salt, to taste')).toEqual({ name: 'Salt', amount: null })
    expect(parseLine('Buttercream')).toEqual({ name: 'Buttercream', amount: null })
  })

  it('reads lines pasted from recipe sites with ▢ checkboxes', () => {
    expect(parseLine('▢ 2 tablespoons soy sauce')).toEqual({
      name: 'soy sauce',
      amount: { quantity: 2, unit: 'tbsp' },
    })
    expect(parseLine('▢ Salt, to taste')).toEqual({ name: 'Salt', amount: null })
  })

  it('drops emoji from the name and skips lines that are only emoji', () => {
    expect(parseLine('🧄 3 cloves garlic 🧄')).toEqual({
      name: 'garlic',
      amount: { quantity: 3, unit: 'clove' },
    })
    expect(parseLine('▢ 🥚')).toBeNull()
  })

  it('drops links from the name and skips lines that are only a link', () => {
    expect(parseLine('▢ 2 cups [bread flour](https://example.com/flour)')).toEqual({
      name: 'bread flour',
      amount: { quantity: 2, unit: 'cup' },
    })
    expect(parseLine('1 tbsp gochujang (https://amzn.to/abc)')).toEqual({
      name: 'gochujang',
      amount: { quantity: 1, unit: 'tbsp' },
    })
    expect(parseLine('• https://example.com/recipe')).toBeNull()
  })

  it('does not mistake a word starting with a unit for a unit', () => {
    expect(parseLine('2 green onions')).toEqual({
      name: 'green onions',
      amount: { quantity: 2, unit: '' },
    })
  })
})

describe('combineIngredients', () => {
  it('adds up the same item and unit across lines, case-insensitively, in first-seen order', () => {
    const items = combineIngredients(
      ['55g milk', '42g egg yolks', '280g Milk', '35g milk', '55g egg yolks'].join('\n'),
    )
    expect(items).toEqual([
      { name: 'milk', amounts: [{ quantity: 370, unit: 'g' }] },
      { name: 'egg yolks', amounts: [{ quantity: 97, unit: 'g' }] },
    ])
  })

  it('keeps different units of the same item side by side', () => {
    expect(combineIngredients('1 tbsp sesame oil\n1 tsp sesame oil\n2 tbsp sesame oil')).toEqual([
      {
        name: 'sesame oil',
        amounts: [
          { quantity: 3, unit: 'tbsp' },
          { quantity: 1, unit: 'tsp' },
        ],
      },
    ])
  })

  it('lists items without a quantity once, ignoring blank lines', () => {
    expect(combineIngredients('Salt\n\n- salt\n2 eggs')).toEqual([
      { name: 'Salt', amounts: [] },
      { name: 'eggs', amounts: [{ quantity: 2, unit: '' }] },
    ])
  })

  it('combines a checkbox-pasted line with a plain one', () => {
    expect(combineIngredients('▢ 2 eggs\n1 egg 🥚\n3 eggs')).toEqual([
      { name: 'eggs', amounts: [{ quantity: 5, unit: '' }] },
      { name: 'egg', amounts: [{ quantity: 1, unit: '' }] },
    ])
  })

  it('handles Windows line endings', () => {
    expect(combineIngredients('1 egg\r\n2 egg')).toEqual([
      { name: 'egg', amounts: [{ quantity: 3, unit: '' }] },
    ])
  })
})

describe('combineRecipes', () => {
  it('multiplies each recipe by its scale before adding them up', () => {
    expect(
      combineRecipes([
        { text: '1 lb pork\n2 eggs\nSalt', scale: 0.5 },
        { text: '1 lb pork\n1 egg', scale: 2 },
      ]),
    ).toEqual([
      { name: 'pork', amounts: [{ quantity: 2.5, unit: 'lb' }] },
      { name: 'eggs', amounts: [{ quantity: 1, unit: '' }] },
      { name: 'Salt', amounts: [] },
      { name: 'egg', amounts: [{ quantity: 2, unit: '' }] },
    ])
  })

  it('matches combineIngredients for a single recipe at 1x', () => {
    const text = '55g milk\n2 eggs\n280g milk'
    expect(combineRecipes([{ text, scale: 1 }])).toEqual(combineIngredients(text))
  })
})

describe('formatIngredient', () => {
  it('attaches metric units to the number', () => {
    expect(formatIngredient({ name: 'milk', amounts: [{ quantity: 370, unit: 'g' }] })).toBe(
      '370g milk',
    )
  })

  it('spaces other units and pluralises count units', () => {
    expect(formatIngredient({ name: 'soy sauce', amounts: [{ quantity: 3, unit: 'tbsp' }] })).toBe(
      '3 tbsp soy sauce',
    )
    expect(formatIngredient({ name: 'garlic', amounts: [{ quantity: 7, unit: 'clove' }] })).toBe(
      '7 cloves garlic',
    )
    expect(formatIngredient({ name: 'rice', amounts: [{ quantity: 1, unit: 'cup' }] })).toBe(
      '1 cup rice',
    )
  })

  it('joins several units with a plus and rounds to two decimals', () => {
    expect(
      formatIngredient({
        name: 'sesame oil',
        amounts: [
          { quantity: 2 / 3, unit: 'tbsp' },
          { quantity: 1, unit: 'tsp' },
        ],
      }),
    ).toBe('0.67 tbsp + 1 tsp sesame oil')
  })

  it('shows unitless counts and bare items', () => {
    expect(formatIngredient({ name: 'eggs', amounts: [{ quantity: 2, unit: '' }] })).toBe('2 eggs')
    expect(formatIngredient({ name: 'Salt', amounts: [] })).toBe('Salt')
  })
})

describe('buildAiPrompt', () => {
  const prompt = buildAiPrompt([
    { name: 'milk', amounts: [{ quantity: 370, unit: 'g' }] },
    { name: 'garlic', amounts: [{ quantity: 7, unit: 'clove' }] },
  ])

  it('includes the combined list, one item per line', () => {
    expect(prompt).toContain('- 370g milk\n- 7 cloves garlic')
  })

  it('asks the AI to group items by grocery store section', () => {
    expect(prompt).toMatch(/section of the grocery store/i)
  })

  it('asks the AI to recommend how much to buy, rounding up', () => {
    expect(prompt).toMatch(/how much to buy/i)
    expect(prompt).toMatch(/round(ing)? up/i)
  })
})
