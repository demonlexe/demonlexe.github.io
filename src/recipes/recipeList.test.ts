import { describe, expect, it } from 'vitest'
import { createRecipe, joinRecipes, SCALES, splitRecipes } from './recipeList.ts'

describe('createRecipe', () => {
  it('numbers the default name, starts at 1x, and gives each recipe a unique id', () => {
    const first = createRecipe(0)
    const second = createRecipe(1, '2 eggs')

    expect(first).toMatchObject({ name: 'Recipe 1', text: '', scale: 1 })
    expect(second).toMatchObject({ name: 'Recipe 2', text: '2 eggs', scale: 1 })
    expect(first.id).not.toBe(second.id)
  })
})

describe('joinRecipes', () => {
  it('separates recipes with a blank line', () => {
    expect(joinRecipes([createRecipe(0, '2 eggs\n1 cup milk'), createRecipe(1, 'salt')])).toBe(
      '2 eggs\n1 cup milk\n\nsalt',
    )
  })
})

describe('splitRecipes', () => {
  it('starts a new recipe at each blank line', () => {
    expect(splitRecipes('2 eggs\n1 cup milk\n\nsalt', []).map((recipe) => recipe.text)).toEqual([
      '2 eggs\n1 cup milk',
      'salt',
    ])
  })

  it('keeps the name, scale, and id of recipes already in that position', () => {
    const previous = [{ ...createRecipe(0, 'old'), name: 'Egg rolls', scale: 2 }]

    const [first, second] = splitRecipes('2 eggs\n\nsalt', previous)

    expect(first).toEqual({ ...previous[0], text: '2 eggs' })
    expect(second).toMatchObject({ name: 'Recipe 2', text: 'salt', scale: 1 })
  })

  it('round-trips with joinRecipes so typing in the combined box is never rewritten', () => {
    for (const text of ['', 'a\n', 'a\n\n', 'a\n\n\nb', 'a\n  \nb\n\n\n\nc']) {
      expect(joinRecipes(splitRecipes(text, []))).toBe(text)
    }
  })
})

describe('SCALES', () => {
  it('offers fractions and multiples with 1x in the middle', () => {
    expect(SCALES.map((scale) => scale.label)).toEqual([
      '1/4x',
      '1/3x',
      '1/2x',
      '3/4x',
      '1x',
      '1.5x',
      '2x',
      '3x',
      '4x',
    ])
    expect(SCALES.find((scale) => scale.label === '1/2x')?.value).toBe(0.5)
  })
})
